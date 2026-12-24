import { desc, eq, inArray, isNotNull } from "drizzle-orm";
import Link from "next/link";
import { Head, Table } from "@/components/admin";
import { requireStaff } from "@/lib/auth";
import { accountPrivate, accounts, db, orderItems, orders } from "@/lib/db";
import { dayTime } from "@/lib/labels";
import { mayDeliver } from "@/lib/orders";
import { stockId } from "@/lib/stock";

export const metadata = { title: "Delivery" };

export default async function Deliveries() {
  await requireStaff("orders");
  const [waiting, sent] = await Promise.all([
    db.select({ o: orders, title: orderItems.title, stockNo: accountPrivate.stockNo, creds: accountPrivate.credentialsEnc, mode: accounts.deliveryMode }).from(orders).innerJoin(orderItems, eq(orderItems.orderId, orders.id)).innerJoin(accounts, eq(accounts.id, orderItems.accountId)).innerJoin(accountPrivate, eq(accountPrivate.accountId, accounts.id))
      .where(inArray(orders.status, ["awaiting_confirmation", "awaiting_delivery"])).orderBy(orders.createdAt),
    db.select().from(orders).where(isNotNull(orders.deliveredAt)).orderBy(desc(orders.deliveredAt)).limit(20),
  ]);
  return (
    <>
      <Head title="Delivery" />
      <h2 className="mb-3 text-lg">Waiting</h2>
      <Table head={["Order", "Stock ID", "Account", "Delivery", "Blocked by"]} empty="No deliveries waiting" rows={waiting.map(({ o, title, stockNo, creds, mode }) => ({ key: o.id + stockNo, cells: [
        <Link key="o" href={`/admin/orders/${o.number}`} className="row-link whitespace-nowrap">{o.number}</Link>, <span key="s" className="whitespace-nowrap text-soft">{stockId(stockNo)}</span>, title, mode === "automatic" ? "Automatic" : "Manual",
        !creds ? <span key="b" className="text-warn">Login missing</span> : !mayDeliver(o) ? "Installments due" : o.status === "awaiting_confirmation" ? "Order not confirmed" : "Ready to deliver",
      ] }))} />
      <h2 className="mt-10 mb-3 text-lg">Last 20 delivered</h2>
      <Table head={["Order", "Customer", "Delivered"]} rows={sent.map((o) => ({ key: o.id, cells: [<Link key="o" href={`/admin/orders/${o.number}`} className="row-link whitespace-nowrap">{o.number}</Link>, o.contactName, <span key="d" className="text-soft">{dayTime(o.deliveredAt!)}</span>] }))} />
    </>
  );
}
