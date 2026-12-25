import { asc, desc, eq, sql } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { Head } from "@/components/admin";
import { requireStaff } from "@/lib/auth";
import { listCategories } from "@/lib/catalog";
import { accountPrivate, accounts, db, images, orderItems, orders } from "@/lib/db";
import { ORDER_STATUS } from "@/lib/labels";
import { getSettings } from "@/lib/settings";
import { stockId } from "@/lib/stock";
import { StockForm } from "../stock-form";

export const metadata = { title: "Edit stock" };

export default async function EditStock({ params, searchParams }: PageProps<"/admin/inventory/[id]">) {
  await requireStaff("admin");
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const [row] = await db.select().from(accounts).innerJoin(accountPrivate, eq(accountPrivate.accountId, accounts.id)).where(eq(accounts.id, id.data));
  if (!row) notFound();
  const [categories, s, shots, history] = await Promise.all([
    listCategories(), getSettings(),
    db.select({ id: images.id, wide: sql<boolean>`${images.width} > ${images.height}` }).from(images).where(eq(images.accountId, id.data)).orderBy(asc(images.position)),
    db.select({ number: orders.number, status: orders.status }).from(orderItems).innerJoin(orders, eq(orders.id, orderItems.orderId)).where(eq(orderItems.accountId, id.data)).orderBy(desc(orders.createdAt)),
  ]);
  const { done } = await searchParams;
  const { credentialsEnc, ...p } = row.account_private;
  return (
    <>
      <Head title={stockId(p.stockNo)}>{row.accounts.status !== "unavailable" && <Link href={`/accounts/${row.accounts.slug}`} className="btn-side btn-sm">View in shop</Link>}</Head>
      {done && <p role="status" className="card rise mb-4 p-4 text-good">{done === "added" ? "Added to stock" : "Changes saved"}</p>}
      {history.length > 0 && <p className="mb-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-soft">Orders: {history.map((h) => <Link key={h.number} className="link" href={`/admin/orders/${h.number}`}>{h.number}, {ORDER_STATUS[h.status].toLowerCase()}</Link>)}</p>}
      <StockForm key={row.accounts.updatedAt.getTime()} categories={categories} emiReady={!!s.emiDelivery} now={{ a: row.accounts, p, hasLogin: !!credentialsEnc, images: shots }} />
    </>
  );
}
