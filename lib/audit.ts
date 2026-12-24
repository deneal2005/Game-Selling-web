import "server-only";
import { headers } from "next/headers";
import { auditLogs, db, type Tx } from "./db";

export const clientIp = async () => (await headers()).get("x-forwarded-for")?.split(",")[0].trim() ?? null;

export async function audit(userId: string | null, action: string, target = "", tx: Tx | typeof db = db) {
  const ip = await clientIp().catch(() => null); // there is no request in tests
  await tx.insert(auditLogs).values({ userId, action, target, ip });
}
