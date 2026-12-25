import { ViewTransition, type ReactNode } from "react";
import type { Card } from "@/lib/catalog";
import { emiPlan, rupees } from "@/lib/money";
import Image from "next/image";
import { relicSrc } from "@/lib/tiers";
import { Art, artSrc, CARD_SIZES, TierChip } from "./art";
import { CardLink } from "./card-link";

export const STATUS_LABEL = { available: "Available", reserved: "On hold for another buyer", sold: "Sold", unavailable: "Unavailable" } as const;

type Props = { a: Card; heart?: ReactNode; priority?: boolean; emi?: boolean; morph?: boolean };
export const brief = (a: Card) => ({ id: a.id, slug: a.slug, title: a.title, src: artSrc(a), line: `${a.rank}, ${a.totalSkins} skins`, price: a.price, shape: a.cover && (a.wide ? 16 / 9 : 0.73) });
/** With `morph` the art travels to the account page. An account may only do that once per page. */
const Travel = ({ a, morph, children }: { a: Card; morph?: boolean; children: ReactNode }) => (morph ? <ViewTransition name={`art-${a.id}`} share="art" default="none">{children}</ViewTransition> : children);

export function AccountCard({ a, heart, priority, emi, morph }: Props) {
  return (
    <article className="group relative flex h-full flex-col transition-transform active:scale-[0.985]">
      <div className="art aspect-[4/5] rounded-2xl">
        <Travel a={a} morph={morph}><Art a={a} priority={priority} sizes={CARD_SIZES} /></Travel>
        {a.status !== "available" && <span className="absolute inset-0 grid place-items-center bg-deep/80 p-4 text-center text-sm">{STATUS_LABEL[a.status]}</span>}
        <div className="absolute bottom-2.5 left-2.5 sm:bottom-3 sm:left-3"><TierChip tiers={a.tiers} /></div>
      </div>
      <h3 className="mt-3 line-clamp-2 text-[15px] leading-5 sm:text-base sm:leading-[22px]"><CardLink brief={brief(a)} className="after:absolute after:inset-0 after:rounded-2xl">{a.title}</CardLink></h3>
      <p className="mt-1 text-[13px] leading-5 text-mute sm:text-sm">{a.rank}, {a.totalSkins} skins</p>
      <p className="mt-auto flex flex-wrap items-baseline gap-x-3 pt-2">
        <span className="text-lg font-semibold sm:text-xl">{rupees(a.price)}</span>
        {emi && a.emiEnabled && <span className="hidden text-[13px] text-mute sm:inline">or {rupees(emiPlan(a.price, a.emiMonths, a.emiFeePercent).amounts.at(-1)!)} × {a.emiMonths}</span>}
      </p>
      {heart && <div className="absolute top-2 right-2">{heart}</div>}
    </article>
  );
}

/** Tall card for the featured rack. */
export function Poster({ a, heart, morph }: Props) {
  return (
    <article className="poster art group rounded-3xl">
      <Travel a={a} morph={morph}><Art a={a} top sizes="(min-width:1024px) 520px, (min-width:640px) 48vw, 78vw" /></Travel>
      <div className="shade" />
      <div className="absolute top-4 left-4"><TierChip tiers={a.tiers} /></div>
      <div className="absolute inset-x-5 bottom-5">
        <div className="poster-more max-lg:max-w-full"><h3 className="display text-[26px] lg:text-[34px]">{a.title}</h3><p className="mt-2.5 text-sm text-soft lg:text-base">{a.rank}, {a.totalSkins} skins</p></div>
        <p className="mt-3 text-xl font-semibold">{rupees(a.price)}</p>
      </div>
      <CardLink brief={brief(a)} className="absolute inset-0 rounded-3xl" />
      {heart && <div className="absolute top-3 right-3">{heart}</div>}
    </article>
  );
}

export function Empty({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="card overflow-hidden sm:grid sm:grid-cols-[1fr_300px] sm:items-center">
      <div className="relative h-52 sm:order-2 sm:h-full sm:min-h-72"><Image src={relicSrc("other", 1)} alt="" fill sizes="300px" className="object-cover [mask-image:linear-gradient(to_bottom,#000_50%,transparent)] sm:[mask-image:linear-gradient(to_left,#000_45%,transparent)]" /></div>
      <div className="p-6 max-sm:-mt-8 max-sm:relative sm:p-10"><h2 className="text-2xl lg:text-3xl">{title}</h2><div className="mt-3 text-soft">{children}</div></div>
    </div>
  );
}
