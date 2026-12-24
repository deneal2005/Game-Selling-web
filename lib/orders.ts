import "server-only";
import { and, asc, eq, inArray, isNull, lt, ne, notInArray, or, sql } from "drizzle-orm";
import { audit } from "./audit";
import { decrypt, publicCode } from "./crypto";
import { accountPrivate, accounts, coupons, db, orderItems, orders, payments, type Tx } from "./db";
import { addMonths, couponDiscount, emiPlan, rupees } from "./money";
import { notify } from "./notify";
import { createGatewayOrder, refundGatewayPayment } from "./payments";
import { getSettings } from "./settings";
import { RESERVE_MINUTES } from "./site";

/** A problem the person can act on. Its message is safe to show. */
export class ShopError extends Error {}

type Order = typeof orders.$inferSelect;
const orderLink = (o: { number: string }) => `/orders/${o.number}`;
const adminLink = (o: { number: string }) => `/admin/orders/${o.number}`;

const itemIds = async (tx: Tx | typeof db, orderId: string) =>
  (await tx.select({ id: orderItems.accountId }).from(orderItems).where(eq(orderItems.orderId, orderId))).map((r) => r.id);

async function lockOrder(tx: Tx, number: string) {
  const [o] = await tx.select().from(orders).where(eq(orders.number, number)).for("update");
  if (!o) throw new ShopError("Order not found");
  return o;
}

async function cancelIn(tx: Tx, order: Order) {
  await tx.update(orders).set({ status: "cancelled" }).where(eq(orders.id, order.id));
  await tx.update(payments).set({ status: "cancelled" }).where(and(eq(payments.orderId, order.id), eq(payments.status, "pending")));
  const ids = await itemIds(tx, order.id);
  await tx.update(accounts).set({ status: "available" }).where(and(inArray(accounts.id, ids), eq(accounts.status, "reserved")));
  if (order.couponCode) await tx.update(coupons).set({ used: sql`greatest(${coupons.used} - 1, 0)` }).where(eq(coupons.code, order.couponCode));
}

/** Frees stock held by unpaid orders whose reservation ran out. */
export async function releaseExpired() {
  const due = and(eq(orders.status, "pending_payment"), lt(orders.expiresAt, new Date()));
  const [any] = await db.select({ id: orders.id }).from(orders).where(due).limit(1);
  if (!any) return;
  await db.transaction(async (tx) => {
    for (const o of await tx.select().from(orders).where(due).for("update", { skipLocked: true })) await cancelIn(tx, o);
  });
}

export async function findCoupon(code: string, subtotal: number, tx: Tx | typeof db = db) {
  const [c] = await tx.select().from(coupons).where(eq(coupons.code, code.trim().toUpperCase()));
  if (!c || !c.active || (c.expiresAt && c.expiresAt < new Date())) throw new ShopError("That coupon is not valid");
  if (c.maxUses != null && c.used >= c.maxUses) throw new ShopError("That coupon has been used up");
  if (subtotal < c.minOrder) throw new ShopError(`That coupon needs an order of ${rupees(c.minOrder)} or more`);
  return { code: c.code, discount: couponDiscount(c, subtotal) };
}

export async function placeOrder(input: {
  user: { id: string; email: string };
  accountIds: string[];
  plan: "full" | "emi";
  coupon?: string;
  contact: { name: string; phone: string };
}) {
  const ids = [...new Set(input.accountIds)];
  if (!ids.length) throw new ShopError("Your cart is empty");
  await releaseExpired();
  const settings = await getSettings();

  const placed = await db.transaction(async (tx) => {
    // One checkout per customer at a time, so the open-order limit below cannot be raced.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${input.user.id}))`);
    const open = await tx
      .select({ id: orders.id, number: orders.number })
      .from(orders)
      .where(and(eq(orders.userId, input.user.id), eq(orders.status, "pending_payment")));
    for (const o of open) {
      const held = await itemIds(tx, o.id);
      if (held.length === ids.length && held.every((id) => ids.includes(id))) return { number: o.number, isNew: false };
    }
    if (open.length >= 3) throw new ShopError("You already have 3 unpaid orders. Pay for one or cancel it first");

    const items = await tx.select().from(accounts).where(inArray(accounts.id, ids)).orderBy(asc(accounts.id)).for("update");
    const gone = items.filter((a) => a.status !== "available");
    if (items.length !== ids.length || gone.length)
      throw new ShopError(gone.length ? `${gone[0].title} was just taken by someone else` : "An account in your cart is no longer listed");

    const subtotal = items.reduce((s, a) => s + a.price, 0);
    let coupon: { code: string; discount: number } | null = null;
    let plan = { fee: 0, total: subtotal, amounts: [subtotal] };
    if (input.plan === "emi") {
      if (input.coupon) throw new ShopError("Coupons only apply to full payment");
      if (items.length !== 1 || !items[0].emiEnabled || !settings.emiDelivery)
        throw new ShopError("Installments are available on a single eligible account per order");
      plan = emiPlan(subtotal, items[0].emiMonths, items[0].emiFeePercent);
    } else if (input.coupon) {
      coupon = await findCoupon(input.coupon, subtotal, tx);
      const total = subtotal - coupon.discount;
      plan = { fee: 0, total, amounts: [total] };
      const took = await tx
        .update(coupons)
        .set({ used: sql`${coupons.used} + 1` })
        .where(and(eq(coupons.code, coupon.code), or(isNull(coupons.maxUses), lt(coupons.used, coupons.maxUses))))
        .returning({ code: coupons.code });
      if (!took.length) throw new ShopError("That coupon has been used up");
    }

    await tx.update(accounts).set({ status: "reserved" }).where(inArray(accounts.id, ids));
    const now = new Date();
    const [order] = await tx.insert(orders).values({
      number: `ML-${publicCode(8)}`,
      userId: input.user.id,
      contactName: input.contact.name,
      contactPhone: input.contact.phone,
      contactEmail: input.user.email,
      plan: input.plan,
      emiDelivery: input.plan === "emi" ? settings.emiDelivery : null,
      subtotal,
      discount: coupon?.discount ?? 0,
      couponCode: coupon?.code,
      emiFee: plan.fee,
      total: plan.total,
      expiresAt: new Date(now.getTime() + RESERVE_MINUTES * 60_000),
    }).returning();
    await tx.insert(orderItems).values(items.map((a) => ({ orderId: order.id, accountId: a.id, title: a.title, price: a.price })));
    await tx.insert(payments).values(plan.amounts.map((amount, i) => ({ orderId: order.id, seq: i + 1, amount, dueAt: addMonths(now, i) })));
    return { number: order.number, isNew: true, total: plan.total };
  });

  if (placed.isNew) {
    await notify({ userId: input.user.id }, {
      title: `Order ${placed.number} placed`,
      body: `Payment is pending. Your account is held for ${RESERVE_MINUTES} minutes.`,
      href: `/pay/${placed.number}`,
    });
    await notify("admin", { title: `New order ${placed.number}`, body: `${rupees(placed.total!)} from ${input.contact.name}, waiting for payment.`, href: adminLink(placed) });
  }
  return placed.number;
}

/** The next unpaid payment on an order, with a gateway order to pay it against. */
export async function preparePayment(order: Order) {
  const [p] = await db
    .select()
    .from(payments)
    .where(and(eq(payments.orderId, order.id), eq(payments.status, "pending")))
    .orderBy(asc(payments.seq))
    .limit(1);
  if (!p) return null;
  if (p.gatewayOrderId) return { ...p, gatewayOrderId: p.gatewayOrderId };
  const created = await createGatewayOrder(p.amount, `${order.number}-${p.seq}`);
  // Two tabs may race here. Whoever stored an id first wins, so both pay the same gateway order.
  await db.update(payments).set({ gatewayOrderId: created }).where(and(eq(payments.id, p.id), isNull(payments.gatewayOrderId)));
  const [fresh] = await db.select({ id: payments.gatewayOrderId }).from(payments).where(eq(payments.id, p.id));
  return { ...p, gatewayOrderId: fresh.id! };
}

export const mayDeliver = (o: Pick<Order, "paymentStatus" | "emiDelivery">) =>
  o.paymentStatus === "paid" || (o.paymentStatus === "partial" && o.emiDelivery === "after_first");

/**
 * Records captured money. Safe to call any number of times for one payment, since the browser callback and
 * the webhook both report it. `amount` is what the gateway says it received.
 */
export async function recordPayment(gatewayOrderId: string, gatewayPaymentId: string, amount: number | null) {
  const result = await db.transaction(async (tx) => {
    const [ref] = await tx.select({ orderId: payments.orderId }).from(payments).where(eq(payments.gatewayOrderId, gatewayOrderId));
    if (!ref) return null;
    const [order] = await tx.select().from(orders).where(eq(orders.id, ref.orderId)).for("update");
    const [p] = await tx.select().from(payments).where(eq(payments.gatewayOrderId, gatewayOrderId));
    if (p.status !== "pending" && p.status !== "cancelled") return null;
    if (amount !== null && amount !== p.amount) throw new Error(`Payment ${gatewayPaymentId} is ₹${amount}, expected ₹${p.amount}`);

    await tx.update(payments).set({ status: "paid", gatewayPaymentId, paidAt: new Date() }).where(eq(payments.id, p.id));
    const ids = await itemIds(tx, order.id);
    let status: Order["status"] = order.status;
    let refundReason = order.refundReason;
    let late = false;
    if (order.status === "cancelled") {
      // Money arrived after the hold ran out. Take the stock back if nobody else has it, otherwise queue a refund.
      const stock = await tx.select().from(accounts).where(inArray(accounts.id, ids)).orderBy(asc(accounts.id)).for("update");
      if (stock.every((a) => a.status === "available")) {
        await tx.update(accounts).set({ status: "reserved" }).where(inArray(accounts.id, ids));
        await tx.update(payments).set({ status: "pending" }).where(and(eq(payments.orderId, order.id), eq(payments.status, "cancelled")));
        if (order.couponCode) await tx.update(coupons).set({ used: sql`${coupons.used} + 1` }).where(eq(coupons.code, order.couponCode));
        status = "pending_payment";
      } else {
        late = true;
        status = "refund_requested";
        refundReason = "Paid after the hold expired and the account was no longer available";
      }
    }
    if (status === "pending_payment") status = "awaiting_confirmation";

    const [{ left }] = await tx
      .select({ left: sql<number>`count(*)::int` })
      .from(payments)
      .where(and(eq(payments.orderId, order.id), inArray(payments.status, ["pending", "cancelled"])));
    const paymentStatus = left ? ("partial" as const) : ("paid" as const);
    await tx.update(orders).set({ status, paymentStatus, refundReason }).where(eq(orders.id, order.id));
    if (paymentStatus === "paid" && status !== "refund_requested") await tx.update(accounts).set({ status: "sold" }).where(inArray(accounts.id, ids));
    return { order: { ...order, status, paymentStatus }, payment: p, late };
  });
  if (!result) return;
  const { order, payment, late } = result;

  const part = order.plan === "emi" ? `Installment ${payment.seq} of ` : "Payment of ";
  if (late) {
    await notify({ userId: order.userId }, { title: `Refund on the way for ${order.number}`, body: "Your payment arrived after the hold ended and the account had been sold. We are refunding it.", href: orderLink(order) });
    await notify("admin", { title: `Refund needed on ${order.number}`, body: "The payment arrived after the account was sold to someone else.", href: adminLink(order) });
    return;
  }
  await notify({ userId: order.userId }, { title: `Payment received for ${order.number}`, body: `${part}${rupees(payment.amount)} is confirmed.`, href: orderLink(order) });
  await notify("admin", { title: `Payment verified on ${order.number}`, body: `${part}${rupees(payment.amount)} from ${order.contactName}.`, href: adminLink(order) });
  if (order.deliveredAt) return;
  if (mayDeliver(order) && (await autoDeliverable(order.id))) await deliverOrder(order.number, null);
  else if (order.status === "awaiting_delivery" && mayDeliver(order))
    await notify("admin", { title: `${order.number} is ready to deliver`, body: "Every payment it was waiting for has arrived.", href: adminLink(order) });
}

async function autoDeliverable(orderId: string) {
  const items = await db
    .select({ mode: accounts.deliveryMode, creds: accountPrivate.credentialsEnc })
    .from(orderItems)
    .innerJoin(accounts, eq(accounts.id, orderItems.accountId))
    .innerJoin(accountPrivate, eq(accountPrivate.accountId, accounts.id))
    .where(eq(orderItems.orderId, orderId));
  return items.every((i) => i.mode === "automatic" && i.creds);
}

export async function confirmOrder(number: string, staffId: string) {
  const order = await db.transaction(async (tx) => {
    const o = await lockOrder(tx, number);
    if (o.status !== "awaiting_confirmation") throw new ShopError("Only a paid order waiting for confirmation can be confirmed");
    await tx.update(orders).set({ status: "awaiting_delivery", confirmedAt: new Date() }).where(eq(orders.id, o.id));
    await audit(staffId, "order.confirm", number, tx);
    return o;
  });
  await notify({ userId: order.userId }, { title: `Order ${number} confirmed`, body: "We checked your payment and are preparing the login details.", href: orderLink(order) });
}

/** Makes the login details readable on the buyer's order page. staffId is null for automatic delivery. */
export async function deliverOrder(number: string, staffId: string | null) {
  const order = await db.transaction(async (tx) => {
    const o = await lockOrder(tx, number);
    if (o.deliveredAt || !["awaiting_confirmation", "awaiting_delivery"].includes(o.status)) throw new ShopError("This order is not waiting for delivery");
    if (!mayDeliver(o)) throw new ShopError("Installments are still due before this order can be delivered");
    const ids = await itemIds(tx, o.id);
    const missing = await tx.select({ id: accountPrivate.accountId }).from(accountPrivate).where(and(inArray(accountPrivate.accountId, ids), isNull(accountPrivate.credentialsEnc)));
    if (missing.length) throw new ShopError("Add the login details to this stock entry before delivering");
    const now = new Date();
    await tx.update(orders).set({ status: "completed", deliveredAt: now, confirmedAt: o.confirmedAt ?? now }).where(eq(orders.id, o.id));
    await tx.update(accounts).set({ status: "sold" }).where(inArray(accounts.id, ids));
    await audit(staffId, staffId ? "order.deliver" : "order.deliver.auto", number, tx);
    return o;
  });
  await notify({ userId: order.userId }, { title: `Order ${number} delivered`, body: "Sign in to see the login details on your order page.", href: orderLink(order) });
}

/** Decrypts delivered login details for the buyer. */
export async function readDelivered(number: string, userId: string) {
  const rows = await db
    .select({ accountId: orderItems.accountId, title: orderItems.title, sealed: accountPrivate.credentialsEnc })
    .from(orders)
    .innerJoin(orderItems, eq(orderItems.orderId, orders.id))
    .innerJoin(accountPrivate, eq(accountPrivate.accountId, orderItems.accountId))
    .where(and(eq(orders.number, number), eq(orders.userId, userId), sql`${orders.deliveredAt} is not null`, ne(orders.status, "refunded")));
  if (!rows.length) throw new ShopError("These details are not available");
  await audit(userId, "credentials.view.customer", number);
  return rows.map((r) => ({ title: r.title, ...openCredentials(r.sealed!, r.accountId) }));
}
export type Credentials = { login: string; password: string; extra: string };
export const openCredentials = (sealed: string, accountId: string) => JSON.parse(decrypt(sealed, accountId)) as Credentials;

/** Cancels an unpaid order. Pass userId to limit it to that customer's own orders. */
export async function cancelOrder(number: string, actorId: string, ownOnly: boolean) {
  const order = await db.transaction(async (tx) => {
    const o = await lockOrder(tx, number);
    if (ownOnly && o.userId !== actorId) throw new ShopError("Order not found");
    if (o.status !== "pending_payment") throw new ShopError("Only unpaid orders can be cancelled. Use a refund instead");
    await cancelIn(tx, o);
    await audit(actorId, "order.cancel", number, tx);
    return o;
  });
  if (!ownOnly) await notify({ userId: order.userId }, { title: `Order ${number} cancelled`, body: "Nothing was charged.", href: orderLink(order) });
}

export async function requestRefund(number: string, userId: string, reason: string) {
  await db.transaction(async (tx) => {
    const o = await lockOrder(tx, number);
    if (o.userId !== userId) throw new ShopError("Order not found");
    if (!["awaiting_confirmation", "awaiting_delivery", "completed"].includes(o.status)) throw new ShopError("A refund cannot be requested on this order");
    await tx.update(orders).set({ status: "refund_requested", refundReason: reason }).where(eq(orders.id, o.id));
  });
  await notify("admin", { title: `Refund requested on ${number}`, body: reason, href: `/admin/orders/${number}` });
}

export async function declineRefund(number: string, staffId: string) {
  const order = await db.transaction(async (tx) => {
    const o = await lockOrder(tx, number);
    if (o.status !== "refund_requested") throw new ShopError("There is no refund request on this order");
    const [{ sold }] = await tx
      .select({ sold: sql<number>`count(*)::int` })
      .from(orderItems)
      .innerJoin(orders, eq(orders.id, orderItems.orderId))
      .where(and(inArray(orderItems.accountId, await itemIds(tx, o.id)), ne(orders.id, o.id), sql`${orders.status} not in ('cancelled','refunded')`));
    if (sold) throw new ShopError("Another customer has this account, so this payment has to be refunded");
    const back = o.deliveredAt ? "completed" : o.confirmedAt ? "awaiting_delivery" : "awaiting_confirmation";
    await tx.update(orders).set({ status: back }).where(eq(orders.id, o.id));
    await audit(staffId, "refund.decline", number, tx);
    return o;
  });
  await notify({ userId: order.userId }, { title: `Refund declined for ${number}`, body: "Message support if you want to talk it through.", href: orderLink(order) });
}

/** Refunds every captured payment. Each one is claimed first so two clicks cannot refund it twice. */
export async function refundOrder(number: string, staffId: string) {
  const [order] = await db.select().from(orders).where(eq(orders.number, number));
  if (!order || !["awaiting_confirmation", "awaiting_delivery", "completed", "refund_requested"].includes(order.status)) throw new ShopError("This order has nothing to refund");
  const paid = await db.select().from(payments).where(and(eq(payments.orderId, order.id), eq(payments.status, "paid")));
  for (const p of paid) {
    const claimed = await db.update(payments).set({ status: "refunding" }).where(and(eq(payments.id, p.id), eq(payments.status, "paid"))).returning({ id: payments.id });
    if (!claimed.length) continue;
    try {
      await refundGatewayPayment(p.gatewayPaymentId!, p.amount);
    } catch (e) {
      // A timeout may still have gone through. Razorpay refuses a second full refund, so trying again is safe.
      await db.update(payments).set({ status: "paid" }).where(eq(payments.id, p.id));
      console.error("refund failed", number, e);
      throw new ShopError(`Installment ${p.seq} could not be refunded. Check it in Razorpay, then try again`);
    }
    await db.update(payments).set({ status: "refunded" }).where(eq(payments.id, p.id));
  }
  await db.transaction(async (tx) => {
    const o = await lockOrder(tx, number);
    const [{ busy }] = await tx.select({ busy: sql<number>`count(*)::int` }).from(payments).where(and(eq(payments.orderId, o.id), eq(payments.status, "refunding")));
    if (busy) throw new ShopError("Another refund on this order is still running");
    if (o.status === "refunded") return;
    await tx.update(orders).set({ status: "refunded", paymentStatus: "refunded" }).where(eq(orders.id, o.id));
    await tx.update(payments).set({ status: "cancelled" }).where(and(eq(payments.orderId, o.id), eq(payments.status, "pending")));
    // A delivered login has been seen, so that stock waits for a password change before it is listed again.
    const mine = await itemIds(tx, o.id);
    const elsewhere = tx
      .select({ id: orderItems.accountId })
      .from(orderItems)
      .innerJoin(orders, eq(orders.id, orderItems.orderId))
      .where(and(ne(orders.id, o.id), sql`${orders.status} not in ('cancelled','refunded')`));
    await tx
      .update(accounts)
      .set({ status: o.deliveredAt ? "unavailable" : "available" })
      .where(and(inArray(accounts.id, mine), notInArray(accounts.id, elsewhere)));
    await audit(staffId, "order.refund", number, tx);
  });
  await notify({ userId: order.userId }, { title: `Refund sent for ${number}`, body: "It usually reaches your bank in 5 to 7 working days.", href: orderLink(order) });
}

/** Daily: remind about installments due within 3 days, and chase overdue ones every 3 days. */
export async function sendEmiReminders(now = new Date()) {
  const soon = new Date(now.getTime() + 3 * 86_400_000);
  const quiet = new Date(now.getTime() - 3 * 86_400_000);
  const due = await db
    .select({ payment: payments, number: orders.number, userId: orders.userId, name: orders.contactName })
    .from(payments)
    .innerJoin(orders, eq(orders.id, payments.orderId))
    .where(and(
      eq(payments.status, "pending"), eq(orders.plan, "emi"), lt(payments.dueAt, soon),
      inArray(orders.status, ["awaiting_confirmation", "awaiting_delivery", "completed"]),
      or(isNull(payments.remindedAt), lt(payments.remindedAt, quiet)),
    ));
  for (const { payment: p, number, userId, name } of due) {
    const late = p.dueAt < now;
    const day = p.dueAt.toLocaleDateString("en-IN", { day: "numeric", month: "long", timeZone: "Asia/Kolkata" });
    await notify({ userId }, {
      title: late ? `Installment overdue on ${number}` : `Installment due on ${day}`,
      body: `Installment ${p.seq} of ${rupees(p.amount)} for order ${number} ${late ? "was" : "is"} due on ${day}.`,
      href: `/pay/${number}`,
    });
    if (late) await notify("admin", { title: `Installment overdue on ${number}`, body: `${name} owes ${rupees(p.amount)} since ${day}.`, href: "/admin/emi" });
    await db.update(payments).set({ remindedAt: now }).where(eq(payments.id, p.id));
  }
  return due.length;
}
