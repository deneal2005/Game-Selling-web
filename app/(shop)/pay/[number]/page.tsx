import { and, eq } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db, orders, payments } from "@/lib/db";
import { rupees } from "@/lib/money";
import { preparePayment, releaseExpired } from "@/lib/orders";
import { MOCK, publicKeyId } from "@/lib/payments";
import { SITE } from "@/lib/site";
import { payMock } from "../../actions";
import { PayButton } from "./pay-button";

export const metadata = { title: "Payment", robots: { index: false } };

export default async function PayPage({ params }: PageProps<"/pay/[number]">) {
  const { number } = await params;
  const user = await requireUser(`/pay/${number}`);
  await releaseExpired();
  const [order] = await db.select().from(orders).where(and(eq(orders.number, number), eq(orders.userId, user.id)));
  if (!order) notFound();
  if (["cancelled", "refund_requested", "refunded"].includes(order.status)) redirect(`/orders/${number}`);
  const payment = await preparePayment(order);
  if (!payment) redirect(`/orders/${number}`);
  const parts = await db.$count(payments, eq(payments.orderId, order.id));
  return (
    <div className="wrap max-w-lg pt-8 lg:pt-16">
      <div className="card p-6">
        <p className="text-sm text-mute">Order {number}</p>
        <h1 className="display mt-2 text-3xl">{parts > 1 ? `Installment ${payment.seq} of ${parts}` : "Payment"}</h1>
        <p className="mt-6 text-4xl leading-none font-medium">{rupees(payment.amount)}</p>
        {order.status === "pending_payment" && <p className="mt-3 text-sm text-soft">Held for you until {order.expiresAt.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" })} IST</p>}
        <div className="mt-6">
          {MOCK ? (
            <form action={payMock}>
              <input type="hidden" name="number" value={number} />
              <button className="btn-main h-12 w-full">Pay with the test gateway</button>
              <p className="mt-3 text-sm text-warn">Test mode. No money moves.</p>
            </form>
          ) : (
            <PayButton keyId={publicKeyId!} orderId={payment.gatewayOrderId} amount={payment.amount} number={number} shop={SITE.name} customer={{ name: order.contactName, email: order.contactEmail, contact: order.contactPhone }} />
          )}
        </div>
      </div>
    </div>
  );
}
