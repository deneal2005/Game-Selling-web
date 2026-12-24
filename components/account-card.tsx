import Image from "next/image";
import Link from "next/link";
import { ViewTransition } from "react";
import type { Card } from "@/lib/catalog";
import { emiPlan, rupees } from "@/lib/money";
import { LinkPending } from "./link-pending";
import { Mosaic, TierBar } from "./mosaic";

export const STATUS_LABEL = { available: "Available", reserved: "On hold for another buyer", sold: "Sold", unavailable: "Unavailable" } as const;

/** `morph` lets the art travel to the account page. An account may only do that once per page. */
export function AccountCard({ a, priority, emi, morph }: { a: Card; priority?: boolean; emi?: boolean; morph?: boolean }) {
  const skins = [...new Set([...a.rareSkins, ...a.heroSkins])];
  const art = a.cover
    ? <Image src={`/img/${a.cover}`} alt={`Screenshot of ${a.title}`} fill sizes="(min-width:1024px) 300px, (min-width:640px) 45vw, 70vw" className="object-cover" priority={priority} />
    : <div className="absolute inset-0 grid place-items-center p-2"><Mosaic tiers={a.tiers} total={a.totalSkins} className="max-h-full w-full" /></div>;
  return (
    <article className="card group relative flex flex-col overflow-hidden h-full transition-[border-color,transform] active:scale-[0.985] hover:border-edge">
      <div className="tray aspect-[16/10] bg-deep">
        {morph ? <ViewTransition name={`art-${a.id}`} share="art" default="none">{art}</ViewTransition> : art}
        <div className="lamp card-lamp" aria-hidden="true" />
        {a.status !== "available" && <span className="absolute inset-0 grid place-items-center bg-deep/80 text-sm">{STATUS_LABEL[a.status]}</span>}
      </div>
      <div className="flex flex-1 flex-col gap-2.5 p-3 sm:gap-3 sm:p-4">
        {a.cover && <TierBar tiers={a.tiers} total={a.totalSkins} />}
        <div>
          <h3 className="line-clamp-2 text-sm leading-5 sm:text-[15px]"><Link href={`/accounts/${a.slug}`} transitionTypes={["deeper"]} className="after:absolute after:inset-0 after:rounded-xl">{a.title}<LinkPending className="top-0" /></Link></h3>
          <p className="mt-1 text-[13px] leading-5 text-soft sm:text-sm">{a.rank}, {a.totalSkins} skins</p>
        </div>
        {skins.length > 0 && <p className="hidden text-[13px] leading-5 text-mute sm:line-clamp-2">{skins.slice(0, 3).join(", ")}{skins.length > 3 && ` and ${skins.length - 3} more listed`}</p>}
        <p className="mt-auto flex flex-wrap items-baseline justify-between gap-x-3 pt-1">
          <span className="text-lg font-medium sm:text-xl">{rupees(a.price)}</span>
          {emi && a.emiEnabled && <span className="hidden text-[13px] text-mute sm:inline">or {rupees(emiPlan(a.price, a.emiMonths, a.emiFeePercent).amounts.at(-1)!)} × {a.emiMonths}</span>}
        </p>
      </div>
    </article>
  );
}

/** Two across on phones. With `rail` it becomes a swipeable shelf there instead. */
export const CardGrid = ({ items, emi, priority, rail, morph = true }: { items: Card[]; emi?: boolean; priority?: boolean; rail?: boolean; morph?: boolean }) => (
  <div className={`${rail ? "rail sm:grid" : "grid grid-cols-2"} gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4`}>
    {items.map((a, i) => (
      <ViewTransition key={a.id} enter="card-in" exit="card-out" update="card-move" default="none">
        <div className={priority ? "" : "reveal"}><AccountCard a={a} emi={emi} morph={morph} priority={priority && i < 4} /></div>
      </ViewTransition>
    ))}
  </div>
);

export function Empty({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="card flex flex-col items-start gap-4 p-6 sm:p-8"><h2 className="text-xl">{title}</h2><div className="text-soft">{children}</div></div>;
}
