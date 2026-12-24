export const SITE = {
  name: "MLBB Store",
  url: (process.env.SITE_URL ?? "http://localhost:3000").replace(/\/$/, ""),
  description: "Mobile Legends accounts with the full skin list, rank and screenshots on the page before you pay.",
};

export const RESERVE_MINUTES = 30;
export const MAX_CART = 10;

export type Settings = {
  /** When an installment buyer gets the login. EMI stays off across the shop until this is chosen. */
  emiDelivery: "after_first" | "after_full" | null;
  whatsapp: string;
  supportEmail: string;
};
export const DEFAULT_SETTINGS: Settings = { emiDelivery: null, whatsapp: "", supportEmail: "" };
