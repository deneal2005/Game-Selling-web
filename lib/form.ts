import "server-only";
import { z } from "zod";
import { ShopError } from "./orders";

export type FormState = { error?: string; ok?: string };

/** Turns expected problems into a message for the form. Anything else, redirects included, keeps bubbling up. */
export async function attempt(job: () => Promise<FormState | void>): Promise<FormState> {
  try {
    return (await job()) ?? {};
  } catch (e) {
    if (e instanceof ShopError) return { error: e.message };
    if (e instanceof z.ZodError) return { error: e.issues[0].message };
    throw e;
  }
}

/** Only same-site paths, so a login link cannot send people elsewhere. */
export const safeNext = (v: unknown, fallback = "/dashboard") =>
  typeof v === "string" && /^\/(?![/\\])/.test(v) && !/[\u0000-\u001f\\]/.test(v) ? v : fallback;

export const phoneSchema = z
  .string()
  .transform((s) => s.replace(/[\s()+-]/g, ""))
  .transform((s) => (/^[6-9]\d{9}$/.test(s) ? `91${s}` : s))
  .pipe(z.string().regex(/^\d{11,15}$/, "Enter a phone number with WhatsApp, such as 98765 43210"));
export const nameSchema = z.string().trim().min(2, "Enter your name").max(80);
export const emailSchema = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address").max(254));
export const passwordSchema = z.string().min(10, "Use at least 10 characters for the password").max(200);
