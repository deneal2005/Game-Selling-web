import "server-only";
import { and, count, desc, eq, inArray, sql } from "drizzle-orm";
import { accountPrivate, accounts, categories, db, orderItems, orders, payments } from "./db";

const paidDay = sql`(${payments.paidAt} at time zone 'Asia/Kolkata')`;

/** Money received per day, with empty days filled in. */
export async function dailyRevenue(days: number) {
  const rows = await db.execute<{ day: string; amount: number }>(sql`
    select to_char(d, 'YYYY-MM-DD') as day, coalesce(sum(${payments.amount}), 0)::int as amount
    from generate_series((now() at time zone 'Asia/Kolkata')::date - ${days - 1}::int, (now() at time zone 'Asia/Kolkata')::date, interval '1 day') d
    left join ${payments} on ${payments.status} = 'paid' and ${paidDay}::date = d::date
    group by d order by d`);
  return [...rows];
}

/** One row per fully paid order: what came in, what the stock cost, and when the last payment landed. */
const settled = sql`
  select o.id, o.total, max(p.paid_at) at time zone 'Asia/Kolkata' as at,
    (select coalesce(sum(ap.cost), 0) from ${orderItems} oi join ${accountPrivate} ap on ap.account_id = oi.account_id where oi.order_id = o.id)::int as cost,
    (select count(*) from ${orderItems} oi where oi.order_id = o.id)::int as items
  from ${orders} o join ${payments} p on p.order_id = o.id
  where o.payment_status = 'paid' and o.status not in ('refund_requested', 'refunded', 'cancelled')
  group by o.id`;

export async function monthlyProfit(months = 12) {
  return [...await db.execute<{ month: string; orders: number; sold: number; revenue: number; cost: number }>(sql`
    select to_char(at, 'YYYY-MM') as month, count(*)::int as orders, sum(items)::int as sold, sum(total)::int as revenue, sum(cost)::int as cost
    from (${settled}) s where at >= date_trunc('month', now() at time zone 'Asia/Kolkata') - make_interval(months => ${months - 1}::int)
    group by 1 order by 1 desc`)];
}

export async function overview() {
  const [[now], [stock], byStatus, [month]] = await Promise.all([
    db.execute<{ this: number; last: number }>(sql`
      select coalesce(sum(amount) filter (where ${paidDay} >= date_trunc('month', now() at time zone 'Asia/Kolkata')), 0)::int as this,
        coalesce(sum(amount) filter (where ${paidDay} < date_trunc('month', now() at time zone 'Asia/Kolkata') and ${paidDay} >= date_trunc('month', now() at time zone 'Asia/Kolkata') - interval '1 month'), 0)::int as last
      from ${payments} where ${payments.status} = 'paid'`),
    db.select({ n: count(), value: sql<number>`coalesce(sum(${accounts.price}), 0)::int`, cost: sql<number>`coalesce(sum(${accountPrivate.cost}), 0)::int` })
      .from(accounts).innerJoin(accountPrivate, eq(accountPrivate.accountId, accounts.id)).where(eq(accounts.status, "available")),
    db.select({ status: orders.status, n: count() }).from(orders).groupBy(orders.status),
    monthlyProfit(1),
  ]);
  const thisMonth = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }).slice(0, 7);
  const m = month?.month === thisMonth ? month : null;
  return { revenue: now, stock, orders: Object.fromEntries(byStatus.map((r) => [r.status, r.n])) as Record<string, number>, profit: m ? m.revenue - m.cost : 0, sold: m?.sold ?? 0 };
}

export const categorySales = () =>
  db
    .select({
      name: categories.name,
      available: sql<number>`count(*) filter (where ${accounts.status} = 'available')::int`,
      sold: sql<number>`count(*) filter (where ${accounts.status} = 'sold')::int`,
      revenue: sql<number>`coalesce(sum(${accounts.price}) filter (where ${accounts.status} = 'sold'), 0)::int`,
    })
    .from(accounts)
    .innerJoin(categories, eq(categories.id, accounts.categoryId))
    .groupBy(categories.id)
    .orderBy(desc(sql`4`));

export const inventoryReport = () =>
  db
    .select({
      stockNo: accountPrivate.stockNo, title: accounts.title, category: categories.name, status: accounts.status, price: accounts.price,
      cost: accountPrivate.cost, createdAt: accounts.createdAt,
      days: sql<number>`extract(day from now() - ${accounts.createdAt})::int`,
    })
    .from(accounts)
    .innerJoin(accountPrivate, eq(accountPrivate.accountId, accounts.id))
    .innerJoin(categories, eq(categories.id, accounts.categoryId))
    .orderBy(accountPrivate.stockNo);

/** Unpaid installments on live orders, oldest first. */
export const openInstallments = () =>
  db
    .select({ id: payments.id, seq: payments.seq, amount: payments.amount, dueAt: payments.dueAt, remindedAt: payments.remindedAt, number: orders.number, name: orders.contactName, phone: orders.contactPhone, delivered: orders.deliveredAt })
    .from(payments)
    .innerJoin(orders, eq(orders.id, payments.orderId))
    .where(and(eq(orders.plan, "emi"), eq(payments.status, "pending"), inArray(orders.status, ["awaiting_confirmation", "awaiting_delivery", "completed"])))
    .orderBy(payments.dueAt);
