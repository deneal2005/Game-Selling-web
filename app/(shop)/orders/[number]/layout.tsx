import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db, orders } from "@/lib/db";

/** Decided above the skeleton, so someone else's order answers with a real 404. */
export default async function OrderLayout({ params, children }: LayoutProps<"/orders/[number]">) {
  const { number } = await params;
  const user = await requireUser(`/orders/${number}`);
  const [mine] = await db.select({ id: orders.id }).from(orders).where(and(eq(orders.number, number), eq(orders.userId, user.id)));
  if (!mine) notFound();
  return children;
}
