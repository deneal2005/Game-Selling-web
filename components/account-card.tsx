import Image from "next/image";
import Link from "next/link";
import type { Card } from "@/lib/catalog";
import { emiPlan, rupees } from "@/lib/money";
import { Mosaic, TierBar } from "./mosaic";

export const STATUS_LABEL = { available: "Available", reserved: "On hold for another buyer", sold: "Sold", unavailable: "Unavailable" } as const;

export function AccountCard({ a, priority, emi }: { a: Card; priority?: boolean; emi?: boolean }) {
  const skins = [...new Set([...a.rareSkins, ...a.heroSkins])];
  return (
    <article className="card group relative flex flex-col overflow-hidden transition-colors hover:border-edge">
      <div className="relative aspect-[16/10] bg-deep">
        {a.cover ? (
          <Image src={`/img/${a.cover}`} alt={`Screenshot of ${a.title}`} fill sizes="(min-width:1024px) 300px, (min-width:640px) 45vw, 92vw" className="object-cover" priority={priority} />
        ) : (
          <Mosaic tiers={a.tiers} total={a.totalSkins} className="absolute inset-0 size-full p-2" />
        )}
        {a.status !== "available" && <span className="absolute inset-0 grid place-items-center bg-deep/80 text-sm">{STATUS_LABEL[a.status]}</span>}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        {a.cover && <TierBar tiers={a.tiers} total={a.totalSkins} />}
        <div>
          <h3 className="line-clamp-2 leading-5"><Link href={`/accounts/${a.slug}`} className="after:absolute after:inset-0 after:rounded-xl">{a.title}</Link></h3>
          <p className="mt-1.5 text-sm text-soft">{a.rank}, {a.totalSkins} skins</p>
        </div>
        {skins.length > 0 && <p className="line-clamp-2 text-[13px] leading-5 text-mute">{skins.slice(0, 3).join(", ")}{skins.length > 3 && ` and ${skins.length - 3} more listed`}</p>}
        <p className="mt-auto flex flex-wrap items-baseline justify-between gap-x-3 pt-1">
          <span className="text-xl font-medium">{rupees(a.price)}</span>
          {emi && a.emiEnabled && <span className="text-[13px] text-mute">or {rupees(emiPlan(a.price, a.emiMonths, a.emiFeePercent).amounts.at(-1)!)} × {a.emiMonths}</span>}
        </p>
      </div>
    </article>
  );
}

export const CardGrid = ({ items, emi, priority }: { items: Card[]; emi?: boolean; priority?: boolean }) => (
  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{items.map((a, i) => <AccountCard key={a.id} a={a} emi={emi} priority={priority && i < 2} />)}</div>
);

export function Empty({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="card flex flex-col items-start gap-4 p-6 sm:p-8"><h2 className="text-xl">{title}</h2><div className="text-soft">{children}</div></div>;
}
