import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import Link from "next/link";
import { Empty } from "@/components/account-card";
import { ActionForm, Field, Submit } from "@/components/form";
import { Status } from "@/components/status";
import { requireUser } from "@/lib/auth";
import { db, notifications, orderItems, orders, payments } from "@/lib/db";
import { day, dayTime, ORDER_STATUS } from "@/lib/labels";
import { rupees } from "@/lib/money";
import { releaseExpired } from "@/lib/orders";
import { logout, updateProfile } from "../actions";

export const metadata = { title: "My orders", robots: { index: false } };

export default async function Dashboard() {
  const user = await requireUser("/dashboard");
  await releaseExpired();
  const list = await db.select().from(orders).where(eq(orders.userId, user.id)).orderBy(desc(orders.createdAt));
  const ids = list.map((o) => o.id);
  const [items, paid, news] = await Promise.all([
    ids.length ? db.select().from(orderItems).where(inArray(orderItems.orderId, ids)) : [],
    ids.length ? db.select().from(payments).where(and(inArray(payments.orderId, ids), inArray(payments.status, ["paid", "refunded"]))).orderBy(desc(payments.paidAt)) : [],
    db.select().from(notifications).where(eq(notifications.userId, user.id)).orderBy(desc(notifications.createdAt)).limit(8),
  ]);
  if (news.some((n) => !n.readAt)) await db.update(notifications).set({ readAt: new Date() }).where(and(eq(notifications.userId, user.id), isNull(notifications.readAt)));
  return (
    <div className="wrap pt-8 lg:pt-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="display text-4xl lg:text-5xl">My orders</h1>
        <div className="flex gap-2">
          {user.role !== "customer" && <Link href="/admin" className="btn-side btn-sm">Admin</Link>}
          <form action={logout}><button className="btn-quiet btn-sm">Sign out</button></form>
        </div>
      </div>
      <div className="mt-6 grid gap-12 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          {!list.length ? <Empty title="No orders yet"><p>Accounts you buy show up here with their login details.</p><Link href="/accounts" className="btn-main mt-4">Browse accounts</Link></Empty> : (
            <ul className="card divide-y divide-line">
              {list.map((o) => (
                <li key={o.id} className="relative flex flex-wrap items-center gap-x-6 gap-y-2 p-4 transition-colors hover:bg-raised/50">
                  <div className="min-w-0 flex-1 basis-56">
                    <Link href={`/orders/${o.number}`} className="line-clamp-1 after:absolute after:inset-0">{items.filter((i) => i.orderId === o.id).map((i) => i.title).join(", ")}</Link>
                    <p className="text-sm text-mute">{o.number}, {day(o.createdAt)}</p>
                  </div>
                  <span className="text-sm text-soft"><Status value={o.status} label={ORDER_STATUS[o.status]} /></span>
                  <span className="ml-auto text-lg font-semibold">{rupees(o.total)}</span>
                </li>
              ))}
            </ul>
          )}
          {paid.length > 0 && (
            <section className="mt-12"><h2 className="text-xl">Payment history</h2>
              <ul className="mt-3 divide-y divide-line border-y border-line text-sm">
                {paid.map((p) => <li key={p.id} className="flex justify-between gap-4 py-3"><span className="min-w-0 break-all text-soft">{dayTime(p.paidAt!)}<span className="block text-mute">{p.gatewayPaymentId}</span></span><span>{p.status === "refunded" && <span className="mr-2 text-mute">Refunded</span>}{rupees(p.amount)}</span></li>)}
              </ul>
            </section>
          )}
        </div>
        <aside className="grid content-start gap-12">
          <section><h2 className="text-xl">Updates</h2>
            <ul className="mt-3 divide-y divide-line border-y border-line text-sm">
              {news.map((n) => <li key={n.id} className="py-3">{n.href ? <Link href={n.href} className="hover:underline hover:underline-offset-4">{n.title}</Link> : n.title}<p className="text-mute">{n.body}</p></li>)}
              {!news.length && <li className="py-3 text-mute">Nothing yet</li>}
            </ul>
          </section>
          <section><h2 className="text-xl">Profile</h2>
            <ActionForm action={updateProfile} className="mt-4 grid gap-4">
              <Field label="Full name" name="name" autoComplete="name" defaultValue={user.name} required />
              <Field label="WhatsApp number" name="phone" type="tel" autoComplete="tel" defaultValue={user.phone} required />
              <Field label="Email" defaultValue={user.email} disabled hint="Contact support to change this" />
              <Submit className="btn-side justify-self-start">Save</Submit>
            </ActionForm>
          </section>
          <Link href="/wishlist" className="link justify-self-start">Saved accounts</Link>
        </aside>
      </div>
    </div>
  );
}
