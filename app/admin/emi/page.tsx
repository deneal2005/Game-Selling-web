import Link from "next/link";
import { Head, Stat, Table } from "@/components/admin";
import { Status } from "@/components/status";
import { requireStaff } from "@/lib/auth";
import { day } from "@/lib/labels";
import { rupees } from "@/lib/money";
import { openInstallments } from "@/lib/reports";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "EMI" };

export default async function Emi() {
  await requireStaff("admin");
  const [rows, s] = await Promise.all([openInstallments(), getSettings()]);
  const now = new Date();
  const late = rows.filter((r) => r.dueAt < now);
  const sum = (x: typeof rows) => rupees(x.reduce((t, r) => t + r.amount, 0));
  return (
    <>
      <Head title="EMI"><Link href="/admin/settings" className="btn-side btn-sm">EMI policy</Link></Head>
      {!s.emiDelivery && <p className="card mb-4 p-4 text-warn">EMI is off. Choose when buyers get the login in Settings to switch it on.</p>}
      <div className="mb-6 grid max-w-2xl grid-cols-2 gap-3"><Stat label="Still to collect" value={sum(rows)} note={`${rows.length} installments`} /><Stat label="Overdue" value={sum(late)} note={`${late.length} installments`} /></div>
      <Table head={["Order", "Customer", "Part", "Due", "Last reminder", "Login", ">Amount"]} empty="No installments are open" rows={rows.map((r) => ({ key: r.id, cells: [
        <Link key="o" className="row-link whitespace-nowrap" href={`/admin/orders/${r.number}`}>{r.number}</Link>,
        <a key="c" className="link above whitespace-nowrap" href={`https://wa.me/${r.phone}`} target="_blank" rel="noreferrer">{r.name}</a>, r.seq,
        <Status key="d" value={r.dueAt < now ? "overdue" : "pending"} label={`${day(r.dueAt)}${r.dueAt < now ? ", overdue" : ""}`} />, <span key="r" className="text-soft">{r.remindedAt ? day(r.remindedAt) : "None yet"}</span>, r.delivered ? "Delivered" : "Held back", rupees(r.amount),
      ] }))} />
      <p className="mt-3 text-sm text-mute">Reminders go out by themselves 3 days before the due date, then every 3 days while overdue.</p>
    </>
  );
}
