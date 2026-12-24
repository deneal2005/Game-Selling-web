import Image from "next/image";
import { relic, TIERS, tierRows, tierSummary, topTier, type TierCounts } from "@/lib/tiers";

type Shown = { slug: string; title: string; cover?: string | null; tiers: TierCounts };
export const artSrc = (a: Shown) => (a.cover ? `/img/${a.cover}` : relic(a));

/** A screenshot if there is one, otherwise the relic for the account. Fills its box. */
export const Art = ({ a, sizes, priority, className = "" }: { a: Shown; sizes: string; priority?: boolean; className?: string }) => (
  <Image src={artSrc(a)} alt={a.cover ? `Screenshot of ${a.title}` : ""} fill sizes={sizes} priority={priority} className={`object-cover ${className}`} />
);

export const Stone = ({ tier, className = "size-2" }: { tier: string; className?: string }) => <span aria-hidden="true" className={`shrink-0 rotate-45 rounded-[2px] ${className}`} style={{ background: `var(--color-${tier})` }} />;

export function TierChip({ tiers }: { tiers: TierCounts }) {
  const top = TIERS.find((t) => t.key === topTier(tiers));
  return top ? <span className="chip"><Stone tier={top.key} />{tiers[top.key]} {top.label}</span> : null;
}

/** How the skins divide by rarity: one bar, and the same numbers in words. */
export function TierSplit({ tiers, total }: { tiers: TierCounts; total: number }) {
  const rows = tierRows(tiers, total);
  return (
    <div>
      <div className="flex h-3 gap-0.5" role="img" aria-label={tierSummary(tiers, total)}>
        {rows.map((r) => <span key={r.key} className="min-w-1.5 first:rounded-l last:rounded-r" style={{ flexGrow: r.n, background: `var(--color-${r.key})` }} />)}
      </div>
      <ul className="mt-5 grid grid-cols-3 gap-x-4 gap-y-5 sm:grid-cols-6">
        {rows.map((r) => (
          <li key={r.key}>
            <span className="block text-2xl leading-none font-semibold lg:text-[28px]" style={{ fontStretch: "118%" }}>{r.n}</span>
            <span className="mt-2 flex items-center gap-2 text-[13px] leading-4 text-soft"><Stone tier={r.key} />{r.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
