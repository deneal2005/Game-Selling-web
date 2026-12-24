"use client";

import { useRouter } from "next/navigation";
import Script from "next/script";
import { useState } from "react";
import { confirmPayment } from "../../actions";

type Result = { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string };
type Razorpay = new (options: object) => { open(): void; on(event: "payment.failed", cb: (r: { error: { description: string } }) => void): void };

export function PayButton({ keyId, orderId, amount, number, shop, customer }: {
  keyId: string; orderId: string; amount: number; number: string; shop: string; customer: { name: string; email: string; contact: string };
}) {
  const router = useRouter();
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function open() {
    setError("");
    const checkout = new (window as unknown as { Razorpay: Razorpay }).Razorpay({
      key: keyId, order_id: orderId, amount: amount * 100, currency: "INR", name: shop, description: `Order ${number}`, prefill: customer,
      theme: { color: "#212327" },
      handler: async (r: Result) => {
        setBusy(true);
        const res = await confirmPayment({ orderId: r.razorpay_order_id, paymentId: r.razorpay_payment_id, signature: r.razorpay_signature })
          .catch(() => ({ error: "We could not reach the shop to confirm. Your payment is safe and will show on the order page in a minute" }) as { error?: string });
        if (res.error) { setError(res.error); setBusy(false); }
        else router.push(`/orders/${number}?paid=1`);
      },
    });
    checkout.on("payment.failed", (r) => setError(r.error.description));
    checkout.open();
  }
  return (
    <>
      <Script src="https://checkout.razorpay.com/v1/checkout.js" onReady={() => setLoaded(true)} onError={() => setError("The payment window could not load. Check your connection and reload")} />
      <button onClick={open} disabled={!loaded || busy} aria-busy={busy} className="btn-main h-12 w-full">{busy ? "Confirming payment" : loaded ? "Open secure payment" : "Loading payment"}</button>
      <p role="alert" className="mt-3 text-sm text-bad">{error}</p>
      <p className="mt-3 text-sm text-mute">Card and UPI details go to Razorpay. We never see them.</p>
    </>
  );
}
