"use client";

import { Expand, X } from "lucide-react";
import Image from "next/image";
import { useRef, useState } from "react";

type Shot = { id: string; width: number; height: number };

/** Swipeable screenshots. Tapping one opens it full screen, where it can be pinch zoomed. */
export function Gallery({ shots, title }: { shots: Shot[]; title: string }) {
  const strip = useRef<HTMLDivElement>(null);
  const full = useRef<HTMLDialogElement>(null);
  const [at, setAt] = useState(0);
  const go = (i: number) => strip.current?.scrollTo({ left: i * strip.current.clientWidth, behavior: "smooth" });
  const alt = (i: number) => `${title}, screenshot ${i + 1} of ${shots.length}`;
  return (
    <div role="group" aria-label="Screenshots">
      <div className="relative">
        <div ref={strip} onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))} className="no-bar flex snap-x snap-mandatory overflow-x-auto rounded-xl border border-line bg-deep">
          {shots.map((s, i) => (
            <button key={s.id} type="button" aria-label={`Open screenshot ${i + 1} full screen`} onClick={() => { full.current?.showModal(); full.current?.querySelector(`[data-i="${i}"]`)?.scrollIntoView({ behavior: "instant" }); }} className="relative aspect-video w-full shrink-0 snap-center">
              <Image src={`/img/${s.id}`} alt={alt(i)} fill sizes="(min-width:1024px) 800px, 100vw" className="object-contain" priority={i === 0} />
            </button>
          ))}
        </div>
        <span aria-hidden="true" className="pointer-events-none absolute right-2 bottom-2 flex items-center gap-2 rounded-md bg-deep/85 px-2 py-1 text-xs"><Expand size={12} strokeWidth={1.5} />{at + 1} of {shots.length}</span>
      </div>
      {shots.length > 1 && (
        <div className="no-bar mt-3 flex gap-2 overflow-x-auto pb-1">
          {shots.map((s, i) => (
            <button key={s.id} type="button" onClick={() => go(i)} aria-label={`Show screenshot ${i + 1}`} aria-current={i === at} className={`relative h-12 w-20 shrink-0 overflow-hidden rounded-md border transition-[opacity,border-color] ${i === at ? "border-ink" : "border-line opacity-55 hover:opacity-100"}`}>
              <Image src={`/img/${s.id}`} alt="" fill sizes="80px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
      <dialog ref={full} aria-label="Screenshots, full screen" className="m-0 h-dvh max-h-none w-screen max-w-none bg-deep">
        <div className="no-bar flex h-full snap-x snap-mandatory overflow-x-auto">
          {shots.map((s, i) => <div key={s.id} data-i={i} className="relative h-full w-screen shrink-0 snap-center"><Image src={`/img/${s.id}`} alt={alt(i)} fill sizes="100vw" className="object-contain" loading="lazy" /></div>)}
        </div>
        <form method="dialog"><button aria-label="Close" className="btn-side fixed top-[calc(0.75rem+env(safe-area-inset-top))] right-3 size-11 px-0"><X size={18} strokeWidth={1.5} /></button></form>
      </dialog>
    </div>
  );
}
