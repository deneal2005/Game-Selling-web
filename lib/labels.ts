export const ORDER_STATUS = {
  pending_payment: "Waiting for payment", awaiting_confirmation: "Waiting for confirmation", awaiting_delivery: "Waiting for delivery",
  completed: "Completed", cancelled: "Cancelled", refund_requested: "Refund requested", refunded: "Refunded",
} as const;
export const PAY_STATUS = { pending: "Not paid", partial: "Partly paid", paid: "Paid", refunded: "Refunded", refunding: "Refund running", cancelled: "Cancelled" } as const;

const zone = { timeZone: "Asia/Kolkata" } as const;
export const day = (d: Date) => d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", ...zone });
export const dayTime = (d: Date) => d.toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", ...zone });
