"use client";

import { ChevronLeft, ChevronRight, X, ZoomIn } from "lucide-react";
import Image from "next/image";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { shotSrc } from "@/components/art";

type Shot = { id: string; width: number; height: number };
const at = (el: HTMLElement) => Math.round(el.scrollLeft / el.clientWidth);
const jump = (el: HTMLElement | null, i: number, behavior: ScrollBehavior = "smooth") => el?.scrollTo({ left: i * el.clientWidth, behavior });

/** One picture in the full screen viewer. A tap zooms to the spot that was tapped, then it scrolls in every direction. */
function Zoomable({ s, alt, near, setNear }: { s: Shot; alt: string; near: boolean; setNear: (on: boolean) => void }) {
  const fit = `min(100vw, 100dvh * ${s.width / s.height})`;
  function toggle(e: React.MouseEvent<HTMLButtonElement>) {
    const img = e.currentTarget, box = img.parentElement!, from = img.getBoundingClientRect();
    // A key press has no position, so it zooms to the top, where the profile is.
    const [cx, cy] = e.detail ? [e.clientX, e.clientY] : [from.left + from.width / 2, from.top];
    const [px, py] = [(cx - from.left) / from.width, (cy - from.top) / from.height];
    flushSync(() => setNear(!near));
    let to = img.getBoundingClientRect();
    box.scrollBy({ left: to.left + px * to.width - cx, top: to.top + py * to.height - cy, behavior: "instant" });
    to = img.getBoundingClientRect();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    img.animate([{ transformOrigin: "0 0", transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width})` }, { transformOrigin: "0 0", transform: "none" }], { duration: 340, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
  }
  return (
    <div className={`no-bar flex h-full w-screen shrink-0 snap-center ${near ? "overflow-auto overscroll-contain" : "overflow-hidden"}`}>
      <button type="button" onClick={toggle} aria-label={near ? "Zoom out" : "Zoom in"} className={`m-auto shrink-0 ${near ? "cursor-zoom-out" : "cursor-zoom-in"}`} style={{ width: near ? `max(${fit} * 2, min(${fit} * 3, ${s.width}px))` : fit }}>
        <Image src={shotSrc(s.id)} alt={alt} width={s.width} height={s.height} unoptimized loading="lazy" className="h-auto w-full" />
      </button>
    </div>
  );
}

/** Swipeable pictures. Sellers mostly send tall collages, so the frame takes the shape of the tallest one. */
export function Gallery({ shots, title }: { shots: Shot[]; title: string }) {
  const strip = useRef<HTMLDivElement>(null);
  const full = useRef<HTMLDialogElement>(null);
  const reel = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(0);
  const [near, setNear] = useState(false);
  const alt = (i: number) => `${title}, picture ${i + 1} of ${shots.length}`;
  const shape = Math.max(0.6, Math.min(...shots.map((s) => s.width / s.height)));
  const many = shots.length > 1;
  const step = (by: number) => { setNear(false); jump(reel.current, now + by); };
  return (
    <div role="group" aria-label="Pictures of the account">
      <div className="relative">
        <div ref={strip} onScroll={(e) => setNow(at(e.currentTarget))} className="shots no-bar" style={{ "--shape": shape } as React.CSSProperties}>
          {shots.map((s, i) => (
            <button key={s.id} type="button" aria-label={`Open picture ${i + 1} full screen`} onClick={() => { full.current?.showModal(); jump(reel.current, i, "instant"); }} className="relative h-full w-full shrink-0 cursor-zoom-in snap-center overflow-hidden">
              <Image src={shotSrc(s.id)} alt="" fill sizes="64px" className="shot-glow" />
              <Image src={shotSrc(s.id)} alt={alt(i)} fill sizes={`(min-width:1024px) ${s.width > s.height ? 860 : 620}px, 100vw`} className="object-contain" preload={i === 0} fetchPriority={i === 0 ? "high" : undefined} />
            </button>
          ))}
        </div>
        <span aria-hidden="true" className="chip pointer-events-none absolute right-3 bottom-3"><ZoomIn size={14} strokeWidth={1.75} />{many ? `${now + 1} of ${shots.length}` : "Zoom"}</span>
      </div>
      {many && (
        <div className="no-bar mt-3 flex gap-2 overflow-x-auto px-4 pb-1 sm:px-6 lg:px-0">
          {shots.map((s, i) => (
            <button key={s.id} type="button" onClick={() => jump(strip.current, i)} aria-label={`Show picture ${i + 1}`} aria-current={i === now} style={{ aspectRatio: `${s.width} / ${s.height}` }} className={`relative h-16 shrink-0 lg:h-20 overflow-hidden rounded-lg border-2 transition-[opacity,border-color] ${i === now ? "border-gold" : "border-transparent opacity-55 hover:opacity-100"}`}>
              <Image src={shotSrc(s.id)} alt="" fill sizes="180px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
      <p className="mt-3 px-4 text-[13px] text-mute sm:px-6 lg:px-0">We blur the player&rsquo;s name and ID to keep the account private.</p>
      <dialog ref={full} aria-label="Pictures, full screen" onClose={() => { setNear(false); jump(strip.current, now, "instant"); }} onKeyDown={(e) => { const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (by && !near) { e.preventDefault(); step(by); } }} className="m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-deep">
        <div ref={reel} onScroll={(e) => { if (e.target === e.currentTarget) setNow(at(e.currentTarget)); }} className={`no-bar flex h-full snap-x snap-mandatory ${near ? "overflow-hidden" : "overflow-x-auto"}`}>
          {shots.map((s, i) => <Zoomable key={s.id} s={s} alt={alt(i)} near={near && i === now} setNear={setNear} />)}
        </div>
        {many && <>
          <button type="button" onClick={() => step(-1)} disabled={now === 0} aria-label="Previous picture" className="btn-glass fixed top-1/2 left-4 size-12 -translate-y-1/2 rounded-full! px-0! disabled:opacity-0! max-lg:hidden"><ChevronLeft size={22} strokeWidth={1.75} /></button>
          <button type="button" onClick={() => step(1)} disabled={now === shots.length - 1} aria-label="Next picture" className="btn-glass fixed top-1/2 right-4 size-12 -translate-y-1/2 rounded-full! px-0! disabled:opacity-0! max-lg:hidden"><ChevronRight size={22} strokeWidth={1.75} /></button>
        </>}
        <button type="button" onClick={() => full.current?.close()} aria-label="Close" className="btn-side fixed top-[calc(0.75rem+env(safe-area-inset-top))] right-3 size-11 px-0"><X size={18} strokeWidth={1.5} /></button>
      </dialog>
    </div>
  );
}
