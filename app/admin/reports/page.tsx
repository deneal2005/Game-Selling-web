import { Head, Stat, Table } from "@/components/admin";
import { requireStaff } from "@/lib/auth";
import { marginPercent, profit, rupees } from "@/lib/money";
import { inventoryReport, monthlyProfit } from "@/lib/reports";
import { stockId } from "@/lib/stock";

export const metadata = { title: "Revenue and profit" };

export default async function Reports() {
  await requireStaff("admin");
  const [months, stock] = await Promise.all([monthlyProfit(12), inventoryReport()]);
  const sum = (k: "revenue" | "cost" | "sold") => months.reduce((s, m) => s + m[k], 0);
  const live = stock.filter((s) => s.status === "available");
  const oldest = [...live].sort((a, b) => b.days - a.days).slice(0, 10);
  return (
    <>
      <Head title="Revenue and profit"><a href="/admin/reports/export?what=profit" className="btn-side btn-sm">Profit CSV</a><a href="/admin/reports/export?what=inventory" className="btn-side btn-sm">Inventory CSV</a></Head>
      <div className="mb-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat label="Revenue, 12 months" value={rupees(sum("revenue"))} note={`${sum("sold")} accounts sold`} />
        <Stat label="Gross profit, 12 months" value={rupees(sum("revenue") - sum("cost"))} note={`${marginPercent(sum("cost"), sum("revenue"))}% of revenue`} />
        <Stat label="Money tied up in stock" value={rupees(live.reduce((s, a) => s + a.cost, 0))} note={`${live.length} accounts for sale`} />
        <Stat label="Profit if all of it sells" value={rupees(live.reduce((s, a) => s + profit(a.cost, a.price), 0))} note="At current prices" />
      </div>
      <h2 className="mb-3 text-lg">By month</h2>
      <Table head={["Month", ">Orders", ">Accounts", ">Revenue", ">Cost", ">Gross profit", ">Margin"]} empty="No order has been paid in full yet" rows={months.map((m) => ({ key: m.month, cells: [new Date(`${m.month}-01T00:00:00Z`).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" }), m.orders, m.sold, rupees(m.revenue), rupees(m.cost), rupees(m.revenue - m.cost), `${marginPercent(m.cost, m.revenue)}%`] }))} />
      <p className="mt-3 text-sm text-mute">Counts orders in the month they were paid in full. Refunded orders are left out. Gateway fees, tax and other costs are not taken off.</p>
      <h2 className="mt-10 mb-3 text-lg">Longest on sale</h2>
      <Table head={["Stock ID", "Account", ">Days listed", ">Cost", ">Price"]} rows={oldest.map((s) => ({ key: String(s.stockNo), cells: [<span key="s" className="whitespace-nowrap text-soft">{stockId(s.stockNo)}</span>, s.title, s.days, rupees(s.cost), rupees(s.price)] }))} />
    </>
  );
}
