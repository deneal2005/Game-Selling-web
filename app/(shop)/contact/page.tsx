import { MessageCircle } from "lucide-react";
import { ActionForm, Area, Field, Submit } from "@/components/form";
import { getUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { contactSupport } from "../actions";

export const metadata = { title: "Contact support", description: "Ask about an account, a payment or a delivery.", alternates: { canonical: "/contact" } };

export default async function Contact() {
  const [user, s] = await Promise.all([getUser(), getSettings()]);
  return (
    <div className="wrap max-w-xl pt-8 lg:pt-16">
      <h1 className="display text-4xl lg:text-5xl">Contact support</h1>
      <p className="mt-3 text-soft">Include your order number if you have one. We never ask for your password.</p>
      {(s.whatsapp || s.supportEmail) && (
        <div className="mt-6 flex flex-wrap items-center gap-4">
          {s.whatsapp && <a href={`https://wa.me/${s.whatsapp}`} className="btn-side"><MessageCircle size={16} strokeWidth={1.5} aria-hidden="true" />Chat on WhatsApp</a>}
          {s.supportEmail && <a href={`mailto:${s.supportEmail}`} className="link">{s.supportEmail}</a>}
        </div>
      )}
      <ActionForm action={contactSupport} className="mt-8 grid gap-4">
        <Field label="Name" name="name" autoComplete="name" defaultValue={user?.name} required />
        <Field label="Email" name="email" type="email" autoComplete="email" defaultValue={user?.email} required />
        <Area label="Message" name="message" rows={6} required minLength={10} maxLength={3000} />
        <Submit className="btn-main h-12">Send message</Submit>
      </ActionForm>
    </div>
  );
}
