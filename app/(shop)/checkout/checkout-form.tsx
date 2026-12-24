"use client";

import Link from "next/link";
import { useState, useTransition, type ReactNode } from "react";
import { ActionForm, Field, Submit } from "@/components/form";
import { rupees } from "@/lib/money";
import { checkout, previewCoupon } from "../actions";

type Emi = { fee: number; total: number; amounts: number[]; delivery: "after_first" | "after_full" };

export function CheckoutForm({ ids, subtotal, emi, user, minutes, children }: {
  ids: string[]; subtotal: number; emi: Emi | null; user: { name: string; phone: string; email: string }; minutes: number; children: ReactNode;
}) {
  const [plan, setPlan] = useState<"full" | "emi">("full");
  const [code, setCode] = useState("");
  const [coupon, setCoupon] = useState<{ code?: string; discount?: number; error?: string }>({});
  const [checking, start] = useTransition();
  const useEmi = plan === "emi" && emi;
  const discount = useEmi ? 0 : (coupon.discount ?? 0);
  const total = useEmi ? emi.total : subtotal - discount;
  const now = useEmi ? emi.amounts[0] : total;
  const apply = () => start(async () => setCoupon({ code, ...(await previewCoupon(code, ids)) }));

  return (
    <ActionForm action={checkout} className="grid gap-8 lg:grid-cols-[1fr_340px]">
      <div className="grid content-start gap-8">
        {ids.map((id) => <input key={id} type="hidden" name="id" value={id} />)}
        {children}
        <section className="grid gap-4 sm:grid-cols-2">
          <h2 className="text-xl sm:col-span-full">Your details</h2>
          <Field label="Full name" name="name" autoComplete="name" defaultValue={user.name} required />
          <Field label="WhatsApp number" name="phone" type="tel" inputMode="tel" autoComplete="tel" defaultValue={user.phone} required hint={`Updates go here and to ${user.email}`} />
        </section>
        <fieldset className="grid gap-3">
          <legend className="mb-3 text-xl" style={{ fontStretch: "116%" }}>How to pay</legend>
          <label className="card flex items-start gap-3 p-4 has-checked:border-gold has-checked:bg-gold/5">
            <input type="radio" name="plan" value="full" checked={plan === "full"} onChange={() => setPlan("full")} className="mt-0.5" />
            <span className="flex-1">Pay in full<span className="block text-sm text-mute">UPI, card, net banking or wallet</span></span>
            <span>{rupees(subtotal)}</span>
          </label>
          {emi && (
            <label className="card flex items-start gap-3 p-4 has-checked:border-gold has-checked:bg-gold/5">
              <input type="radio" name="plan" value="emi" checked={plan === "emi"} onChange={() => setPlan("emi")} className="mt-0.5" />
              <span className="flex-1">{emi.amounts.length} monthly installments
                <span className="block text-sm text-mute">{rupees(emi.total)} in total{emi.fee ? `, including a ${rupees(emi.fee)} fee` : ", no extra fee"}. You get the login after {emi.delivery === "after_first" ? "the first installment" : "the last installment"}.</span>
              </span>
              <span>{rupees(emi.amounts.at(-1)!)} × {emi.amounts.length}</span>
            </label>
          )}
        </fieldset>
      </div>

      <aside className="card grid content-start gap-4 self-start p-5 lg:sticky lg:top-28">
        <h2 className="text-lg">Summary</h2>
        {!useEmi && (
          <div className="grid gap-1.5">
            <label htmlFor="coupon" className="text-sm text-soft">Coupon</label>
            <div className="flex gap-2">
              <input id="coupon" value={code} onChange={(e) => { setCode(e.target.value.toUpperCase()); setCoupon({}); }} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); apply(); } }} autoComplete="off" className="field" aria-describedby="coupon-note" />
              <button type="button" onClick={apply} disabled={!code.trim() || checking} className="btn-side">Apply</button>
            </div>
            <p id="coupon-note" role="status" className={`text-sm ${coupon.error ? "text-bad" : "text-good"}`}>{coupon.error ?? (coupon.discount ? `${rupees(coupon.discount)} off` : "")}</p>
            {coupon.discount ? <input type="hidden" name="coupon" value={coupon.code} /> : null}
          </div>
        )}
        <dl className="grid gap-2 border-t border-line pt-4 text-sm">
          <div className="flex justify-between"><dt className="text-soft">Accounts</dt><dd>{rupees(subtotal)}</dd></div>
          {discount > 0 && <div className="flex justify-between"><dt className="text-soft">Coupon</dt><dd>−{rupees(discount)}</dd></div>}
          {useEmi && emi.fee > 0 && <div className="flex justify-between"><dt className="text-soft">Installment fee</dt><dd>{rupees(emi.fee)}</dd></div>}
          <div className="flex items-baseline justify-between pt-1"><dt>Total</dt><dd className="text-2xl font-semibold">{rupees(total)}</dd></div>
          {useEmi && <div className="flex justify-between"><dt className="text-soft">Due today</dt><dd>{rupees(now)}</dd></div>}
        </dl>
        <label className="flex items-start gap-3 text-sm leading-5 text-soft">
          <input type="checkbox" name="terms" required className="mt-0.5" />
          <span>I have read the <Link href="/terms" target="_blank" className="link">terms</Link> and <Link href="/refunds" target="_blank" className="link">refund policy</Link>, and I know the game publisher can restrict or recover a transferred account.</span>
        </label>
        <Submit className="btn-main h-12 w-full">Pay {rupees(now)}</Submit>
        <p className="text-[13px] leading-5 text-mute">We hold the account for you for {minutes} minutes while you pay.</p>
      </aside>
    </ActionForm>
  );
}
