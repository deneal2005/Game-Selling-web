"use server";

import { and, desc, eq, ilike, isNull, or } from "drizzle-orm";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { audit } from "@/lib/audit";
import { can, requireStaff } from "@/lib/auth";
import { parseCsv } from "@/lib/csv";
import { accountPrivate, accounts, categories, coupons, db, notifications, orders, reviews, sessions, settings, users } from "@/lib/db";
import { attempt, phoneSchema, type FormState } from "@/lib/form";
import { ORDER_STATUS } from "@/lib/labels";
import { rupees } from "@/lib/money";
import { notify } from "@/lib/notify";
import { cancelOrder, confirmOrder, declineRefund, deliverOrder, openCredentials, refundOrder, ShopError } from "@/lib/orders";
import { getSettings } from "@/lib/settings";
import { saveStock, setImages, setStatus, slugify, stockId, stockSchema } from "@/lib/stock";

const uuid = z.uuid();
const done = (ok = "Saved"): FormState => (refresh(), { ok });
const requireEmiPolicy = async () => {
  if (!(await getSettings()).emiDelivery) throw new ShopError("Choose when EMI buyers get the login in Settings before turning EMI on");
};

// ---- command palette

export type Hit = { href: string; label: string; note: string; kind: "Order" | "Stock" | "Customer" };
export async function findAnything(raw: string): Promise<Hit[]> {
  const me = await requireStaff("orders");
  const q = z.string().trim().min(2).max(80).safeParse(raw);
  if (!q.success) return [];
  const like = `%${q.data.replace(/[\\%_]/g, "\\$&")}%`;
  const no = q.data.match(/^(?:stk-?)?0*(\d{1,9})$/i)?.[1];
  const [o, s, c] = await Promise.all([
    db.select().from(orders).where(or(ilike(orders.number, like), ilike(orders.contactName, like), ilike(orders.contactPhone, like))).orderBy(desc(orders.createdAt)).limit(5),
    can(me.role, "admin")
      ? db.select({ id: accounts.id, title: accounts.title, price: accounts.price, status: accounts.status, no: accountPrivate.stockNo }).from(accounts).innerJoin(accountPrivate, eq(accountPrivate.accountId, accounts.id)).where(or(ilike(accounts.searchText, like), no ? eq(accountPrivate.stockNo, Number(no)) : undefined)).orderBy(desc(accountPrivate.stockNo)).limit(6)
      : [],
    db.select({ name: users.name, email: users.email }).from(users).where(or(ilike(users.name, like), ilike(users.email, like))).limit(4),
  ]);
  return [
    ...s.map((x): Hit => ({ kind: "Stock", href: `/admin/inventory/${x.id}`, label: x.title, note: `${stockId(x.no)}, ${rupees(x.price)}, ${x.status}` })),
    ...o.map((x): Hit => ({ kind: "Order", href: `/admin/orders/${x.number}`, label: `${x.number}, ${x.contactName}`, note: ORDER_STATUS[x.status] })),
    ...c.map((x): Hit => ({ kind: "Customer", href: `/admin/customers?q=${encodeURIComponent(x.email)}`, label: x.name, note: x.email })),
  ];
}

// ---- stock

export async function saveStockForm(_: FormState, fd: FormData) {
  return attempt(async () => {
    const me = await requireStaff("admin");
    const id = fd.get("id") ? uuid.parse(fd.get("id")) : undefined;
    const v = stockSchema.parse(Object.fromEntries(fd));
    if (v.emiEnabled) await requireEmiPolicy();
    const shots = z.array(uuid).max(20, "Use at most 20 images").parse(fd.getAll("image"));
    const saved = await db.transaction(async (tx) => {
      const row = await saveStock(tx, v, id);
      await setImages(tx, row.id, shots);
      await audit(me.id, id ? "stock.edit" : "stock.add", stockId(row.stockNo), tx);
      return row;
    });
    if (!id) await notify("admin", { title: `${stockId(saved.stockNo)} added`, body: v.title, href: `/admin/inventory/${saved.id}` });
    redirect(`/admin/inventory/${saved.id}?done=${id ? "saved" : "added"}`);
  });
}

export async function changeStatus(_: FormState, fd: FormData) {
  return attempt(async () => {
    const me = await requireStaff("admin");
    const id = uuid.parse(fd.get("id"));
    const status = z.enum(["available", "reserved", "sold", "unavailable"]).parse(fd.get("status"));
    await db.transaction(async (tx) => {
      await setStatus(tx, id, status);
      await audit(me.id, `stock.status.${status}`, id, tx);
    });
    return done();
  });
}

export async function changePrice(_: FormState, fd: FormData) {
  return attempt(async () => {
    const me = await requireStaff("admin");
    const id = uuid.parse(fd.get("id"));
    const price = z.coerce.number({ error: "Enter a price" }).int("Use whole rupees").min(1, "Enter a price").max(100_000_000).parse(fd.get("price"));
    await db.update(accounts).set({ price, updatedAt: new Date() }).where(eq(accounts.id, id));
    await audit(me.id, "stock.price", `${id} to ₹${price}`);
    return done();
  });
}

export async function revealStock(id: string) {
  const me = await requireStaff("admin");
  const [row] = await db.select().from(accountPrivate).where(eq(accountPrivate.accountId, uuid.parse(id)));
  if (!row?.credentialsEnc) return null;
  await audit(me.id, "credentials.view.admin", stockId(row.stockNo));
  return openCredentials(row.credentialsEnc, row.accountId);
}

/** All rows are saved or none are, so a fixed file can be uploaded again without making doubles. */
export async function importStock(_: FormState, fd: FormData) {
  return attempt(async () => {
    const me = await requireStaff("admin");
    const file = fd.get("file");
    if (!(file instanceof File) || !file.size) throw new ShopError("Pick a CSV file");
    let rows: Record<string, string>[];
    try {
      rows = parseCsv(await file.text());
    } catch (e) {
      throw new ShopError((e as Error).message);
    }
    if (!rows.length || rows.length > 500) throw new ShopError("The file needs between 1 and 500 rows under the header");
    const parsed = rows.map((r, i) => {
      const v = stockSchema.safeParse({ ...r, statusWas: undefined });
      if (!v.success) throw new ShopError(`Row ${i + 2}: ${v.error.issues[0].message}`);
      return v.data;
    });
    if (parsed.some((v) => v.emiEnabled)) await requireEmiPolicy();
    await db.transaction(async (tx) => {
      for (const [i, v] of parsed.entries()) {
        try {
          await saveStock(tx, v);
        } catch (e) {
          throw e instanceof ShopError ? new ShopError(`Row ${i + 2}: ${e.message}`) : e;
        }
      }
      await audit(me.id, "stock.import", `${parsed.length} rows`, tx);
    });
    return done(`${parsed.length} accounts added`);
  });
}

// ---- orders

export async function orderAction(_: FormState, fd: FormData) {
  return attempt(async () => {
    const number = z.string().max(20).parse(fd.get("number"));
    const what = z.enum(["confirm", "deliver", "cancel", "refund", "decline"]).parse(fd.get("what"));
    const me = await requireStaff(what === "refund" || what === "decline" ? "admin" : "orders");
    if (what === "cancel") await cancelOrder(number, me.id, false);
    else await { confirm: confirmOrder, deliver: deliverOrder, refund: refundOrder, decline: declineRefund }[what](number, me.id);
    return done({ confirm: "Order confirmed", deliver: "Delivered. The buyer can see the login now", cancel: "Order cancelled", refund: "Refund sent", decline: "Refund declined" }[what]);
  });
}

// ---- coupons, reviews, customers

const blankNumber = z.preprocess((v) => (v === "" || v == null ? null : v), z.coerce.number().int().min(1).max(100_000_000).nullable());
export async function saveCoupon(_: FormState, fd: FormData) {
  return attempt(async () => {
    const me = await requireStaff("admin");
    const v = z.object({
      code: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{3,20}$/, "Codes use 3 to 20 letters and digits"),
      kind: z.enum(["percent", "amount"]),
      value: z.coerce.number({ error: "Enter a discount" }).int("Use a whole number").min(1, "Enter a discount"),
      minOrder: blankNumber, maxUses: blankNumber,
      expires: z.string().default(""),
    }).refine((c) => c.kind === "amount" || c.value <= 100, "A percentage cannot be over 100").parse(Object.fromEntries(fd));
    const added = await db.insert(coupons).values({
      code: v.code, percent: v.kind === "percent" ? v.value : null, amount: v.kind === "amount" ? v.value : null, minOrder: v.minOrder ?? 0, maxUses: v.maxUses,
      expiresAt: v.expires ? new Date(`${z.iso.date("Pick a valid date").parse(v.expires)}T23:59:59+05:30`) : null,
    }).onConflictDoNothing().returning({ code: coupons.code });
    if (!added.length) throw new ShopError("That code already exists");
    await audit(me.id, "coupon.add", v.code);
    return done("Coupon added");
  });
}
export async function toggleCoupon(_: FormState, fd: FormData) {
  return attempt(async () => {
    const me = await requireStaff("admin");
    const code = z.string().parse(fd.get("code"));
    await db.update(coupons).set({ active: fd.get("active") === "1" }).where(eq(coupons.code, code));
    await audit(me.id, fd.get("active") === "1" ? "coupon.on" : "coupon.off", code);
    return done();
  });
}

export async function moderateReview(_: FormState, fd: FormData) {
  return attempt(async () => {
    const me = await requireStaff("reviews");
    const id = uuid.parse(fd.get("id"));
    const show = fd.get("what") === "publish";
    await db.update(reviews).set({ approvedAt: show ? new Date() : null }).where(eq(reviews.id, id));
    await audit(me.id, show ? "review.publish" : "review.hide", id);
    return done();
  });
}

export async function updateCustomer(_: FormState, fd: FormData) {
  return attempt(async () => {
    const me = await requireStaff("admin");
    const id = uuid.parse(fd.get("id"));
    const what = z.enum(["block", "customer", "support", "admin"]).parse(fd.get("what"));
    if (id === me.id) throw new ShopError("You cannot change your own access");
    const set = what === "block" ? { blockedAt: new Date() } : { role: what, blockedAt: null };
    const [user] = await db.update(users).set(set).where(eq(users.id, id)).returning({ email: users.email });
    await db.delete(sessions).where(eq(sessions.userId, id)); // new access starts with a fresh sign-in
    await audit(me.id, `user.${what}`, user?.email);
    return done();
  });
}

// ---- settings and inbox

export async function saveSettings(_: FormState, fd: FormData) {
  return attempt(async () => {
    const me = await requireStaff("admin");
    const v = z.object({
      emiDelivery: z.enum(["", "after_first", "after_full"]),
      whatsapp: z.union([z.literal(""), phoneSchema]),
      supportEmail: z.union([z.literal(""), z.email("Enter a valid support email")]),
    }).parse(Object.fromEntries(fd));
    const data = { ...v, emiDelivery: v.emiDelivery || null };
    await db.insert(settings).values({ id: 1, data }).onConflictDoUpdate({ target: settings.id, set: { data } });
    await audit(me.id, "settings.save");
    return done();
  });
}

export async function saveCategory(_: FormState, fd: FormData) {
  return attempt(async () => {
    const me = await requireStaff("admin");
    const v = z.object({ name: z.string().trim().min(2, "Name the category").max(60), description: z.string().trim().min(5, "Describe it in a few words").max(200) }).parse(Object.fromEntries(fd));
    if (fd.get("id")) await db.update(categories).set(v).where(eq(categories.id, z.coerce.number().int().parse(fd.get("id"))));
    else {
      const added = await db.insert(categories).values({ ...v, slug: slugify(v.name) }).onConflictDoNothing().returning({ id: categories.id });
      if (!added.length) throw new ShopError("That category already exists");
    }
    await audit(me.id, "category.save", v.name);
    return done();
  });
}

export async function markAllRead() {
  await requireStaff("notifications");
  await db.update(notifications).set({ readAt: new Date() }).where(and(isNull(notifications.userId), isNull(notifications.readAt)));
  refresh();
}
