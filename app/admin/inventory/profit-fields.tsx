"use client";

import { useState } from "react";
import { marginPercent, priceForMargin, profit, rupees } from "@/lib/money";

/** Cost, margin and selling price that keep each other up to date. The selling price is what gets saved. */
export function ProfitFields({ cost: c0, price: p0 }: { cost?: number; price?: number }) {
  const [cost, setCost] = useState(c0?.toString() ?? "");
  const [price, setPrice] = useState(p0?.toString() ?? "");
  const [margin, setMargin] = useState(c0 != null && p0 ? String(marginPercent(c0, p0)) : "");
  const c = Number(cost), p = Number(price);
  const ready = cost !== "" && price !== "";
  const gain = profit(c, p);
  const pct = marginPercent(c, p);
  const input = "field";
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <label className="grid gap-1.5 text-sm text-soft">Original owner price in ₹
        <input className={input} name="cost" type="number" inputMode="numeric" min={0} step={1} required value={cost} onChange={(e) => { setCost(e.target.value); if (price) setMargin(String(marginPercent(Number(e.target.value), p))); }} />
      </label>
      <label className="grid gap-1.5 text-sm text-soft">Margin in %
        <input className={input} type="number" inputMode="decimal" max={99} step="any" value={margin} onChange={(e) => { setMargin(e.target.value); const next = priceForMargin(c, Number(e.target.value)); if (e.target.value !== "" && cost && next !== null) setPrice(String(next)); }} />
      </label>
      <label className="grid gap-1.5 text-sm text-soft">Selling price in ₹
        <input className={input} name="price" type="number" inputMode="numeric" min={1} step={1} required value={price} onChange={(e) => { setPrice(e.target.value); setMargin(cost ? String(marginPercent(c, Number(e.target.value))) : ""); }} />
      </label>
      <div className="sm:col-span-full" role="status">
        <div className="flex h-3 gap-0.5 overflow-hidden rounded bg-raised" aria-hidden="true">
          {ready && p > 0 && <><span className="bg-other" style={{ width: `${Math.min(100, (c / p) * 100)}%` }} /><span className="flex-1 bg-good" /></>}
        </div>
        <p className="mt-2 text-sm text-soft">
          {!ready ? "Enter both prices to see the profit" : gain >= 0
            ? <>Estimated profit <span className="text-lg font-medium text-good">{rupees(gain)}</span>, {pct}% of the selling price</>
            : <>This sells at a loss of <span className="text-lg font-medium text-bad">{rupees(-gain)}</span></>}
        </p>
        <p className="mt-1 text-[13px] text-mute">Before gateway fees, refunds and tax. Only admins see this.</p>
      </div>
    </div>
  );
}
