import { desc, inArray } from "drizzle-orm";
import Link from "next/link";
import { Head, Stat } from "@/components/admin";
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
    db.select().from(orders).orderBy(desc(orders.createdAt)).limit(6),
  ]);
  const [revenue, dues] = admin ? await Promise.all([dailyRevenue(30), openInstallments()]) : [[], []];
  const late = dues.filter((d) => d.dueAt < new Date());
  const month = new Date().toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
  const diff = o.revenue.last ? Math.round(((o.revenue.this - o.revenue.last) / o.revenue.last) * 100) : null;
  return (
    <>
      <Head title={month}>{admin && <Link href="/admin/inventory/new" className="btn-main btn-sm">Add stock</Link>}</Head>
      {admin && (
        <>
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Stat label="Received" value={rupees(o.revenue.this)} note={diff === null ? "No payments last month" : `${diff >= 0 ? "+" : "−"}${Math.abs(diff)}% vs all of last month`} />
            <Stat label="Gross profit" value={rupees(o.profit)} note={`${o.sold} ${o.sold === 1 ? "account" : "accounts"} paid in full`} />
            <Stat label="For sale" value={o.stock.n} note={`${rupees(o.stock.value)} at list price`} />
            <Stat label="EMI overdue" value={rupees(late.reduce((s, d) => s + d.amount, 0))} note={<Link href="/admin/emi" className="hover:text-ink">{late.length} of {dues.length} open installments</Link>} />
          </div>
          <section className="card mt-3 p-4 sm:p-6"><RevenueChart data={revenue} /></section>
        </>
      )}
      <div className="mt-8 grid gap-8 xl:grid-cols-[3fr_2fr]">
        {([["Needs you", waiting, "No order is waiting for you"], ["Latest orders", latest, "No orders yet"]] as const).map(([title, list, empty]) => (
          <section key={title} className="min-w-0">
            <h2 className="mb-3 text-lg">{title}</h2>
            <ul className="card divide-y divide-line">
              {list.map((x) => (
                <li key={x.id} className="relative flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-sm transition-colors hover:bg-raised/50">
                  <Link href={`/admin/orders/${x.number}`} className="after:absolute after:inset-0">{x.contactName}<span className="block text-mute">{x.number}, {dayTime(x.createdAt)}</span></Link>
                  <span className="ml-auto text-soft"><Status value={x.status} label={ORDER_STATUS[x.status]} /></span>
                  <span className="w-20 text-right">{rupees(x.total)}</span>
                </li>
              ))}
              {!list.length && <li className="p-4 text-sm text-mute">{empty}</li>}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
