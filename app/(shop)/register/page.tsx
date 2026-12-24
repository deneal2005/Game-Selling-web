import Link from "next/link";
import { AuthCard } from "@/components/auth-card";
import { ActionForm, Field, Submit } from "@/components/form";
import { safeNext } from "@/lib/form";
import { register } from "../actions";

export const metadata = { title: "Create an account", robots: { index: false } };

export default async function Register({ searchParams }: PageProps<"/register">) {
  const next = safeNext((await searchParams).next);
  return (
    <AuthCard title="Create an account" intro={<>Already have one? <Link href={`/login?next=${encodeURIComponent(next)}`} className="link">Sign in</Link></>}>
      <ActionForm action={register} className="grid gap-4">
        <input type="hidden" name="next" value={next} />
        <Field label="Full name" name="name" autoComplete="name" required />
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <Field label="WhatsApp number" name="phone" type="tel" inputMode="tel" autoComplete="tel" required hint="For order updates" />
        <Field label="Password" name="password" type="password" autoComplete="new-password" minLength={10} required hint="At least 10 characters" />
        <Submit className="btn-main h-12">Create account</Submit>
        <p className="text-sm text-mute">By signing up you accept the <Link href="/terms" className="link">terms</Link> and <Link href="/privacy" className="link">privacy policy</Link>.</p>
      </ActionForm>
    </AuthCard>
  );
}
