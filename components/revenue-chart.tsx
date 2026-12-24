"use client";

import { useState, type CSSProperties } from "react";
import { rupees } from "@/lib/money";

const short = (n: number) => (n >= 1e5 ? `₹${+(n / 1e5).toFixed(1)}L` : n >= 1000 ? `₹${+(n / 1000).toFixed(1)}k` : `₹${n}`);
function niceMax(n: number) {
  const p = 10 ** Math.floor(Math.log10(Math.max(n, 1000)));
  return [1, 2, 4, 5, 10].map((k) => k * p).find((v) => v >= n)!;
}
const label = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });

/** Bars per day. The pointed-at day, or today, is bright and the rest stay neutral. */
export function RevenueChart({ data }: { data: { day: string; amount: number }[] }) {
  const [at, setAt] = useState<number | null>(null);
  const max = niceMax(Math.max(...data.map((d) => d.amount)));
  const on = at ?? data.length - 1;
  const step = Math.ceil(data.length / 6);
  return (
    <figure>
      <figcaption className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-sm text-soft">Money received per day, last {data.length} days</span>
        <span aria-live="polite" className="text-sm"><span className="font-medium">{rupees(data[on].amount)}</span> <span className="text-mute">{label(data[on].day)}</span></span>
      </figcaption>
      <div className="mt-5 grid grid-cols-[auto_1fr] gap-x-3" onPointerLeave={() => setAt(null)}>
        <div className="flex h-64 flex-col justify-between text-right text-xs leading-none text-mute" aria-hidden="true">{[1, 0.5, 0].map((k) => <span key={k}>{short(max * k)}</span>)}</div>
        <div className="relative h-64">
          {[0, 50, 100].map((t) => <span key={t} aria-hidden="true" className="absolute inset-x-0 border-t border-line" style={{ top: `${t}%` }} />)}
          <div className="absolute inset-0 flex items-stretch">
            {data.map((d, i) => (
              <button key={d.day} type="button" aria-label={`${label(d.day)}: ${rupees(d.amount)}`} onPointerEnter={() => setAt(i)} onFocus={() => setAt(i)} onBlur={() => setAt(null)} className="flex min-w-0 flex-1 cursor-default items-end px-px focus-visible:outline-offset-0">
                <span className={`grow-bar mx-auto w-full max-w-6 rounded-t transition-colors ${i === on ? "bg-gold" : "bg-gold/55"}`} style={{ "--i": i, height: `${(d.amount / max) * 100}%`, minHeight: d.amount ? 2 : 0 } as CSSProperties} />
              </button>
            ))}
          </div>
        </div>
        <span />
        <div className="mt-2 flex text-xs text-mute" aria-hidden="true">{data.map((d, i) => <span key={d.day} className="min-w-0 flex-1 overflow-visible whitespace-nowrap">{i % step === 0 && label(d.day)}</span>)}</div>
      </div>
      <details className="mt-4 text-sm"><summary className="inline-block text-mute hover:text-ink">Show as a table</summary>
        <div className="mt-2 max-h-64 overflow-y-auto"><table className="tbl"><thead><tr><th scope="col">Day</th><th scope="col" className="text-right">Received</th></tr></thead><tbody>{data.map((d) => <tr key={d.day}><td>{label(d.day)}</td><td className="text-right">{rupees(d.amount)}</td></tr>)}</tbody></table></div>
      </details>
    </figure>
  );
}
