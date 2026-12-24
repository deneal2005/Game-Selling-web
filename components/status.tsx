const TONE: Record<string, string> = {
  completed: "bg-good", paid: "bg-good", available: "bg-good", delivered: "bg-good",
  pending_payment: "bg-warn", pending: "bg-warn", partial: "bg-warn", awaiting_confirmation: "bg-warn", awaiting_delivery: "bg-warn", reserved: "bg-warn", refunding: "bg-warn",
  refund_requested: "bg-bad", overdue: "bg-bad",
};
export const Status = ({ value, label }: { value: string; label: string }) => (
  <span className="inline-flex items-center gap-2 whitespace-nowrap"><span aria-hidden="true" className={`size-2 rounded-full ${TONE[value] ?? "bg-mute"}`} />{label}</span>
);
