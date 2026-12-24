import { audit } from "@/lib/audit";
import { requireStaff } from "@/lib/auth";
import { toCsv } from "@/lib/csv";
import { profit } from "@/lib/money";
import { inventoryReport, monthlyProfit } from "@/lib/reports";
import { stockId } from "@/lib/stock";

export async function GET(req: Request) {
  const me = await requireStaff("admin");
  const what = new URL(req.url).searchParams.get("what") === "inventory" ? "inventory" : "profit";
  const csv = what === "inventory"
    ? toCsv(["Stock ID", "Title", "Category", "Status", "Selling price", "Original price", "Gross profit", "Days listed", "Added"], (await inventoryReport()).map((r) => [stockId(r.stockNo), r.title, r.category, r.status, r.price, r.cost, profit(r.cost, r.price), r.days, r.createdAt.toISOString().slice(0, 10)]))
    : toCsv(["Month", "Orders", "Accounts sold", "Revenue", "Original price", "Gross profit"], (await monthlyProfit(120)).map((r) => [r.month, r.orders, r.sold, r.revenue, r.cost, r.revenue - r.cost]));
  await audit(me.id, "report.export", what);
  return new Response(`\uFEFF${csv}`, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${what}.csv"`, "Cache-Control": "no-store" } });
}
