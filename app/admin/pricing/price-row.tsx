"use client";

import Link from "next/link";
import { useState } from "react";
import { ActionForm, Submit } from "@/components/form";
import { marginPercent, profit, rupees } from "@/lib/money";
import { changePrice } from "../actions";

export function PriceRow({ id, title, price, cost, stock }: { id: string; title: string; price: number; cost: number; stock: string }) {
  const [now, setNow] = useState(String(price));
  const gain = profit(cost, Number(now));
  return (
    <li className="flex flex-wrap items-center gap-x-6 gap-y-3 p-4 text-sm">
      <div className="min-w-0 flex-1 basis-64"><Link href={`/admin/inventory/${id}`} className="hover:underline hover:underline-offset-4">{title}</Link><p className="text-mute">{stock}, cost {rupees(cost)}</p></div>
      <p className={`w-40 ${gain < 0 ? "text-bad" : "text-good"}`}>{rupees(gain)} <span className="text-mute">{marginPercent(cost, Number(now))}%</span></p>
      <ActionForm action={changePrice} className="flex flex-wrap items-center gap-2">
        <input type="hidden" name="id" value={id} />
        <input name="price" type="number" inputMode="numeric" min={1} step={1} required value={now} onChange={(e) => setNow(e.target.value)} aria-label={`Selling price of ${title}`} className="field h-9 w-32" />
        <Submit className="btn-side btn-sm" disabled={Number(now) === price}>Save</Submit>
      </ActionForm>
    </li>
  );
}
