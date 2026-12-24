import { AuthCard } from "@/components/auth-card";
import { ActionForm, Field, Submit } from "@/components/form";
import { forgotPassword } from "../actions";

export const metadata = { title: "Reset your password", robots: { index: false } };

export default function Forgot() {
  return (
    <AuthCard title="Reset your password" intro="We will email you a link that works for one hour.">
      <ActionForm action={forgotPassword} className="grid gap-4"><Field label="Email" name="email" type="email" autoComplete="email" required /><Submit className="btn-main h-12">Send link</Submit></ActionForm>
    </AuthCard>
  );
}
