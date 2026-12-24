"use client";

import Image from "next/image";
import { useRef, useState } from "react";

export function Gallery({ shots, title }: { shots: { id: string; width: number; height: number }[]; title: string }) {
  const strip = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const go = (i: number) => strip.current?.scrollTo({ left: i * strip.current.clientWidth, behavior: "smooth" });
  return (
    <div role="group" aria-label="Screenshots">
      <div
        ref={strip}
        tabIndex={0}
        aria-label="Scroll sideways for more screenshots"
        onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="flex snap-x snap-mandatory overflow-x-auto rounded-xl border border-line bg-deep [scrollbar-width:none]"
      >
        {shots.map((s, i) => (
          <a key={s.id} href={`/img/${s.id}`} target="_blank" className="relative aspect-video w-full shrink-0 snap-center">
            <Image src={`/img/${s.id}`} alt={`${title}, screenshot ${i + 1} of ${shots.length}`} fill sizes="(min-width:1024px) 800px, 100vw" className="object-contain" priority={i === 0} />
          </a>
        ))}
      </div>
      {shots.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {shots.map((s, i) => (
            <button key={s.id} onClick={() => go(i)} aria-label={`Show screenshot ${i + 1}`} aria-current={i === at} className={`relative h-12 w-20 shrink-0 overflow-hidden rounded-md border ${i === at ? "border-ink" : "border-line opacity-60 hover:opacity-100"}`}>
              <Image src={`/img/${s.id}`} alt="" fill sizes="80px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
