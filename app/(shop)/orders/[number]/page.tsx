import { and, asc, eq } from "drizzle-orm";
import { Check } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm, Area, Select, Submit } from "@/components/form";
import { Status } from "@/components/status";
import { requireUser } from "@/lib/auth";
import { accounts, db, orderItems, orders, payments, reviews } from "@/lib/db";
import { day, dayTime, ORDER_STATUS, PAY_STATUS } from "@/lib/labels";
import { rupees } from "@/lib/money";
import { mayDeliver, releaseExpired } from "@/lib/orders";
import { askRefund, cancelMyOrder, leaveReview } from "../../actions";
import { Reveal } from "./reveal";

export const metadata = { title: "Order", robots: { index: false } };

export default async function OrderPage({ params, searchParams }: PageProps<"/orders/[number]">) {
  const { number } = await params;
  const user = await requireUser(`/orders/${number}`);
  await releaseExpired();
  const [o] = await db.select().from(orders).where(and(eq(orders.number, number), eq(orders.userId, user.id)));
  if (!o) notFound();
  const [items, pays, [review]] = await Promise.all([
    db.select({ title: orderItems.title, price: orderItems.price, slug: accounts.slug }).from(orderItems).innerJoin(accounts, eq(accounts.id, orderItems.accountId)).where(eq(orderItems.orderId, o.id)),
    db.select().from(payments).where(eq(payments.orderId, o.id)).orderBy(asc(payments.seq)),
    db.select().from(reviews).where(eq(reviews.orderId, o.id)),
  ]);
  const next = pays.find((p) => p.status === "pending");
  const live = !["cancelled", "refund_requested", "refunded"].includes(o.status);
  const steps: [string, Date | null | undefined, boolean][] = [
    ["Order placed", o.createdAt, true],
    [o.plan === "emi" ? "First installment received" : "Payment received", pays[0].paidAt, !!pays[0].paidAt],
    ["Checked by our team", o.confirmedAt, !!o.confirmedAt],
    ["Login delivered", o.deliveredAt, !!o.deliveredAt],
  ];
  return (
    <div className="wrap max-w-4xl pt-8 lg:pt-12">
      <Link href="/dashboard" className="text-sm text-mute hover:text-ink">My orders</Link>
      <h1 className="mt-3 display text-[30px] whitespace-nowrap lg:text-5xl">Order {number}</h1>
      <p className="mt-2 text-soft"><Status value={o.status} label={ORDER_STATUS[o.status]} /></p>
      {(await searchParams).paid && pays[0].paidAt && live && !o.deliveredAt && <p role="status" className="card rise mt-6 flex items-center gap-4 p-4 sm:p-5"><svg viewBox="0 0 40 40" className="size-10 shrink-0 text-good" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path className="draw" pathLength={1} d="M12 2h16l10 10v16L28 38H12L2 28V12Z" /><path className="draw" style={{ animationDelay: "620ms" }} pathLength={1} d="m13 20.5 5 5 9.5-10.5" /></svg><span>Payment received<span className="block text-sm text-soft">We will message you as soon as the login is here.</span></span></p>}

      {o.deliveredAt && o.status !== "refunded" && <Reveal number={number} />}

      {live && (
        <ol className="card mt-6 grid gap-4 p-5 sm:grid-cols-4">
          {steps.map(([label, at, done]) => (
            <li key={label} className={`flex gap-3 text-sm sm:flex-col ${done ? "" : "text-mute"}`}>
              <span aria-hidden="true" className={`grid size-6 shrink-0 place-items-center rounded-full ${done ? "bg-good text-deep" : "border border-edge"}`}>{done && <Check size={16} strokeWidth={1.5} />}</span>
              <span>{label}<span className="sr-only">{done ? ", done" : ", not yet"}</span>{at && <span className="block text-mute">{dayTime(at)}</span>}</span>
            </li>
          ))}
        </ol>
      )}
      {live && o.paymentStatus === "partial" && !mayDeliver(o) && <p className="mt-4 text-sm text-soft">The login is delivered after your last installment.</p>}
      {o.status === "refund_requested" && <p className="card mt-6 p-4 text-soft">We are looking at your refund request. You will hear from us here and by message.</p>}
      {o.status === "refunded" && <p className="card mt-6 p-4 text-soft">Refunded. Banks usually take 5 to 7 working days to show it.</p>}

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <section>
          <h2 className="text-xl">What you bought</h2>
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {items.map((i) => <li key={i.slug} className="flex justify-between gap-4 py-3"><Link href={`/accounts/${i.slug}`} className="hover:underline hover:underline-offset-4">{i.title}</Link><span>{rupees(i.price)}</span></li>)}
            {o.discount > 0 && <li className="flex justify-between py-3 text-soft"><span>Coupon {o.couponCode}</span><span>−{rupees(o.discount)}</span></li>}
            {o.emiFee > 0 && <li className="flex justify-between py-3 text-soft"><span>Installment fee</span><span>{rupees(o.emiFee)}</span></li>}
            <li className="flex justify-between py-3 font-medium"><span>Total</span><span>{rupees(o.total)}</span></li>
          </ul>
        </section>
        <section>
          <h2 className="text-xl">Payments</h2>
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {pays.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-4 py-3">
                <span>{rupees(p.amount)}<span className="block text-sm break-all text-mute">{p.paidAt ? `${dayTime(p.paidAt)}, ${p.gatewayPaymentId}` : `Due ${day(p.dueAt)}`}</span></span>
                <span className="text-sm text-soft"><Status value={p.status} label={PAY_STATUS[p.status]} /></span>
              </li>
            ))}
          </ul>
          {next && live && <Link href={`/pay/${number}`} className="btn-main mt-4 w-full">Pay {rupees(next.amount)}{o.plan === "emi" && ` for installment ${next.seq}`}</Link>}
          {o.status === "pending_payment" && <ActionForm action={cancelMyOrder} confirm="Cancel this order and release the account?" className="mt-3 grid gap-2"><input type="hidden" name="number" value={number} /><Submit className="btn-quiet w-full">Cancel order</Submit></ActionForm>}
        </section>
      </div>

      {o.status === "completed" && !review && (
        <section className="mt-12 max-w-xl"><h2 className="text-xl">How did it go</h2>
          <ActionForm action={leaveReview} className="mt-4 grid gap-4">
            <input type="hidden" name="number" value={number} />
            <Select label="Rating" name="rating" required defaultValue="" options={[{ value: "", label: "Pick one" }, ...["5, great", "4, good", "3, fine", "2, poor", "1, bad"].map((l) => ({ value: l[0], label: l }))]} />
            <Area label="Your review" name="body" required minLength={10} maxLength={1000} hint="Shown with your first name only" />
            <Submit className="btn-side justify-self-start">Send review</Submit>
          </ActionForm>
        </section>
      )}
      {["awaiting_confirmation", "awaiting_delivery", "completed"].includes(o.status) && (
        <details className="mt-12 max-w-xl border-t border-line"><summary className="py-4 text-soft hover:text-ink">Something wrong with this order</summary>
          <ActionForm action={askRefund} className="grid gap-4 pb-4">
            <input type="hidden" name="number" value={number} />
            <Area label="What happened" name="reason" required minLength={10} maxLength={1000} hint={<>Read the <Link href="/refunds" className="link">refund policy</Link> for what is covered</>} />
            <Submit className="btn-side justify-self-start">Ask for a refund</Submit>
          </ActionForm>
        </details>
      )}
    </div>
  );
}
