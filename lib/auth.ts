import "server-only";
import { and, eq, gt, lt, sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { newToken, sha256 } from "./crypto";
import { db, rateLimits, sessions, users } from "./db";

const COOKIE = "session";
const HOUR = 3_600_000;

export async function startSession(user: { id: string; role: string }) {
  const token = newToken();
  const life = user.role === "customer" ? 30 * 24 * HOUR : 12 * HOUR;
  const expiresAt = new Date(Date.now() + life);
  await db.insert(sessions).values({ id: sha256(token), userId: user.id, expiresAt });
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", expires: expiresAt,
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db.delete(sessions).where(eq(sessions.id, sha256(token)));
  jar.delete(COOKIE);
}

/** The signed-in user without any secret columns, or null. */
export const getUser = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const [row] = await db
    .select({
      id: users.id, name: users.name, email: users.email, phone: users.phone, role: users.role,
      mfa: sessions.mfa, sessionId: sessions.id, blockedAt: users.blockedAt,
    })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.id, sha256(token)), gt(sessions.expiresAt, new Date())));
  return row && !row.blockedAt ? row : null;
});
export type User = NonNullable<Awaited<ReturnType<typeof getUser>>>;

export async function requireUser(next: string) {
  const user = await getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

/** Support staff work orders and customers. Costs, credentials, stock edits and money reports are admin only. */
const SUPPORT = ["orders", "customers", "reviews", "notifications"] as const;
export type Perm = (typeof SUPPORT)[number] | "admin";
export const can = (role: User["role"], perm: Perm) =>
  role === "admin" || (role === "support" && (SUPPORT as readonly string[]).includes(perm));

/** Guards every admin page and every admin action. Staff also need a second factor on this session. */
export async function requireStaff(perm: Perm) {
  const user = await getUser();
  if (!user) redirect("/login?next=/admin");
  if (user.role === "customer" || !can(user.role, perm)) notFound();
  if (!user.mfa) redirect("/login/two-factor");
  return user;
}

/** Counts one attempt and says whether the caller is still under the limit. */
export async function underLimit(key: string, max: number, minutes: number) {
  const resetAt = new Date(Date.now() + minutes * 60_000);
  const [row] = await db
    .insert(rateLimits)
    .values({ key, count: 1, resetAt })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`case when ${rateLimits.resetAt} < now() then 1 else ${rateLimits.count} + 1 end`,
        resetAt: sql`case when ${rateLimits.resetAt} < now() then excluded.reset_at else ${rateLimits.resetAt} end`,
      },
    })
    .returning({ count: rateLimits.count });
  return row.count <= max;
}
export const clearLimit = (key: string) => db.delete(rateLimits).where(eq(rateLimits.key, key));

export async function purgeExpiredAuth() {
  const now = new Date();
  await db.delete(sessions).where(lt(sessions.expiresAt, now));
  await db.delete(rateLimits).where(lt(rateLimits.resetAt, now));
  await db.execute(sql`delete from password_resets where expires_at < now()`);
}
