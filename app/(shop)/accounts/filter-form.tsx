"use client";

import { SlidersHorizontal, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type PointerEvent, type ReactNode } from "react";

function follow(form: HTMLFormElement, p: URLSearchParams) {
  for (const f of form.elements) {
    if (f instanceof HTMLSelectElement) f.value = p.get(f.name) ?? f.options[0].value;
    else if (!(f instanceof HTMLInputElement) || f === document.activeElement || f.type === "hidden") continue;
    else if (f.type === "checkbox" || f.type === "radio") f.checked = f.value ? p.getAll(f.name).includes(f.value) : !p.get(f.name);
    else f.value = f.name === "skin" ? "" : (p.get(f.name) ?? "");
  }
}

/**
 * A plain GET form, so filters live in the address and work without scripts.
 * From lg up it is a sidebar. On phones it is a bottom sheet with a sticky trigger, and can be dragged shut.
 */
export function FilterForm({ action, count, query, quick, children }: { action: string; count: number; query: string; quick: ReactNode; children: ReactNode }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const sheet = useRef<HTMLFormElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const from = useRef(0);
  const followed = useRef(query);

  useEffect(() => {
    if (!open) return;
    sheet.current?.querySelector<HTMLElement>("[data-close]")?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", key);
    const back = trigger.current;
    return () => { window.removeEventListener("keydown", key); back?.focus({ preventScroll: true }); };
  }, [open]);

  // When a filter is removed by link, put the fields back in step with the address.
  useEffect(() => {
    // Not on arrival, or it would undo a filter that was picked while the page was still loading.
    if (followed.current !== query) follow(document.getElementById("filters") as HTMLFormElement, new URLSearchParams(query));
    followed.current = query;
  }, [query]);

  const drag = {
    onPointerDown: (e: PointerEvent) => { from.current = e.clientY; e.currentTarget.setPointerCapture(e.pointerId); sheet.current!.dataset.dragging = "true"; },
    onPointerMove: (e: PointerEvent) => { if (sheet.current?.dataset.dragging) sheet.current.style.setProperty("--drag", `${Math.max(0, e.clientY - from.current)}px`); },
    onPointerUp: (e: PointerEvent) => { delete sheet.current!.dataset.dragging; sheet.current!.style.removeProperty("--drag"); if (e.clientY - from.current > 90) setOpen(false); },
    onPointerCancel: () => { delete sheet.current!.dataset.dragging; sheet.current!.style.removeProperty("--drag"); },
  };

  return (
    <>
      <div className="sticky top-14 z-20 -mx-4 mt-4 border-b border-line bg-page/90 px-4 py-2 backdrop-blur-lg sm:-mx-6 sm:px-6 lg:hidden">
        <div className="flex gap-2">
          <div className="min-w-0 flex-1">{quick}</div>
          <button ref={trigger} type="button" className="btn-side" aria-expanded={open} aria-controls="filters" onClick={() => setOpen(true)}>
            <SlidersHorizontal size={16} strokeWidth={1.5} aria-hidden="true" />Filter{count > 0 && <span key={count} className="pop grid h-5 min-w-5 place-items-center rounded-full bg-gold px-1 text-xs text-deep">{count}</span>}
          </button>
        </div>
      </div>
      <div className="scrim lg:hidden" data-open={open} onClick={() => setOpen(false)} />
      <form
        ref={sheet} id="filters" action={action} data-open={open} data-busy={pending} aria-label="Filters"
        onChange={(e) => { if (/^(checkbox|radio|select-one)$/.test((e.target as unknown as HTMLInputElement).type) && window.matchMedia("(min-width:1024px)").matches) e.currentTarget.requestSubmit(); }}
        onSubmit={(e) => {
          e.preventDefault();
          const p = new URLSearchParams();
          for (const [k, v] of new FormData(e.currentTarget)) if (typeof v === "string" && v.trim() && !(k === "sort" && v === "new")) p.append(k, v.trim());
          setOpen(false);
          start(() => router.push(p.size ? `${action}?${p}` : action, { scroll: false }));
        }}
        className="sheet lg:rounded-2xl lg:border lg:border-line lg:bg-card lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:self-start lg:overflow-y-auto"
      >
        <div {...drag} className="sticky top-0 z-10 touch-none bg-card px-4 pt-2 pb-3 lg:hidden">
          <span className="mx-auto block h-1 w-10 rounded bg-edge" aria-hidden="true" />
          <div className="mt-2 flex items-center justify-between"><h2 className="text-lg">Filter accounts</h2>
            <button type="button" data-close onPointerDown={(e) => e.stopPropagation()} onClick={() => setOpen(false)} aria-label="Close filters" className="-mr-3 grid size-11 place-items-center text-soft"><X size={18} strokeWidth={1.5} /></button>
          </div>
        </div>
        <div className="px-4 lg:px-5 lg:pt-5">{children}</div>
        <div className="sticky bottom-0 border-t border-line bg-card px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:px-5"><button className="btn-main h-12 w-full lg:h-11" aria-busy={pending}>{pending ? "Searching" : "Show accounts"}</button></div>
      </form>
    </>
  );
}
