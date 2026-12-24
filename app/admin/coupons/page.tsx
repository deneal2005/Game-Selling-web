import { desc } from "drizzle-orm";
import { Head, Table } from "@/components/admin";
import { ActionForm, Field, Select, Submit } from "@/components/form";
import { requireStaff } from "@/lib/auth";
import { coupons, db } from "@/lib/db";
import { day } from "@/lib/labels";
import { rupees } from "@/lib/money";
import { saveCoupon, toggleCoupon } from "../actions";

export const metadata = { title: "Coupons" };

export default async function Coupons() {
  await requireStaff("admin");
  const rows = await db.select().from(coupons).orderBy(desc(coupons.createdAt));
  return (
    <>
      <Head title="Coupons" />
      <ActionForm action={saveCoupon} className="card mb-6 grid gap-4 p-4 sm:grid-cols-3 sm:p-6">
        <Field label="Code" name="code" required placeholder="DIWALI10" autoComplete="off" className="uppercase" />
        <Select label="Type" name="kind" options={[{ value: "percent", label: "Percent off" }, { value: "amount", label: "Rupees off" }]} />
        <Field label="Discount" name="value" type="number" inputMode="numeric" min={1} required />
        <Field label="Smallest order in ₹" name="minOrder" type="number" inputMode="numeric" min={1} />
        <Field label="Total uses" name="maxUses" type="number" inputMode="numeric" min={1} hint="Blank for no limit" />
        <Field label="Last day" name="expires" type="date" hint="Blank to never expire" />
        <Submit className="btn-main justify-self-start">Add coupon</Submit>
      </ActionForm>
      <Table head={["Code", "Discount", ">Smallest order", ">Used", "Last day", "State", ""]} empty="No coupons yet" rows={rows.map((c) => ({ key: c.code, cells: [
        c.code, c.percent != null ? `${c.percent}%` : rupees(c.amount!), c.minOrder ? rupees(c.minOrder) : "Any", `${c.used}${c.maxUses ? ` of ${c.maxUses}` : ""}`, c.expiresAt ? day(c.expiresAt) : "Never", c.active ? "On" : <span key="o" className="text-mute">Off</span>,
        <ActionForm key="t" action={toggleCoupon}><input type="hidden" name="code" value={c.code} /><input type="hidden" name="active" value={c.active ? "0" : "1"} /><Submit className="btn-quiet btn-sm">{c.active ? "Turn off" : "Turn on"}</Submit></ActionForm>,
      ] }))} />
    </>
  );
}
