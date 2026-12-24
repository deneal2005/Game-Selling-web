import { recordPayment } from "@/lib/orders";
import { readWebhook } from "@/lib/payments";

/** Razorpay webhook for payment.captured. An error status makes Razorpay deliver it again later. */
export async function POST(req: Request) {
  const event = readWebhook(await req.text(), req.headers.get("x-razorpay-signature"));
  if (!event) return new Response("Bad signature", { status: 400 });
  const p = event.payload.payment?.entity;
  if (event.event === "payment.captured" && p?.order_id && p.currency === "INR") await recordPayment(p.order_id, p.id, p.amount / 100);
  return Response.json({ ok: true });
}
