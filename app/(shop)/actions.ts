"use server";

import { and, eq, gt, inArray, sql } from "drizzle-orm";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { audit, clientIp } from "@/lib/audit";
import { clearLimit, endSession, getUser, requireUser, startSession, underLimit } from "@/lib/auth";
import { cartIds, setCart } from "@/lib/cart";
import { checkTotp, decrypt, hashPassword, newToken, publicCode, sha256, verifyPassword } from "@/lib/crypto";
import { accounts, db, orders, passwordResets, reviews, sessions, users, wishlist } from "@/lib/db";
import { attempt, emailSchema, nameSchema, passwordSchema, phoneSchema, safeNext, type FormState } from "@/lib/form";
import { background, notify, sendEmail } from "@/lib/notify";
import { cancelOrder, findCoupon, placeOrder, preparePayment, readDelivered, recordPayment, requestRefund, ShopError } from "@/lib/orders";
import { MOCK, verifyCheckout } from "@/lib/payments";
import { SITE } from "@/lib/site";

const uuid = z.uuid();
const orderNumber = z.string().regex(/^ML-[0-9A-Z]{8}$/);

// ---- cart and wishlist

export async function toggleCart(formData: FormData) {
  const id = uuid.parse(formData.get("id"));
  const ids = await cartIds();
  await setCart(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]);
  refresh();
}

export async function toggleWish(formData: FormData) {
  const id = uuid.parse(formData.get("id"));
  const user = await requireUser(safeNext(formData.get("from"), "/wishlist"));
  const gone = await db.delete(wishlist).where(and(eq(wishlist.userId, user.id), eq(wishlist.accountId, id))).returning({ id: wishlist.accountId });
  if (!gone.length) {
    const [exists] = await db.select({ id: accounts.id }).from(accounts).where(eq(accounts.id, id));
    if (exists) await db.insert(wishlist).values({ userId: user.id, accountId: id }).onConflictDoNothing();
  }
  refresh();
}

// ---- sign in and registration

export async function register(_: FormState, fd: FormData) {
  return attempt(async () => {
    const v = z
      .object({ name: nameSchema, email: emailSchema, phone: phoneSchema, password: passwordSchema })
      .parse(Object.fromEntries(fd));
    if (!(await underLimit(`register:${await clientIp()}`, 10, 60))) throw new ShopError("Too many sign-ups from here. Try again in an hour");
    const [user] = await db
      .insert(users)
      .values({ name: v.name, email: v.email, phone: v.phone, passwordHash: await hashPassword(v.password) })
      .onConflictDoNothing()
      .returning({ id: users.id, role: users.role });
    if (!user) throw new ShopError("That email already has an account. Sign in instead");
    await startSession(user);
    await notify({ userId: user.id }, { title: `Your ${SITE.name} login is ready`, body: "Orders, payments and account logins will show up on your dashboard.", href: "/dashboard" });
    await notify("admin", { title: "New customer", body: `${v.name} registered.`, href: "/admin/customers" });
    redirect(safeNext(fd.get("next")));
  });
}

let decoy: Promise<string> | undefined;
export async function login(_: FormState, fd: FormData) {
  return attempt(async () => {
    const v = z.object({ email: emailSchema, password: z.string().min(1, "Enter your password").max(200) }).parse(Object.fromEntries(fd));
    const limit = `login:${v.email}`;
    if (!(await underLimit(limit, 8, 15)) || !(await underLimit(`login-ip:${await clientIp()}`, 60, 15)))
      throw new ShopError("Too many attempts. Wait 15 minutes, or reset your password");
    const [user] = await db.select().from(users).where(eq(users.email, v.email));
    // Unknown emails take as long as known ones, so timing does not reveal who has an account.
    const ok = await verifyPassword(v.password, user?.passwordHash ?? (await (decoy ??= hashPassword(newToken()))));
    if (!user || !ok || user.blockedAt) {
      if (user && user.role !== "customer") await audit(user.id, "login.failed");
      throw new ShopError("That email and password do not match");
    }
    await clearLimit(limit);
    await startSession(user);
    if (user.role !== "customer") redirect("/login/two-factor");
    redirect(safeNext(fd.get("next")));
  });
}

/** Finishes a staff sign-in. The first correct code also switches two-factor on. */
export async function verifyTwoFactor(_: FormState, fd: FormData) {
  return attempt(async () => {
    const me = await requireUser("/admin");
    const code = z.string().trim().regex(/^\d{6}$/, "Enter the 6 digits from your app").parse(fd.get("code"));
    if (!(await underLimit(`totp:${me.id}`, 6, 15))) throw new ShopError("Too many attempts. Wait 15 minutes");
    const [row] = await db.select().from(users).where(eq(users.id, me.id));
    if (!row.totpSecretEnc) throw new ShopError("Reload the page to start again");
    const step = checkTotp(decrypt(row.totpSecretEnc, me.id), code, row.totpLastStep);
    const [used] = step === null ? [] : await db
      .update(users)
      .set({ totpLastStep: step, totpEnabledAt: row.totpEnabledAt ?? new Date() })
      .where(and(eq(users.id, me.id), sql`${users.totpLastStep} < ${step}`))
      .returning({ id: users.id });
    if (!used) {
      await audit(me.id, "two-factor.failed");
      throw new ShopError("That code is wrong or was already used");
    }
    await db.update(sessions).set({ mfa: true }).where(eq(sessions.id, me.sessionId));
    await clearLimit(`totp:${me.id}`);
    await audit(me.id, "login");
    redirect("/admin");
  });
}

export async function logout() {
  await endSession();
  redirect("/");
}

export async function forgotPassword(_: FormState, fd: FormData) {
  return attempt(async () => {
    const email = emailSchema.parse(fd.get("email"));
    if (!(await underLimit(`forgot:${email}`, 3, 60))) throw new ShopError("Too many requests. Try again in an hour");
    background(async () => {
      const [user] = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
      if (!user) return;
      const token = newToken();
      await db.insert(passwordResets).values({ tokenHash: sha256(token), userId: user.id, expiresAt: new Date(Date.now() + 3_600_000) });
      const sent = await sendEmail(email, { title: `Reset your ${SITE.name} password`, body: "Open this link within an hour to choose a new password. If you did not ask for it, ignore this email.", href: `/reset?token=${token}` });
      if (!sent) console.warn("Password reset requested, but RESEND_API_KEY and EMAIL_FROM are not set, so no email was sent");
    });
    return { ok: "If that email has an account, a reset link is on its way" };
  });
}

export async function resetPassword(_: FormState, fd: FormData) {
  return attempt(async () => {
    const password = passwordSchema.parse(fd.get("password"));
    const hash = await hashPassword(password);
    await db.transaction(async (tx) => {
      const [t] = await tx
        .delete(passwordResets)
        .where(and(eq(passwordResets.tokenHash, sha256(String(fd.get("token")))), gt(passwordResets.expiresAt, new Date())))
        .returning();
      if (!t) throw new ShopError("This link has expired. Ask for a new one");
      await tx.update(users).set({ passwordHash: hash }).where(eq(users.id, t.userId));
      await tx.delete(sessions).where(eq(sessions.userId, t.userId));
      await tx.delete(passwordResets).where(eq(passwordResets.userId, t.userId));
    });
    redirect("/login?reset=1");
  });
}

export async function updateProfile(_: FormState, fd: FormData) {
  return attempt(async () => {
    const me = await requireUser("/dashboard");
    const v = z.object({ name: nameSchema, phone: phoneSchema }).parse(Object.fromEntries(fd));
    await db.update(users).set(v).where(eq(users.id, me.id));
    refresh();
    return { ok: "Saved" };
  });
}

// ---- checkout

export async function previewCoupon(code: string, ids: string[]): Promise<{ error?: string; discount?: number }> {
  const me = await getUser();
  if (!me || !(await underLimit(`coupon:${me.id}`, 20, 15))) return { error: "Too many tries. Wait a few minutes" };
  const valid = z.array(uuid).max(20).parse(ids);
  const rows = await db.select({ price: accounts.price }).from(accounts).where(inArray(accounts.id, valid));
  const subtotal = rows.reduce((s, r) => s + r.price, 0);
  try {
    return { discount: (await findCoupon(z.string().max(40).parse(code), subtotal)).discount };
  } catch (e) {
    if (e instanceof ShopError) return { error: e.message };
    throw e;
  }
}

export async function checkout(_: FormState, fd: FormData) {
  return attempt(async () => {
    const me = await requireUser("/checkout");
    const v = z
      .object({
        name: nameSchema,
        phone: phoneSchema,
        plan: z.enum(["full", "emi"]),
        coupon: z.string().trim().max(40).default(""),
        terms: z.literal("on", "Please read and accept the terms first"),
      })
      .parse(Object.fromEntries(fd));
    const ids = z.array(uuid).parse(fd.getAll("id"));
    const number = await placeOrder({
      user: me, accountIds: ids, plan: v.plan, coupon: v.plan === "full" ? v.coupon : "", contact: { name: v.name, phone: v.phone },
    });
    await setCart((await cartIds()).filter((id) => !ids.includes(id)));
    redirect(`/pay/${number}`);
  });
}

/** Called by the browser after Razorpay closes. The webhook reports the same payment if this never arrives. */
export async function confirmPayment(input: { orderId: string; paymentId: string; signature: string }): Promise<FormState> {
  const v = z.object({ orderId: z.string().max(100), paymentId: z.string().max(100), signature: z.string().max(200) }).parse(input);
  const paid = await verifyCheckout(v.orderId, v.paymentId, v.signature);
  if (!paid) return { error: "The payment could not be verified. If money left your account, it will show here shortly or be refunded" };
  await recordPayment(v.orderId, v.paymentId, paid.rupees);
  return { ok: "paid" };
}

/** Test gateway only. Does nothing once real payments are set up. */
export async function payMock(fd: FormData) {
  if (!MOCK) throw new Error("The test gateway is off");
  const me = await requireUser("/dashboard");
  const number = orderNumber.parse(fd.get("number"));
  const [order] = await db.select().from(orders).where(and(eq(orders.number, number), eq(orders.userId, me.id)));
  const payment = order && (await preparePayment(order));
  if (payment) await recordPayment(payment.gatewayOrderId, `pay_mock${publicCode(12)}`, payment.amount);
  redirect(`/orders/${number}?paid=1`);
}

// ---- orders

export async function cancelMyOrder(_: FormState, fd: FormData) {
  return attempt(async () => {
    const me = await requireUser("/dashboard");
    await cancelOrder(orderNumber.parse(fd.get("number")), me.id, true);
    refresh();
    return { ok: "Order cancelled" };
  });
}

export async function askRefund(_: FormState, fd: FormData) {
  return attempt(async () => {
    const me = await requireUser("/dashboard");
    const reason = z.string().trim().min(10, "Tell us what went wrong in a sentence or two").max(1000).parse(fd.get("reason"));
    await requestRefund(orderNumber.parse(fd.get("number")), me.id, reason);
    refresh();
    return { ok: "Request sent. We will reply on this page" };
  });
}

export async function revealCredentials(number: string) {
  const me = await requireUser("/dashboard");
  try {
    return { items: await readDelivered(orderNumber.parse(number), me.id) };
  } catch (e) {
    if (e instanceof ShopError) return { error: e.message };
    throw e;
  }
}

export async function leaveReview(_: FormState, fd: FormData) {
  return attempt(async () => {
    const me = await requireUser("/dashboard");
    const v = z
      .object({ number: orderNumber, rating: z.coerce.number({ error: "Pick a rating" }).int().min(1, "Pick a rating").max(5), body: z.string().trim().min(10, "Write a sentence or two").max(1000) })
      .parse(Object.fromEntries(fd));
    const [order] = await db.select().from(orders).where(and(eq(orders.number, v.number), eq(orders.userId, me.id), eq(orders.status, "completed")));
    if (!order) throw new ShopError("Only delivered orders can be reviewed");
    await db.insert(reviews).values({ orderId: order.id, userId: me.id, rating: v.rating, body: v.body }).onConflictDoNothing();
    await notify("admin", { title: "New review to check", body: `${me.name} gave ${v.rating} out of 5.`, href: "/admin/reviews" });
    refresh();
    return { ok: "Thanks. It shows on the shop once we have checked it" };
  });
}

export async function contactSupport(_: FormState, fd: FormData) {
  return attempt(async () => {
    const v = z
      .object({ name: nameSchema, email: emailSchema, message: z.string().trim().min(10, "Write a little more so we can help").max(3000) })
      .parse(Object.fromEntries(fd));
    if (!(await underLimit(`contact:${await clientIp()}`, 5, 60))) throw new ShopError("Too many messages. Try again in an hour");
    await notify("admin", { title: `Support message from ${v.name}`, body: `${v.message}\n\nReply to ${v.email}` });
    return { ok: "Message sent. We reply by email" };
  });
}
