import { AuthCard } from "@/components/auth-card";
import { ActionForm, Field, Submit } from "@/components/form";
import { resetPassword } from "../actions";

export const metadata = { title: "Choose a new password", robots: { index: false }, referrer: "no-referrer" as const };

export default async function Reset({ searchParams }: PageProps<"/reset">) {
  const { token } = await searchParams;
  return (
    <AuthCard title="Choose a new password" intro="This signs you out everywhere else.">
      <ActionForm action={resetPassword} className="grid gap-4">
        <input type="hidden" name="token" value={typeof token === "string" ? token : ""} />
        <Field label="New password" name="password" type="password" autoComplete="new-password" minLength={10} required hint="At least 10 characters" />
        <Submit className="btn-main h-12">Save password</Submit>
      </ActionForm>
    </AuthCard>
  );
}
