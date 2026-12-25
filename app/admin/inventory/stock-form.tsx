import Link from "next/link";
import { ActionForm, Area, Field, Select, Submit } from "@/components/form";
import type { accountPrivate, accounts } from "@/lib/db";
import { RANKS, TIERS } from "@/lib/tiers";
import { saveStockForm } from "../actions";
import { ImageField } from "./image-field";
import { ProfitFields } from "./profit-fields";
import { StockPreview } from "./stock-preview";
import { StoredLogin } from "./stored-login";

type Existing = { a: typeof accounts.$inferSelect; p: Omit<typeof accountPrivate.$inferSelect, "credentialsEnc">; hasLogin: boolean; images: { id: string; wide: boolean }[] };

const Part = ({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) => (
  <section className="card p-4 sm:p-6"><h2 className="text-lg">{title}</h2>{note && <p className="mt-1 text-sm text-mute">{note}</p>}<div className="mt-5 grid gap-4 sm:grid-cols-2">{children}</div></section>
);

export function StockForm({ categories, emiReady, now }: { categories: { id: number; slug: string; name: string }[]; emiReady: boolean; now?: Existing }) {
  const a = now?.a, p = now?.p;
  const num = { type: "number", inputMode: "numeric", min: 0, step: 1 } as const;
  return (
    <ActionForm action={saveStockForm} className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px] xl:gap-6">
      <div className="grid min-w-0 content-start gap-4">
      {a && <input type="hidden" name="id" value={a.id} />}
      {a && <input type="hidden" name="statusWas" value={a.status} />}
      <Part title="Listing" note="Customers see everything in this part">
        <Field wide label="Title" name="title" defaultValue={a?.title} required minLength={5} maxLength={120} placeholder="Gusion main with 6 Legend skins" />
        <div className="sm:col-span-full"><ImageField initial={now?.images ?? []} /></div>
        <Select label="Rank" name="rank" defaultValue={a?.rank ?? ""} required options={[{ value: "", label: "Pick a rank" }, ...RANKS.map((r) => ({ value: r, label: r }))]} />
        <Select label="Category" name="category" defaultValue={categories.find((c) => c.id === a?.categoryId)?.slug ?? ""} required options={[{ value: "", label: "Pick a category" }, ...categories.map((c) => ({ value: c.slug, label: c.name }))]} />
        <Field label="Total skins" name="totalSkins" {...num} defaultValue={a?.totalSkins} required />
        <Field label="Heroes" name="heroCount" {...num} defaultValue={a?.heroCount ?? ""} />
        <Field label="Account level" name="accountLevel" {...num} defaultValue={a?.accountLevel ?? ""} />
        <Field label="Login type" name="bindInfo" defaultValue={a?.bindInfo} placeholder="Moonton account, email can be changed" />
        <fieldset className="sm:col-span-full"><legend className="text-sm text-soft">Skins by tier. Without a screenshot, the artwork takes its colour from these.</legend>
          <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-5">
            {TIERS.map((t) => (
              <label key={t.key} className="grid gap-1.5 text-sm text-soft"><span className="flex items-center gap-2"><svg className="size-3.5" aria-hidden="true" style={{ color: `var(--color-${t.key})` }}><use href="#gem" /></svg>{t.label}</span><input className="field" name={t.key} {...num} defaultValue={a?.tiers[t.key] ?? ""} /></label>
            ))}
          </div>
        </fieldset>
        <Area label="Rare and special skins" name="rareSkins" defaultValue={a?.rareSkins.join("\n")} hint="One per line, or separated by commas" />
        <Area label="Hero skins" name="heroSkins" rows={5} defaultValue={a?.heroSkins.join("\n")} hint="Customers search and filter by these names" />
        <Field wide label="Tags" name="tags" defaultValue={a?.tags.join(", ")} placeholder="Full emblems, Old account" />
        <Area label="Description" name="description" rows={4} defaultValue={a?.description} maxLength={5000} />
      </Part>

      <Part title="Price and profit"><div className="sm:col-span-full"><ProfitFields cost={p?.cost} price={a?.price} /></div></Part>

      <Part title="Selling options">
        <Select label="Status" name="status" defaultValue={a?.status ?? "available"} options={[["available", "Available"], ["reserved", "Reserved"], ["sold", "Sold"], ["unavailable", "Unavailable, hidden from the shop"]].map(([value, label]) => ({ value, label }))} />
        <Select label="Delivery" name="deliveryMode" defaultValue={a?.deliveryMode ?? "manual"} options={[{ value: "manual", label: "Manual, after an admin confirms" }, { value: "automatic", label: "Automatic, once payment is verified" }]} />
        <label className="flex min-h-11 items-center gap-3 sm:col-span-full"><input type="checkbox" name="featured" defaultChecked={a?.featured} />Feature on the home page</label>
        <div className="sm:col-span-full">
          <label className="flex min-h-11 items-center gap-3"><input type="checkbox" name="emiEnabled" defaultChecked={a?.emiEnabled} disabled={!emiReady} />Offer EMI on this account</label>
          {!emiReady && <p className="text-sm text-warn">First choose when EMI buyers get the login in <Link href="/admin/settings" className="link">Settings</Link>.</p>}
        </div>
        <Field label="EMI months" name="emiMonths" {...num} min={2} max={12} defaultValue={a?.emiMonths ?? 3} />
        <Field label="EMI fee in %" name="emiFeePercent" {...num} max={50} defaultValue={a?.emiFeePercent ?? 0} hint="Added to the price and shown to the buyer" />
      </Part>

      <Part title="Private details" note="Never shown to customers. The login is encrypted and only released to the buyer on delivery.">
        <Field label="Original owner name" name="ownerName" defaultValue={p?.ownerName} autoComplete="off" />
        <Field label="Original owner phone" name="ownerPhone" type="tel" defaultValue={p?.ownerPhone} autoComplete="off" />
        {now?.hasLogin && <StoredLogin id={now.a.id} />}
        <Field label={now?.hasLogin ? "Replace login ID" : "Login ID or email"} name="login" autoComplete="off" />
        <Field label={now?.hasLogin ? "Replace password" : "Password"} name="password" autoComplete="off" spellCheck={false} />
        <Area label="Recovery details for the buyer" name="extra" hint={now?.hasLogin ? "Leave the login fields blank to keep what is stored. This box is only saved together with a new login" : "Sent with the login"} />
        <Area label="Internal notes" name="notes" defaultValue={p?.notes} />
      </Part>
      </div>
      <aside className="max-xl:contents">
        <div className="xl:sticky xl:top-7 xl:grid xl:gap-4 max-xl:contents">
          <div className="max-xl:hidden"><StockPreview /></div>
          <div className="max-xl:sticky max-xl:bottom-0 max-xl:-mx-4 max-xl:border-t max-xl:border-line max-xl:bg-page max-xl:px-4 max-xl:py-3 sm:max-xl:mx-0 sm:max-xl:px-0">
            <Submit className="btn-main w-full max-lg:h-12">{a ? "Save changes" : "Add to stock"}<span className="flex gap-1 max-xl:hidden" aria-hidden="true"><kbd className="key">Ctrl</kbd><kbd className="key">S</kbd></span></Submit>
          </div>
        </div>
      </aside>
    </ActionForm>
  );
}
