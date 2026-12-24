import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthCard } from "@/components/auth-card";
import { ActionForm, Field, Submit } from "@/components/form";
import { getUser } from "@/lib/auth";
import { safeNext } from "@/lib/form";
import { login } from "../actions";

export const metadata = { title: "Sign in", robots: { index: false } };

export default async function Login({ searchParams }: PageProps<"/login">) {
  const q = await searchParams;
  const next = safeNext(q.next);
  if (await getUser()) redirect(next);
  return (
    <AuthCard title="Sign in" intro={q.reset ? "Your password is changed. Sign in with the new one." : <>New here? <Link href={`/register?next=${encodeURIComponent(next)}`} className="link">Create an account</Link></>}>
      <ActionForm action={login} className="grid gap-4">
        <input type="hidden" name="next" value={next} />
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <Field label="Password" name="password" type="password" autoComplete="current-password" required />
        <Submit className="btn-main h-12">Sign in</Submit>
        <Link href="/forgot" className="link justify-self-start text-sm">Forgot your password</Link>
      </ActionForm>
    </AuthCard>
  );
}
