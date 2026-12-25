import Image from "next/image";
import { relic, TIERS, tierRows, tierSummary, topTier, type TierCounts } from "@/lib/tiers";

export const CARD_SIZES = "(min-width:1280px) 300px, (min-width:640px) 45vw, 50vw";
type Shown = { slug: string; title: string; cover?: string | null; wide?: string[] | null; tiers: TierCounts };
export const shotSrc = (id: string) => `${process.env.BASE ?? ""}/img/${id}.webp`;
export const artSrc = (a: Shown) => (a.cover ? shotSrc(a.cover) : relic(a));

/** Wide screenshots, whole and stacked, over a soft copy of the first one. */
const Stack = ({ ids, title, sizes, priority, top }: { ids: string[]; title: string; sizes: string; priority?: boolean; top?: boolean }) => (
  <div className="absolute inset-0 overflow-hidden bg-deep">
    <Image src={shotSrc(ids[0])} alt="" fill sizes="64px" className="shot-glow" />
    <div className={`absolute inset-0 flex flex-col gap-1 ${top ? "" : "justify-center"}`}>
      {ids.map((id, i) => <span key={id} className="relative block aspect-video"><Image src={shotSrc(id)} alt={i ? "" : `Screenshot of ${title}`} fill sizes={sizes} preload={priority && !i} className="object-cover" /></span>)}
    </div>
  </div>
);

/** A screenshot if there is one, otherwise the relic for the account. Fills its box. */
export const Art = ({ a, sizes, priority, top, className = "" }: { a: Shown; sizes: string; priority?: boolean; top?: boolean; className?: string }) => a.wide ? <Stack ids={a.wide} title={a.title} sizes={sizes} priority={priority} top={top} /> : (
  <Image src={artSrc(a)} alt={a.cover ? `Screenshot of ${a.title}` : ""} fill sizes={sizes} preload={priority} className={`object-cover ${a.cover ? "object-top" : ""} ${className}`} />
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
