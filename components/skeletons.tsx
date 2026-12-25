"use client";

import Image from "next/image";
import { useParams } from "next/navigation";
import { ViewTransition } from "react";
import { rupees } from "@/lib/money";
import { CARD_SIZES } from "./art";
import { lastSeen } from "./card-link";

const Bar = ({ className }: { className: string }) => <div className={`skel ${className}`} />;
const Page = ({ children, className = "wrap pt-8 lg:pt-12" }: { children: React.ReactNode; className?: string }) => <div className={className} role="status" aria-label="Loading">{children}</div>;

/** Same boxes as the real grid, so nothing moves when the cards arrive. */
export const GridSkeleton = () => (
  <Page>
    <Bar className="h-10 w-56 lg:h-14 lg:w-96" />
    <div className="mt-6 flex gap-2 overflow-hidden">{[64, 150, 96, 110, 100].map((w) => <div key={w} className="skel h-10 shrink-0 rounded-full!" style={{ width: w }} />)}</div>
    <div className="mt-6 lg:grid lg:grid-cols-[264px_1fr] lg:gap-10">
      <Bar className="h-12 lg:h-[520px] lg:rounded-2xl!" />
      <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-5 sm:gap-y-9 md:grid-cols-3 xl:grid-cols-4 lg:mt-0">
        {Array.from({ length: 8 }, (_, i) => <div key={i}><Bar className="aspect-[4/5] rounded-2xl!" /><Bar className="mt-3 h-4 w-11/12" /><Bar className="mt-2 h-4 w-2/3" /><Bar className="mt-3 h-6 w-24" /></div>)}
      </div>
    </div>
  </Page>
);

export const RowsSkeleton = () => (
  <Page className="wrap max-w-4xl pt-8 lg:pt-12">
    <Bar className="h-10 w-48" />
    <div className="card mt-6 divide-y divide-line">{[0, 1, 2].map((i) => <div key={i} className="flex items-center gap-4 p-4"><Bar className="h-20 w-16 shrink-0" /><div className="flex-1"><Bar className="h-4 w-3/4" /><Bar className="mt-2 h-4 w-1/3" /></div><Bar className="h-5 w-16" /></div>)}</div>
  </Page>
);

/** Opens with the picture, title and price from the card that was pressed. Asking for the size the card used means the picture is already here. */
export function AccountSkeleton() {
  const seen = lastSeen(String(useParams().slug));
  return (
    <Page className="hero stage-page">
      <div className="wrap stage-grid">
        {seen?.shape
          ? <ViewTransition name={`art-${seen.id}`} share="art" default="none"><div className="stage-shots"><div className="shots relative" style={{ "--shape": seen.shape } as React.CSSProperties}><Image src={seen.src} alt="" fill sizes={CARD_SIZES} className="object-contain" /></div></div></ViewTransition>
          : <div className="stage">{seen && <ViewTransition name={`art-${seen.id}`} share="art" default="none"><Image src={seen.src} alt="" fill sizes={CARD_SIZES} className="stage-art" /></ViewTransition>}</div>}
        <div className="stage-buy">
          {seen ? <><h1 className="display text-[34px] lg:text-[44px]">{seen.title}</h1><p className="mt-3 text-soft">{seen.line}</p><p className="mt-6 text-[34px] leading-none font-semibold">{rupees(seen.price)}</p></> : <><Bar className="h-9 w-11/12" /><Bar className="mt-3 h-9 w-2/3" /><Bar className="mt-6 h-9 w-32" /></>}
          <Bar className="mt-8 h-12 w-full" /><Bar className="mt-3 h-12 w-full" />
        </div>
      </div>
    </Page>
  );
}
