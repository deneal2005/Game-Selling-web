import { desc, eq, ne } from "drizzle-orm";
import { Head } from "@/components/admin";
import { requireStaff } from "@/lib/auth";
import { accountPrivate, accounts, db } from "@/lib/db";
import { stockId } from "@/lib/stock";
import { ProfitFields } from "../inventory/profit-fields";
import { PriceRow } from "./price-row";

export const metadata = { title: "Pricing and profit" };

export default async function Pricing() {
  await requireStaff("admin");
  // shortcut: every unsold account on one page, add paging past a few hundred
  const rows = await db.select({ id: accounts.id, title: accounts.title, price: accounts.price, cost: accountPrivate.cost, stockNo: accountPrivate.stockNo }).from(accounts).innerJoin(accountPrivate, eq(accountPrivate.accountId, accounts.id)).where(ne(accounts.status, "sold")).orderBy(desc(accountPrivate.stockNo));
  return (
    <>
      <Head title="Pricing and profit" />
      <section className="card max-w-4xl p-4 sm:p-6"><h2 className="mb-5 text-lg">Calculator</h2><ProfitFields /></section>
      <h2 className="mt-10 mb-3 text-lg">Unsold stock</h2>
      {rows.length ? <ul className="card divide-y divide-line">{rows.map((r) => <PriceRow key={`${r.id}-${r.price}`} {...r} stock={stockId(r.stockNo)} />)}</ul> : <p className="card p-6 text-soft">Everything is sold</p>}
    </>
  );
}
