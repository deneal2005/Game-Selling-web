import "server-only";
import { hmacHex, publicCode, safeEqual } from "./crypto";

const KEY_ID = process.env.RAZORPAY_KEY_ID;
const KEY_SECRET = process.env.RAZORPAY_KEY_SECRET;
/** Fake gateway for trying the shop without keys. Real keys always win over it. */
export const MOCK = process.env.PAYMENTS_MOCK === "1" && !KEY_ID;
export const paymentsReady = MOCK || Boolean(KEY_ID && KEY_SECRET);
export const publicKeyId = KEY_ID ?? null;

async function razorpay<T>(path: string, body?: unknown): Promise<T> {
  if (!KEY_ID || !KEY_SECRET) throw new Error("Razorpay keys are not set");
  const res = await fetch(`https://api.razorpay.com/v1${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: `Basic ${Buffer.from(`${KEY_ID}:${KEY_SECRET}`).toString("base64")}`,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`Razorpay ${path} answered ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return res.json();
}

export async function createGatewayOrder(rupees: number, receipt: string) {
  if (MOCK) return `order_mock${publicCode(12)}`;
  const o = await razorpay<{ id: string }>("/orders", { amount: rupees * 100, currency: "INR", receipt });
  return o.id;
}

type RzpPayment = { id: string; order_id: string; amount: number; currency: string; status: string };

/**
 * Confirms a browser callback: the signature proves it came from Razorpay, then the payment itself is
 * read back so only captured money counts. Returns the rupees received, or null.
 */
export async function verifyCheckout(orderId: string, paymentId: string, signature: string) {
  if (MOCK) return paymentId.startsWith("pay_mock") ? { rupees: null } : null;
  if (!KEY_SECRET || !safeEqual(hmacHex(KEY_SECRET, `${orderId}|${paymentId}`), signature)) return null;
  let p = await razorpay<RzpPayment>(`/payments/${encodeURIComponent(paymentId)}`);
  if (p.status === "authorized") p = await razorpay<RzpPayment>(`/payments/${p.id}/capture`, { amount: p.amount, currency: p.currency });
  return p.status === "captured" && p.order_id === orderId && p.currency === "INR" ? { rupees: p.amount / 100 } : null;
}

/** Reads a webhook delivery. Returns null unless the signature matches. */
export function readWebhook(raw: string, signature: string | null) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !signature || !safeEqual(hmacHex(secret, raw), signature)) return null;
  return JSON.parse(raw) as { event: string; payload: { payment?: { entity: RzpPayment } } };
}

export async function refundGatewayPayment(paymentId: string, rupees: number) {
  if (!MOCK) await razorpay(`/payments/${encodeURIComponent(paymentId)}/refund`, { amount: rupees * 100 });
}
