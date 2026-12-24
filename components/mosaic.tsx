import type { CSSProperties } from "react";
import { packMosaic, TIERS, type TierCounts } from "@/lib/tiers";

/** Shared shapes: one emerald-cut gem and a cut pattern for unit tiles. Render once per page. */
export function GemDefs() {
  const o = "M3 0H9L12 3V9L9 12H3L0 9V3Z"; // outer octagon
  const facets: [string, string, number][] = [
    ["M3 0H9L8 2.6H4Z", "#fff", 0.34], ["M0 3L3 0L4 2.6L2.6 4Z", "#fff", 0.2], ["M0 3L2.6 4V8L0 9Z", "#fff", 0.08],
    ["M9 0L12 3L9.4 4L8 2.6Z", "#fff", 0.1], ["M12 3V9L9.4 8V4Z", "#000", 0.16], ["M0 9L2.6 8L4 9.4L3 12Z", "#000", 0.16],
    ["M3 12L4 9.4H8L9 12Z", "#000", 0.32], ["M9 12L8 9.4L9.4 8L12 9Z", "#000", 0.4],
  ];
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true">
      <defs>
        <symbol id="gem" viewBox="0 0 12 12">
          <path d={o} fill="currentColor" />
          {facets.map(([d, fill, a]) => <path key={d} d={d} fill={fill} opacity={a} />)}
          <path d="M4 2.6H8L9.4 4L4 9.4L2.6 8V4Z" fill="#fff" opacity="0.1" />
        </symbol>
        <pattern id="cut" width="1" height="1" patternUnits="userSpaceOnUse">
          <path d="M.08 .08H.92L.72 .28H.28Z" fill="#fff" opacity=".26" />
          <path d="M.08 .08L.28 .28V.72L.08 .92Z" fill="#fff" opacity=".1" />
          <path d="M.92 .08V.92L.72 .72V.28Z" fill="#000" opacity=".16" />
          <path d="M.08 .92L.28 .72H.72L.92 .92Z" fill="#000" opacity=".32" />
          <path d="M0 0H1V.08H0ZM0 .92H1V1H0ZM0 0H.08V1H0ZM.92 0H1V1H.92Z" fill="var(--color-deep)" />
          <path d="M0 0H.36L0 .36ZM1 0V.36L.64 0ZM0 1V.64L.36 1ZM1 1H.64L1 .64Z" fill="var(--color-deep)" />
        </pattern>
      </defs>
    </svg>
  );
}

export function tierSummary(tiers: TierCounts, total: number) {
  const parts = TIERS.flatMap((t) => (tiers[t.key] ? [`${tiers[t.key]} ${t.label}`] : []));
  return `${total} skins${parts.length ? `: ${parts.join(", ")}` : ""}`;
}

/** One tile per skin on the account, rarest first. Rarer skins get bigger stones. */
export function Mosaic({ tiers, total, aspect = 1.6, className = "", setIn }: { tiers: TierCounts; total: number; aspect?: number; className?: string; setIn?: boolean }) {
  const { cols, rows, gems, runs } = packMosaic(tiers, total, aspect);
  const keys = [...TIERS.map((t) => t.key), "other" as const];
  return (
    <svg viewBox={`-0.4 -0.4 ${cols + 0.8} ${rows + 0.8}`} preserveAspectRatio="xMidYMin meet" className={`bg-deep ${setIn ? "set-in" : ""} ${className}`} role="img" aria-label={tierSummary(tiers, total)}>
      {keys.map((k) => {
        const big = gems.filter((g) => g.tier === k);
        // The cut covers the whole cell, wider than the colour, so no colour shows along the edges.
        const run = (pad: number) => runs.filter((r) => r.tier === k).map((r) => `M${r.x + pad} ${r.y + pad}h${r.w - 2 * pad}v${1 - 2 * pad}h${2 * pad - r.w}z`).join("");
        const d = run(0.1);
        if (!big.length && !d) return null;
        return (
          <g key={k} data-tile={k} style={{ color: `var(--color-${k})` }}>
            {big.map((g) => <use key={`${g.x}-${g.y}`} style={setIn ? ({ "--i": Math.min(gems.indexOf(g), 20) } as CSSProperties) : undefined} href="#gem" x={g.x + 0.08} y={g.y + 0.08} width={g.size - 0.16} height={g.size - 0.16} />)}
            {d && <><path d={d} fill="currentColor" /><path d={run(0)} fill="url(#cut)" /></>}
          </g>
        );
      })}
    </svg>
  );
}

/** The same split as a thin bar, for cards that show a screenshot. */
export function TierBar({ tiers, total }: { tiers: TierCounts; total: number }) {
  const known = TIERS.filter((t) => tiers[t.key]);
  if (!known.length) return null;
  const rest = total - known.reduce((s, t) => s + tiers[t.key]!, 0);
  return (
    <div className="flex h-1.5 gap-0.5" role="img" aria-label={tierSummary(tiers, total)}>
      {known.map((t) => <span key={t.key} className="min-w-1 rounded-[2px]" style={{ flexGrow: tiers[t.key], background: `var(--color-${t.key})` }} />)}
      {rest > 0 && <span className="rounded-[2px] bg-other" style={{ flexGrow: rest }} />}
    </div>
  );
}

export function TierLegend({ tiers, total, className = "" }: { tiers: TierCounts; total: number; className?: string }) {
  const known = TIERS.filter((t) => tiers[t.key]);
  const rest = total - known.reduce((s, t) => s + tiers[t.key]!, 0);
  const rows = [...known.map((t) => ({ key: t.key as string, label: t.label, n: tiers[t.key]! })), ...(rest > 0 ? [{ key: "other", label: known.length ? "Other" : "Tier not listed", n: rest }] : [])];
  return (
    <ul className={`flex flex-wrap gap-x-5 gap-y-1 text-sm ${className}`}>
      {rows.map((r) => (
        <li key={r.key} data-pick={r.key} tabIndex={0} className="flex min-h-8 items-center gap-2 rounded text-soft">
          <svg className="size-3.5" aria-hidden="true" style={{ color: `var(--color-${r.key})` }}><use href="#gem" /></svg>
          {r.label} <span className="text-ink">{r.n}</span>
        </li>
      ))}
    </ul>
  );
}

/** Number that counts up on load. */
export const CountUp = ({ to }: { to: number }) => <><span className="sr-only">{to}</span><span aria-hidden="true" className="count" style={{ "--to": to } as CSSProperties} /></>;
