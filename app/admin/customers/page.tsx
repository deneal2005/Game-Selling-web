import { count, desc, eq, ilike, or, sql } from "drizzle-orm";
import { z } from "zod";
import { Head, Pager, pageOf, Table } from "@/components/admin";
import { AutoSelect } from "@/components/auto-select";
import { requireStaff } from "@/lib/auth";
import { db, orders, users } from "@/lib/db";
import { day } from "@/lib/labels";
import { rupees } from "@/lib/money";
import { updateCustomer } from "../actions";

export const metadata = { title: "Customers" };
const SIZE = 50;

export default async function Customers({ searchParams }: PageProps<"/admin/customers">) {
  const me = await requireStaff("customers");
  const raw = await searchParams;
  const q = z.string().trim().max(100).catch("").parse(raw.q);
  const page = pageOf(raw.page);
  const like = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
  const where = q ? or(ilike(users.name, like), ilike(users.email, like), ilike(users.phone, like)) : undefined;
  const [rows, [{ n }]] = await Promise.all([
    db.select({ id: users.id, name: users.name, email: users.email, phone: users.phone, role: users.role, blockedAt: users.blockedAt, createdAt: users.createdAt,
      orders: sql<number>`count(${orders.id}) filter (where ${orders.status} not in ('cancelled'))::int`, spent: sql<number>`coalesce(sum(${orders.total}) filter (where ${orders.paymentStatus} = 'paid'), 0)::int` })
      .from(users).leftJoin(orders, eq(orders.userId, users.id)).where(where).groupBy(users.id).orderBy(desc(users.createdAt)).limit(SIZE).offset((page - 1) * SIZE),
    db.select({ n: count() }).from(users).where(where),
  ]);
  const admin = me.role === "admin";
  return (
    <>
      <Head title="Customers"><form className="flex gap-2"><input type="search" name="q" defaultValue={q} aria-label="Name, email or phone" placeholder="Name, email or phone" className="field h-10 w-56" /><button className="btn-side h-10">Search</button></form></Head>
      <Table head={["Name", "Email", "Phone", "Joined", ">Orders", ">Paid", ...(admin ? ["Access"] : [])]} empty="No customers match" rows={rows.map((u) => ({ key: u.id, cells: [
        <span key="n" className="whitespace-nowrap">{u.name}</span>, <span key="e" className="text-soft">{u.email}</span>, <span key="p" className="whitespace-nowrap text-soft">{u.phone && `+${u.phone}`}</span>, <span key="j" className="whitespace-nowrap text-soft">{day(u.createdAt)}</span>, u.orders, rupees(u.spent),
        ...(admin ? [u.id === me.id ? "You, admin" : (
          <AutoSelect key={`${u.role}${u.blockedAt}`} action={updateCustomer} name="what" value={u.blockedAt ? "block" : u.role} hidden={{ id: u.id }} label={`Access for ${u.name}`} done="Access changed" confirm={`Change access for ${u.email}? They will be signed out.`} className="w-40"
            options={[{ value: "customer", label: "Customer" }, { value: "support", label: "Support staff" }, { value: "admin", label: "Admin" }, { value: "block", label: "Blocked" }].filter((x) => !u.blockedAt || x.value !== "admin")} />)] : []),
      ] }))} />
      {admin && <p className="mt-3 text-sm text-mute">Support staff can work on orders, customers and reviews. They cannot see costs, profit, owners or stored logins.</p>}
      <Pager page={page} size={SIZE} total={n} href={(p) => `/admin/customers?${new URLSearchParams({ ...(q && { q }), page: String(p) })}`} />
    </>
  );
}
