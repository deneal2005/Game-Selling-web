import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { renderSVG } from "uqr";
import { AuthCard } from "@/components/auth-card";
import { ActionForm, Field, Submit } from "@/components/form";
import { requireUser } from "@/lib/auth";
import { decrypt, encrypt, newTotpSecret } from "@/lib/crypto";
import { db, users } from "@/lib/db";
import { SITE } from "@/lib/site";
import { verifyTwoFactor } from "../../actions";

export const metadata = { title: "Two-factor sign-in", robots: { index: false } };

export default async function TwoFactor() {
  const me = await requireUser("/admin");
  if (me.role === "customer") redirect("/dashboard");
  if (me.mfa) redirect("/admin");
  const [row] = await db.select().from(users).where(eq(users.id, me.id));
  let secret: string | null = null;
  if (!row.totpEnabledAt) {
    // Not set up yet. Reuse a pending secret so a reload does not break a code that was already scanned.
    if (row.totpSecretEnc) secret = decrypt(row.totpSecretEnc, me.id);
    else await db.update(users).set({ totpSecretEnc: encrypt((secret = newTotpSecret()), me.id) }).where(eq(users.id, me.id));
  }
  const uri = secret && `otpauth://totp/${encodeURIComponent(`${SITE.name}:${me.email}`)}?secret=${secret}&issuer=${encodeURIComponent(SITE.name)}`;
  return (
    <AuthCard title={secret ? "Set up two-factor sign-in" : "Enter your code"} intro={secret ? "Staff accounts need a second step. Scan this with an authenticator app, then type the code it shows." : "Open your authenticator app and type the 6 digits for this shop."}>
      {uri && (
        <div className="mb-6 grid gap-4">
          <div className="w-52 rounded-lg bg-white p-3" role="img" aria-label="QR code for your authenticator app" dangerouslySetInnerHTML={{ __html: renderSVG(uri, { border: 0 }) }} />
          <p className="text-sm text-mute">No camera? Enter this key by hand<span className="mt-1 block break-all text-soft">{secret}</span></p>
        </div>
      )}
      <ActionForm action={verifyTwoFactor} className="grid gap-4">
        <Field label="6 digit code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} required autoFocus />
        <Submit className="btn-main h-12">Continue</Submit>
      </ActionForm>
    </AuthCard>
  );
}
