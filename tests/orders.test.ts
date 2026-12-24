import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { after, beforeEach, test } from "node:test";
import { and, eq, isNull, sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/postgres-js/migrator";

// Runs against its own database, which it wipes.
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? "postgres://mlbb:mlbb@localhost:5432/mlbb_test";
process.env.CREDENTIALS_KEY = Buffer.alloc(32, 7).toString("base64");
process.env.PAYMENTS_MOCK = "1";
process.env.RAZORPAY_WEBHOOK_SECRET = "whsec";
delete process.env.RAZORPAY_KEY_ID;

const d = await import("../lib/db");
const o = await import("../lib/orders");
const { saveStock, setStatus, stockSchema } = await import("../lib/stock");
const catalog = await import("../lib/catalog");
const { readWebhook } = await import("../lib/payments");
const { db } = d;

assert.match(process.env.DATABASE_URL, /test/, "refusing to wipe a database without test in its name");
await migrate(db, { migrationsFolder: "drizzle" });
after(() => d.client.end());

let buyer: { id: string; email: string }, rival: { id: string; email: string };
beforeEach(async () => {
  await db.execute(sql`truncate users, accounts, categories, orders, coupons, notifications, audit_logs, settings restart identity cascade`);
  await db.insert(d.categories).values({ slug: "mythic", name: "Mythic", description: "" });
  const base = { phone: "919800000000", passwordHash: "x" };
  [buyer, rival] = await db.insert(d.users).values([{ ...base, name: "Asha", email: "a@x.in" }, { ...base, name: "Ravi", email: "r@x.in" }]).returning();
});

const stock = async (over: Record<string, unknown> = {}) => {
  const v = stockSchema.parse({
    title: "Mythic Gusion main", price: 7000, cost: 5000, totalSkins: 120, rank: "Mythic", category: "mythic", heroSkins: "Gusion K', Chou Thunderfist",
    ownerName: "SECRET-OWNER", login: "u@x.in", password: "pw-123", ...over,
  });
  return (await db.transaction((tx) => saveStock(tx, v))).id;
};
const place = (user: typeof buyer, accountIds: string[], more: Partial<Parameters<typeof o.placeOrder>[0]> = {}) =>
  o.placeOrder({ user, accountIds, plan: "full", contact: { name: "Asha", phone: "919800000000" }, ...more });
const order = async (n: string) => (await db.select().from(d.orders).where(eq(d.orders.number, n)))[0];
const status = async (id: string) => (await db.select().from(d.accounts).where(eq(d.accounts.id, id)))[0].status;
const pay = async (n: string) => {
  const p = (await o.preparePayment(await order(n)))!;
  await o.recordPayment(p.gatewayOrderId, `pay_${p.gatewayOrderId}`, p.amount);
  return p;
};
const expire = (n: string) => db.update(d.orders).set({ expiresAt: new Date(0) }).where(eq(d.orders.number, n));

test("two buyers racing for one account: exactly one wins", async () => {
  const id = await stock();
  const r = await Promise.allSettled([place(buyer, [id]), place(rival, [id])]);
  assert.deepEqual(r.map((x) => x.status).sort(), ["fulfilled", "rejected"]);
  assert.equal(await status(id), "reserved");
});

test("double submit by one buyer returns the same order", async () => {
  const id = await stock();
  const [a, b] = await Promise.all([place(buyer, [id]), place(buyer, [id])]);
  assert.equal(a, b);
});

test("manual delivery: pay, confirm, deliver, read", async () => {
  const id = await stock();
  const n = await place(buyer, [id]);
  const p = await pay(n);
  await o.recordPayment(p.gatewayOrderId, "pay_again", p.amount); // webhook repeats the callback
  assert.equal((await order(n)).status, "awaiting_confirmation");
  assert.equal(await status(id), "sold");
  await assert.rejects(o.readDelivered(n, buyer.id), o.ShopError);
  await o.confirmOrder(n, buyer.id);
  await o.deliverOrder(n, buyer.id);
  assert.equal((await order(n)).status, "completed");
  assert.equal((await o.readDelivered(n, buyer.id))[0].password, "pw-123");
  await assert.rejects(o.readDelivered(n, rival.id), o.ShopError);
  await assert.rejects(o.deliverOrder(n, buyer.id), o.ShopError);
});

test("automatic delivery fires on payment, only when login details exist", async () => {
  const n = await place(buyer, [await stock({ deliveryMode: "automatic" })]);
  await pay(n);
  assert.equal((await order(n)).status, "completed");
  const m = await place(buyer, [await stock({ deliveryMode: "automatic", login: "", password: "" })]);
  await pay(m);
  assert.equal((await order(m)).status, "awaiting_confirmation");
});

test("a wrong amount is refused", async () => {
  const n = await place(buyer, [await stock()]);
  const p = (await o.preparePayment(await order(n)))!;
  await assert.rejects(o.recordPayment(p.gatewayOrderId, "pay_x", 1));
  assert.equal((await order(n)).paymentStatus, "pending");
});

test("expired hold frees the stock, and a late payment queues a refund if it was resold", async () => {
  const id = await stock();
  const n = await place(buyer, [id]);
  const late = (await o.preparePayment(await order(n)))!;
  await expire(n);
  const m = await place(rival, [id]);
  assert.equal((await order(n)).status, "cancelled");
  await o.recordPayment(late.gatewayOrderId, "pay_late", late.amount);
  assert.equal((await order(n)).status, "refund_requested");
  await assert.rejects(o.declineRefund(n, rival.id), /has to be refunded/);
  await o.refundOrder(n, rival.id);
  assert.equal(await status(id), "reserved", "the second buyer keeps the hold");
  await pay(m);
  assert.equal(await status(id), "sold");
});

test("late payment revives the order when the stock is still free", async () => {
  const id = await stock();
  const n = await place(buyer, [id]);
  const p = (await o.preparePayment(await order(n)))!;
  await expire(n);
  await o.releaseExpired();
  assert.equal(await status(id), "available");
  await o.recordPayment(p.gatewayOrderId, "pay_l", p.amount);
  assert.equal((await order(n)).status, "awaiting_confirmation");
  assert.equal(await status(id), "sold");
});

test("EMI needs a delivery policy, and after_full holds delivery until the last installment", async () => {
  const id = await stock({ price: 10000, emiEnabled: "on", emiMonths: 3, emiFeePercent: 5, deliveryMode: "automatic" });
  await assert.rejects(place(buyer, [id], { plan: "emi" }), o.ShopError);
  await db.insert(d.settings).values({ data: { emiDelivery: "after_full" } });
  const n = await place(buyer, [id], { plan: "emi" });
  assert.equal((await order(n)).total, 10500);
  await pay(n);
  assert.equal((await order(n)).paymentStatus, "partial");
  assert.equal(await status(id), "reserved");
  await o.confirmOrder(n, buyer.id);
  await assert.rejects(o.deliverOrder(n, buyer.id), /Installments/);
  assert.equal(await o.sendEmiReminders(new Date(Date.now() + 40 * 86_400_000)), 1);
  assert.equal(await o.sendEmiReminders(new Date(Date.now() + 40 * 86_400_000)), 0, "no repeat within 3 days");
  await pay(n);
  await pay(n);
  assert.equal((await order(n)).status, "completed");
  assert.equal(await o.preparePayment(await order(n)), null);
});

test("EMI after_first delivers on the first installment and stays completed after the next", async () => {
  await db.insert(d.settings).values({ data: { emiDelivery: "after_first" } });
  const n = await place(buyer, [await stock({ emiEnabled: "on", deliveryMode: "automatic" })], { plan: "emi" });
  await pay(n);
  assert.equal((await order(n)).status, "completed");
  await pay(n);
  assert.deepEqual([(await order(n)).status, (await order(n)).paymentStatus], ["completed", "partial"]);
});

test("a one-use coupon works once, and cancelling gives it back", async () => {
  await db.insert(d.coupons).values({ code: "FIRST10", percent: 10, maxUses: 1 });
  const [a, b] = [await stock(), await stock()];
  const r = await Promise.allSettled([place(buyer, [a], { coupon: "first10" }), place(rival, [b], { coupon: "FIRST10" })]);
  const won = r.find((x) => x.status === "fulfilled")!;
  assert.equal(r.filter((x) => x.status === "fulfilled").length, 1);
  assert.equal((await order(won.value)).total, 6300);
  await assert.rejects(o.cancelOrder(won.value, "00000000-0000-0000-0000-000000000000", true), /not found/);
  await o.cancelOrder(won.value, (await order(won.value)).userId, true);
  assert.equal((await db.select().from(d.coupons))[0].used, 0);
});

test("refund: relists undelivered stock, holds back delivered stock", async () => {
  const [a, b] = [await stock(), await stock({ deliveryMode: "automatic" })];
  const n = await place(buyer, [a]), m = await place(buyer, [b]);
  await pay(n);
  await pay(m);
  await o.requestRefund(n, buyer.id, "Changed my mind");
  await Promise.allSettled([o.refundOrder(n, buyer.id), o.refundOrder(n, buyer.id)]);
  await o.refundOrder(m, buyer.id);
  assert.equal((await order(n)).status, "refunded");
  assert.deepEqual([await status(a), await status(b)], ["available", "unavailable"]);
  await assert.rejects(o.readDelivered(m, buyer.id), o.ShopError);
});

test("stock held by an order cannot be put back on sale", async () => {
  const id = await stock();
  await place(buyer, [id]);
  await assert.rejects(db.transaction((tx) => setStatus(tx, id, "available")), o.ShopError);
});

test("public queries never return private stock data", async () => {
  const id = await stock();
  const [row] = await db.select().from(d.accounts).where(eq(d.accounts.id, id));
  const f = catalog.filterSchema.parse({ q: "gusion", skin: "Chou Thunderfist", max: "8000" });
  const out = JSON.stringify([await catalog.searchAccounts(f), await catalog.getAccount(row.slug), await catalog.accountsByIds([id, "junk"]), await catalog.filterOptions()]);
  assert.ok(out.includes("Mythic Gusion main"));
  for (const secret of ["SECRET-OWNER", "stock", "cost", "5000", "credentials", "pw-123"]) assert.ok(!out.includes(secret), secret);
  assert.equal((await catalog.searchAccounts(catalog.filterSchema.parse({ q: "100%' or 1=1" }))).total, 0);
});

test("related accounts and category counts", async () => {
  const [a, b] = [await stock({ rareSkins: "Gusion K'" }), await stock({ rareSkins: "Gusion K'", price: 90 })];
  const [row] = await db.select().from(d.accounts).where(eq(d.accounts.id, a));
  assert.deepEqual((await catalog.relatedAccounts(row)).map((r) => r.id), [b]);
  assert.equal((await catalog.listCategories())[0].available, 2);
  await place(buyer, [b]);
  assert.equal((await catalog.listCategories())[0].available, 1);
});

test("webhook needs a valid signature", () => {
  const raw = '{"event":"payment.captured","payload":{}}';
  assert.equal(readWebhook(raw, createHmac("sha256", "whsec").update(raw).digest("hex"))?.event, "payment.captured");
  assert.equal(readWebhook(raw, "00"), null);
  assert.equal(readWebhook(raw, null), null);
});

test("admin hears about every new order and payment", async () => {
  await pay(await place(buyer, [await stock()]));
  const inbox = await db.select().from(d.notifications).where(and(isNull(d.notifications.userId)));
  assert.equal(inbox.length, 2);
});
