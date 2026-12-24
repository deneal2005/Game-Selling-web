import { z } from "zod";
import { Head, Table, Tabs } from "@/components/admin";
import { RevenueChart } from "@/components/revenue-chart";
import { requireStaff } from "@/lib/auth";
import { rupees } from "@/lib/money";
import { categorySales, dailyRevenue } from "@/lib/reports";

export const metadata = { title: "Sales analytics" };

export default async function Analytics({ searchParams }: PageProps<"/admin/analytics">) {
  await requireStaff("admin");
  const days = z.enum(["7", "30", "90"]).catch("30").parse((await searchParams).days);
  const [daily, cats] = await Promise.all([dailyRevenue(Number(days)), categorySales()]);
  const total = daily.reduce((s, d) => s + d.amount, 0);
  const top = Math.max(1, ...cats.map((c) => c.revenue));
  return (
    <>
      <Head title="Sales analytics" />
      <Tabs base="/admin/analytics" param="days" value={days === "30" ? "" : days} options={[{ value: "7", label: "7 days" }, { value: "", label: "30 days" }, { value: "90", label: "90 days" }]} />
      <div className="grid gap-3 xl:grid-cols-[2fr_1fr]">
        <section className="card min-w-0 p-4 sm:p-6"><p className="mb-4 text-[28px] leading-none font-medium">{rupees(total)}</p><RevenueChart key={days} data={daily} /></section>
        <section className="card p-4 sm:p-6"><h2 className="text-lg">Sold by category</h2><p className="mt-1 text-sm text-mute">All time, at list price</p>
          <ul className="mt-5 grid gap-4 text-sm">{cats.map((c, i) => (
            <li key={c.name}><div className="flex justify-between gap-3"><span>{c.name}</span><span>{rupees(c.revenue)}</span></div><div className="mt-1.5 h-1.5 rounded-sm bg-raised"><div className={`h-full rounded-sm ${i === 0 && c.revenue ? "bg-gold" : "bg-other"}`} style={{ width: `${(c.revenue / top) * 100}%` }} /></div></li>
          ))}</ul>
          {!cats.length && <p className="mt-4 text-sm text-mute">No stock yet</p>}
        </section>
      </div>
      <h2 className="mt-10 mb-3 text-lg">Stock by category</h2>
      <Table head={["Category", ">For sale", ">Sold", ">Share sold"]} rows={cats.map((c) => ({ key: c.name, cells: [c.name, c.available, c.sold, c.sold + c.available ? `${Math.round((c.sold / (c.sold + c.available)) * 100)}%` : "0%"] }))} />
    </>
  );
}
