import { Head } from "@/components/admin";
import { ActionForm, Field, Select, Submit } from "@/components/form";
import { Status } from "@/components/status";
import { requireStaff } from "@/lib/auth";
import { listCategories } from "@/lib/catalog";
import { MOCK, paymentsReady } from "@/lib/payments";
import { getSettings } from "@/lib/settings";
import { saveCategory, saveSettings } from "../actions";

export const metadata = { title: "Settings" };

export default async function Settings() {
  await requireStaff("admin");
  const [s, categories] = await Promise.all([getSettings(), listCategories()]);
  const e = process.env;
  const services: [string, boolean, string][] = [
    ["Payments", paymentsReady && !MOCK, MOCK ? "Test gateway, no real money" : paymentsReady ? "Razorpay" : "Not set up"],
    ["Payment webhook", !!e.RAZORPAY_WEBHOOK_SECRET, e.RAZORPAY_WEBHOOK_SECRET ? "Secret is set" : "Not set up"],
    ["Email", !!(e.RESEND_API_KEY && e.EMAIL_FROM), e.RESEND_API_KEY && e.EMAIL_FROM ? "Resend" : "Not set up, password resets cannot be sent"],
    ["WhatsApp", !!(e.WHATSAPP_TOKEN && e.WHATSAPP_PHONE_ID && e.WHATSAPP_TEMPLATE), e.WHATSAPP_TOKEN && e.WHATSAPP_PHONE_ID && e.WHATSAPP_TEMPLATE ? "Cloud API" : "Not set up"],
    ["Daily reminders", !!e.CRON_SECRET, e.CRON_SECRET ? "Secret is set" : "Not set up"],
  ];
  return (
    <>
      <Head title="Settings" />
      <div className="grid max-w-3xl gap-10">
        <ActionForm action={saveSettings} className="card grid gap-4 p-4 sm:p-6">
          <h2 className="text-lg">Shop</h2>
          <Select label="When an EMI buyer gets the login" name="emiDelivery" defaultValue={s.emiDelivery ?? ""} hint="Delivering after the first installment means you carry the risk of unpaid ones. Orders keep the policy they were placed under." options={[{ value: "", label: "EMI is off" }, { value: "after_full", label: "After the last installment" }, { value: "after_first", label: "After the first installment" }]} />
          <Field label="WhatsApp number for support and admin alerts" name="whatsapp" type="tel" defaultValue={s.whatsapp} hint="Shown on the support page" />
          <Field label="Support email" name="supportEmail" type="email" defaultValue={s.supportEmail} hint="Shown on the support page, also gets admin alerts" />
          <Submit className="btn-main justify-self-start">Save</Submit>
        </ActionForm>
        <section><h2 className="mb-3 text-lg">Connected services</h2>
          <ul className="card divide-y divide-line text-sm">{services.map(([name, on, note]) => <li key={name} className="flex justify-between gap-4 px-4 py-3"><span>{name}</span><span className="text-soft"><Status value={on ? "paid" : "pending"} label={note} /></span></li>)}</ul>
          <p className="mt-2 text-sm text-mute">These are set with environment variables on the server. The README lists them.</p>
        </section>
        <section><h2 className="mb-3 text-lg">Categories</h2>
          <div className="grid gap-3">
            {[...categories, null].map((c) => (
              <ActionForm key={c?.id ?? `new-${categories.length}`} action={saveCategory} className="card grid gap-3 p-4 sm:grid-cols-[1fr_2fr_auto] sm:items-end">
                {c && <input type="hidden" name="id" value={c.id} />}
                <Field label={c ? "Name" : "New category"} name="name" defaultValue={c?.name} required /><Field label="Description" name="description" defaultValue={c?.description} required /><Submit className="btn-side">{c ? "Save" : "Add"}</Submit>
              </ActionForm>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
