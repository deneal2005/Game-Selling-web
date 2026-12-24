import { count, desc, eq, inArray } from "drizzle-orm";
import Link from "next/link";
import { z } from "zod";
import { Head, Pager, pageOf, Table, Tabs } from "@/components/admin";
import { Status } from "@/components/status";
import { requireStaff } from "@/lib/auth";
import { db, orders, payments } from "@/lib/db";
import { day, dayTime, PAY_STATUS } from "@/lib/labels";
import { rupees } from "@/lib/money";

export const metadata = { title: "Payments" };
const SIZE = 50;

export default async function Payments({ searchParams }: PageProps<"/admin/payments">) {
  await requireStaff("admin");
  const raw = await searchParams;
  const status = z.enum(["paid", "pending", "refunded"]).optional().catch(undefined).parse(raw.status);
  const page = pageOf(raw.page);
  const where = status === "refunded" ? inArray(payments.status, ["refunding", "refunded"]) : status ? eq(payments.status, status) : undefined;
  const [rows, [{ n }]] = await Promise.all([
    db.select({ p: payments, number: orders.number, name: orders.contactName }).from(payments).innerJoin(orders, eq(orders.id, payments.orderId)).where(where).orderBy(desc(payments.paidAt), desc(orders.createdAt), payments.seq).limit(SIZE).offset((page - 1) * SIZE),
    db.select({ n: count() }).from(payments).where(where),
  ]);
  return (
    <>
      <Head title="Payments" />
      <Tabs base="/admin/payments" param="status" value={status ?? ""} options={[{ value: "", label: "All" }, { value: "paid", label: "Paid" }, { value: "pending", label: "Not paid" }, { value: "refunded", label: "Refunds" }]} />
      <Table head={["Order", "Customer", "Status", "Transaction ID", "Date", ">Amount"]} empty="No payments in this view" rows={rows.map(({ p, number, name }) => ({ key: p.id, cells: [
        <Link key="o" className="row-link whitespace-nowrap" href={`/admin/orders/${number}`}>{number}</Link>, name, <Status key="s" value={p.status} label={PAY_STATUS[p.status]} />,
        <span key="t" className="text-soft">{p.gatewayPaymentId ?? "None yet"}</span>, <span key="d" className="whitespace-nowrap text-soft">{p.paidAt ? dayTime(p.paidAt) : `Due ${day(p.dueAt)}`}</span>, rupees(p.amount),
      ] }))} />
      <Pager page={page} size={SIZE} total={n} href={(p) => `/admin/payments?${new URLSearchParams({ ...(status && { status }), page: String(p) })}`} />
    </>
  );
}
