const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
export const rupees = (n: number) => inr.format(n);

export const profit = (cost: number, price: number) => price - cost;
/** Profit as a share of the selling price. */
export const marginPercent = (cost: number, price: number) => (price > 0 ? Math.round(((price - cost) / price) * 1000) / 10 : 0);
/** Selling price that leaves the wanted margin, null when no price can. */
export const priceForMargin = (cost: number, margin: number) => (margin >= 100 ? null : Math.round(cost / (1 - margin / 100)));

/** Splits price + fee into whole-rupee installments. The first one absorbs the remainder. */
export function emiPlan(price: number, months: number, feePercent: number) {
  const fee = Math.round((price * feePercent) / 100);
  const total = price + fee;
  const each = Math.floor(total / months);
  return { fee, total, amounts: Array.from({ length: months }, (_, i) => (i === 0 ? total - each * (months - 1) : each)) };
}

/** Same day next month, clamped to the last day of shorter months. */
export function addMonths(from: Date, n: number) {
  const d = new Date(from);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + n);
  d.setUTCDate(Math.min(day, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()));
  return d;
}

/** Discount in rupees. Always leaves at least ₹1 to pay, the gateway's minimum. */
export const couponDiscount = (c: { percent: number | null; amount: number | null }, subtotal: number) =>
  Math.max(0, Math.min(subtotal - 1, c.percent != null ? Math.floor((subtotal * c.percent) / 100) : (c.amount ?? 0)));
