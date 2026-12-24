import { and, count, desc, eq, gte, ilike, or } from "drizzle-orm";
import Link from "next/link";
import { z } from "zod";
import { Head, Pager, pageOf, Table, Tabs } from "@/components/admin";
import { Status } from "@/components/status";
import { requireStaff } from "@/lib/auth";
import { db, orders } from "@/lib/db";
import { dayTime, ORDER_STATUS, PAY_STATUS } from "@/lib/labels";
import { rupees } from "@/lib/money";
import { releaseExpired } from "@/lib/orders";

export const metadata = { title: "Orders" };
const SIZE = 50;
const VIEWS = ["new", "paid", ...Object.keys(ORDER_STATUS)] as ["new", "paid", ...(keyof typeof ORDER_STATUS)[]];

export default async function Orders({ searchParams }: PageProps<"/admin/orders">) {
  await requireStaff("orders");
  await releaseExpired();
  const raw = await searchParams;
  const view = z.enum(VIEWS).optional().catch(undefined).parse(raw.view);
  const q = z.string().trim().max(100).catch("").parse(raw.q);
  const page = pageOf(raw.page);
  const like = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
  const newSince = gte(orders.createdAt, new Date(new Date().getTime() - 86_400_000));
  const where = and(
    view === "new" ? newSince : view === "paid" ? eq(orders.paymentStatus, "paid") : view ? eq(orders.status, view) : undefined,
    q ? or(ilike(orders.number, like), ilike(orders.contactName, like), ilike(orders.contactEmail, like), ilike(orders.contactPhone, like)) : undefined,
  );
  const [rows, [{ n }], counts, [fresh]] = await Promise.all([
    db.select().from(orders).where(where).orderBy(desc(orders.createdAt)).limit(SIZE).offset((page - 1) * SIZE),
    db.select({ n: count() }).from(orders).where(where),
    db.select({ status: orders.status, n: count() }).from(orders).groupBy(orders.status),
    db.select({ n: count() }).from(orders).where(newSince),
  ]);
  return (
    <>
      <Head title="Orders"><form className="flex gap-2">{view && <input type="hidden" name="view" value={view} />}<input type="search" name="q" defaultValue={q} aria-label="Order number, name, email or phone" placeholder="Order, name or phone" className="field h-10 w-56" /><button className="btn-side h-10">Search</button></form></Head>
      <Tabs base="/admin/orders" param="view" value={view ?? ""} options={[{ value: "", label: "All" }, { value: "new", label: "Last 24 hours", n: fresh.n }, { value: "paid", label: "Paid" }, ...Object.entries(ORDER_STATUS).map(([value, label]) => ({ value, label, n: counts.find((c) => c.status === value)?.n }))]} />
      <Table
        head={["Order", "Customer", "Placed", "Payment", "Order status", "Delivery", ">Total"]}
        empty="No orders in this view"
        rows={rows.map((o) => ({ key: o.id, cells: [
          <Link key="n" href={`/admin/orders/${o.number}`} className="row-link whitespace-nowrap">{o.number}</Link>, o.contactName,
          <span key="d" className="whitespace-nowrap text-soft">{dayTime(o.createdAt)}</span>,
          <span key="p">{PAY_STATUS[o.paymentStatus]}{o.plan === "emi" && <span className="text-mute">, EMI</span>}</span>,
          <Status key="s" value={o.status} label={ORDER_STATUS[o.status]} />, o.deliveredAt ? "Delivered" : <span key="x" className="text-mute">Not delivered</span>, rupees(o.total),
        ] }))}
      />
      <Pager page={page} size={SIZE} total={n} href={(p) => `/admin/orders?${new URLSearchParams({ ...(view && { view }), ...(q && { q }), page: String(p) })}`} />
    </>
  );
}
