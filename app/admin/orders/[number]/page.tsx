import { asc, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Head, Table } from "@/components/admin";
import { ActionForm, Submit } from "@/components/form";
import { Status } from "@/components/status";
import { requireStaff } from "@/lib/auth";
import { accountPrivate, accounts, db, orderItems, orders, payments } from "@/lib/db";
import { day, dayTime, ORDER_STATUS, PAY_STATUS } from "@/lib/labels";
import { rupees } from "@/lib/money";
import { mayDeliver, releaseExpired } from "@/lib/orders";
import { SITE } from "@/lib/site";
import { stockId } from "@/lib/stock";
import { orderAction } from "../../actions";
import { StoredLogin } from "../../inventory/stored-login";

export const metadata = { title: "Order" };

const Act = ({ number, what, label, ask, tone = "btn-side" }: { number: string; what: string; label: string; ask?: string; tone?: string }) => (
  <ActionForm action={orderAction} confirm={ask} className="grid gap-2"><input type="hidden" name="number" value={number} /><input type="hidden" name="what" value={what} /><Submit className={`${tone} w-full`}>{label}</Submit></ActionForm>
);

export default async function AdminOrder({ params }: PageProps<"/admin/orders/[number]">) {
  const me = await requireStaff("orders");
  await releaseExpired();
  const admin = me.role === "admin";
  const [o] = await db.select().from(orders).where(eq(orders.number, (await params).number));
  if (!o) notFound();
  const [items, pays] = await Promise.all([
    db.select({ id: accounts.id, title: orderItems.title, price: orderItems.price, mode: accounts.deliveryMode, stockNo: accountPrivate.stockNo, cost: accountPrivate.cost, creds: accountPrivate.credentialsEnc })
      .from(orderItems).innerJoin(accounts, eq(accounts.id, orderItems.accountId)).innerJoin(accountPrivate, eq(accountPrivate.accountId, accounts.id)).where(eq(orderItems.orderId, o.id)),
    db.select().from(payments).where(eq(payments.orderId, o.id)).orderBy(asc(payments.seq)),
  ]);
  const missing = items.some((i) => !i.creds);
  const open = ["awaiting_confirmation", "awaiting_delivery"].includes(o.status);
  const chat = encodeURIComponent(`Hi ${o.contactName}, about order ${o.number}: ${SITE.url}/orders/${o.number}`);
  return (
    <>
      <Head title={`Order ${o.number}`}><Status value={o.status} label={ORDER_STATUS[o.status]} /></Head>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="grid min-w-0 content-start gap-8">
          <section><h2 className="mb-3 text-lg">Accounts</h2>
            <Table head={admin ? ["Stock ID", "Account", "Delivery", "Login", ">Cost", ">Price"] : ["Stock ID", "Account", "Delivery", "Login", ">Price"]} rows={items.map((i) => ({ key: i.id, cells: [
              <span key="s" className="whitespace-nowrap text-soft">{stockId(i.stockNo)}</span>, admin ? <Link key="t" href={`/admin/inventory/${i.id}`} className="link">{i.title}</Link> : i.title,
              i.mode === "automatic" ? "Automatic" : "Manual", i.creds ? "Stored" : <span key="m" className="text-warn">Missing</span>, ...(admin ? [rupees(i.cost)] : []), rupees(i.price),
            ] }))} />
          </section>
          <section><h2 className="mb-3 text-lg">Payments</h2>
            <Table head={["Part", "Status", "Transaction ID", "Date", ">Amount"]} rows={pays.map((p) => ({ key: p.id, cells: [
              o.plan === "emi" ? `${p.seq} of ${pays.length}` : "Full", <Status key="s" value={p.status} label={PAY_STATUS[p.status]} />,
              <span key="i" className="text-soft">{p.gatewayPaymentId ?? "None yet"}</span>, <span key="d" className="whitespace-nowrap">{p.paidAt ? dayTime(p.paidAt) : `Due ${day(p.dueAt)}`}</span>, rupees(p.amount),
            ] }))} />
          </section>
          {admin && items.some((i) => i.creds) && <section><h2 className="mb-3 text-lg">Stored logins</h2><div className="grid gap-3">{items.filter((i) => i.creds).map((i) => <div key={i.id}><p className="mb-2 text-sm text-soft">{i.title}</p><StoredLogin id={i.id} /></div>)}</div></section>}
        </div>
        <aside className="grid content-start gap-4">
          <section className="card grid gap-3 p-5"><h2 className="text-lg">Next step</h2>
            {o.refundReason && <p className="border-l-2 border-edge pl-3 text-sm whitespace-pre-line text-soft">{o.refundReason}</p>}
            {o.status === "pending_payment" && <><p className="text-sm text-soft">Waiting for the buyer to pay. Held until {dayTime(o.expiresAt)}.</p><Act number={o.number} what="cancel" label="Cancel order" ask="Cancel this order and put the stock back on sale?" /></>}
            {o.status === "awaiting_confirmation" && <Act number={o.number} what="confirm" label="Confirm order" tone="btn-main" />}
            {open && (missing ? <p className="text-sm text-warn">Add the missing login to the stock entry before delivering.</p>
              : !mayDeliver(o) ? <p className="text-sm text-soft">Delivery opens after the last installment is paid.</p>
              : <><Act number={o.number} what="deliver" label="Confirm delivery" tone={o.status === "awaiting_delivery" ? "btn-main" : "btn-side"} ask="Release the login to the buyer now?" /><p className="text-[13px] leading-5 text-mute">The buyer sees the login on their signed-in order page and gets a message with the link.</p></>)}
            {o.status === "refund_requested" && admin && <Act number={o.number} what="decline" label="Decline refund" ask="Decline this refund request?" />}
            {o.status === "refund_requested" && !admin && <p className="text-sm text-soft">An admin has to decide on this refund.</p>}
            {admin && (open || ["completed", "refund_requested"].includes(o.status)) && <Act number={o.number} what="refund" label="Refund in full" tone="btn-bad" ask={`Send ${rupees(pays.filter((p) => p.status === "paid").reduce((s, p) => s + p.amount, 0))} back to the buyer? This cannot be undone.`} />}
            {["completed", "cancelled", "refunded"].includes(o.status) && <p className="text-sm text-mute">Nothing left to do</p>}
          </section>
          <section className="card p-5 text-sm"><h2 className="text-lg">Customer</h2>
            <p className="mt-3">{o.contactName}</p><p className="break-all text-soft">{o.contactEmail}</p><p className="text-soft">+{o.contactPhone}</p>
            <a href={`https://wa.me/${o.contactPhone}?text=${chat}`} target="_blank" rel="noreferrer" className="btn-side btn-sm mt-3">Message on WhatsApp</a>
          </section>
          <section className="card p-5 text-sm"><h2 className="text-lg">Summary</h2>
            <dl className="mt-3 grid gap-2">
              {([["Placed", dayTime(o.createdAt)], ["Payment", `${PAY_STATUS[o.paymentStatus]}${o.plan === "emi" ? ", EMI" : ""}`], ["Confirmed", o.confirmedAt ? dayTime(o.confirmedAt) : "Not yet"], ["Delivered", o.deliveredAt ? dayTime(o.deliveredAt) : "Not yet"],
                ["Accounts", rupees(o.subtotal)], ...(o.discount ? [[`Coupon ${o.couponCode}`, `−${rupees(o.discount)}`]] : []), ...(o.emiFee ? [["EMI fee", rupees(o.emiFee)]] : []), ["Total", rupees(o.total)],
                ...(admin ? [["Gross profit", rupees(o.total - items.reduce((s, i) => s + i.cost, 0))]] : [])] as [string, string][]).map(([k, v]) => <div key={k} className="flex justify-between gap-4"><dt className="text-mute">{k}</dt><dd className="text-right">{v}</dd></div>)}
            </dl>
          </section>
        </aside>
      </div>
    </>
  );
}
