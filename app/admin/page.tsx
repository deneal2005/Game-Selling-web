import { desc, inArray } from "drizzle-orm";
import Link from "next/link";
import { Head, Stat, Table } from "@/components/admin";
import { RevenueChart } from "@/components/revenue-chart";
import { Status } from "@/components/status";
import { requireStaff } from "@/lib/auth";
import { db, orders } from "@/lib/db";
import { dayTime, ORDER_STATUS } from "@/lib/labels";
import { rupees } from "@/lib/money";
import { releaseExpired } from "@/lib/orders";
import { dailyRevenue, openInstallments, overview } from "@/lib/reports";

export default async function Overview() {
  const me = await requireStaff("orders");
  await releaseExpired();
  const admin = me.role === "admin";
  const [o, waiting, latest] = await Promise.all([
    overview(),
    db.select().from(orders).where(inArray(orders.status, ["awaiting_confirmation", "awaiting_delivery", "refund_requested"])).orderBy(orders.createdAt).limit(8),
    db.select().from(orders).orderBy(desc(orders.createdAt)).limit(8),
  ]);
  const [revenue, dues] = admin ? await Promise.all([dailyRevenue(30), openInstallments()]) : [[], []];
  const late = dues.filter((d) => d.dueAt < new Date());
  const month = new Date().toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
  const diff = o.revenue.last ? Math.round(((o.revenue.this - o.revenue.last) / o.revenue.last) * 100) : null;
  return (
    <>
      <Head title={month}>{admin && <><Link href="/admin/inventory/import" className="btn-side btn-sm">Bulk upload</Link><Link href="/admin/inventory/new" className="btn-main btn-sm">Add stock</Link></>}</Head>
      {admin && (
        <>
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Stat label="Received" value={rupees(o.revenue.this)} note={diff === null ? "No payments last month" : `${diff >= 0 ? "+" : "−"}${Math.abs(diff)}% vs all of last month`} />
            <Stat label="Gross profit" value={rupees(o.profit)} note={`${o.sold} ${o.sold === 1 ? "account" : "accounts"} paid in full`} />
            <Stat label="For sale" value={o.stock.n} note={`${rupees(o.stock.value)} at list price`} />
            <Stat label="EMI overdue" value={rupees(late.reduce((s, d) => s + d.amount, 0))} note={<Link href="/admin/emi" className="hover:text-ink">{late.length} of {dues.length} open installments</Link>} />
          </div>
        </>
      )}
      <div className={admin ? "mt-3 grid gap-3 xl:grid-cols-[minmax(0,1fr)_380px]" : ""}>
        {admin && <section className="card min-w-0 p-4 sm:p-6"><RevenueChart data={revenue} /></section>}
        <section className="card flex min-w-0 flex-col">
          <h2 className="px-4 pt-4 pb-2 text-lg sm:px-5">Needs you {waiting.length > 0 && <span className="text-mute">{waiting.length}</span>}</h2>
          <ul className="divide-y divide-line">{waiting.map((x) => (
            <li key={x.id} className="relative px-4 py-3 text-sm transition-colors hover:bg-raised/50 sm:px-5">
              <Link href={`/admin/orders/${x.number}`} className="flex justify-between gap-4 after:absolute after:inset-0"><span className="truncate">{x.contactName}</span><span>{rupees(x.total)}</span></Link>
              <p className="mt-0.5 text-soft"><Status value={x.status} label={ORDER_STATUS[x.status]} /></p>
            </li>))}
          </ul>
          {!waiting.length && <p className="px-4 pb-5 text-sm text-mute sm:px-5">Every paid order is confirmed and delivered</p>}
        </section>
      </div>
      <h2 className="mt-8 mb-3 text-lg">Latest orders</h2>
      <Table head={["Order", "Customer", "Placed", "Status", ">Total"]} empty="No orders yet" rows={latest.map((x) => ({ key: x.id, cells: [
        <Link key="n" href={`/admin/orders/${x.number}`} className="row-link whitespace-nowrap">{x.number}</Link>, x.contactName, <span key="d" className="whitespace-nowrap text-soft">{dayTime(x.createdAt)}</span>, <Status key="s" value={x.status} label={ORDER_STATUS[x.status]} />, rupees(x.total),
      ] }))} />
    </>
  );
}
