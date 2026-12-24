import { and, isNull, lt } from "drizzle-orm";
import { purgeExpiredAuth } from "@/lib/auth";
import { safeEqual } from "@/lib/crypto";
import { db, images } from "@/lib/db";
import { releaseExpired, sendEmiReminders } from "@/lib/orders";

/** Run once a day or more often. Sends installment reminders and clears out what has expired. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !safeEqual(req.headers.get("authorization") ?? "", `Bearer ${secret}`)) return new Response("Unauthorized", { status: 401 });
  await releaseExpired();
  const reminders = await sendEmiReminders();
  await purgeExpiredAuth();
  await db.delete(images).where(and(isNull(images.accountId), lt(images.createdAt, new Date(Date.now() - 86_400_000)))); // uploads never saved to a listing
  return Response.json({ reminders });
}
