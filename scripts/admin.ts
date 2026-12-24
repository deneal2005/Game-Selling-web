import { eq } from "drizzle-orm";
import { hashPassword } from "../lib/crypto";
import { client, db, sessions, users } from "../lib/db";
import { emailSchema, passwordSchema } from "../lib/form";

/**
 * Creates an admin, or resets an existing one's password and two-factor setup.
 *   ADMIN_PASSWORD='...' npm run admin -- you@example.com
 */
const email = emailSchema.parse(process.argv[2]);
const passwordHash = await hashPassword(passwordSchema.parse(process.env.ADMIN_PASSWORD));
const reset = { passwordHash, role: "admin" as const, totpSecretEnc: null, totpEnabledAt: null, totpLastStep: 0, blockedAt: null };
const [user] = await db.insert(users).values({ email, name: "Admin", phone: "", ...reset }).onConflictDoUpdate({ target: users.email, set: reset }).returning({ id: users.id });
await db.delete(sessions).where(eq(sessions.userId, user.id));
console.log(`${email} is an admin. Two-factor is set up at the next sign-in.`);
await client.end();
