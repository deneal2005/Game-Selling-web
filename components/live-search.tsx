"use client";

import { Search } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useTransition } from "react";

const PAUSE = 300;

/** Searches after the typing stops, not on every key. The words live in the address, so back and share still work. */
export function LiveSearch({ q, label, className = "" }: { q: string; label: string; className?: string }) {
  const router = useRouter();
  const path = usePathname();
  const box = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [pending, start] = useTransition();
  // Follow the address when a filter is removed by link, but never overwrite what is being typed.
  useEffect(() => { if (box.current && document.activeElement !== box.current) box.current.value = q; }, [q]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const go = () => {
    clearTimeout(timer.current);
    const p = new URLSearchParams(window.location.search);
    const text = box.current!.value.trim();
    if (text === (p.get("q") ?? "")) return;
    if (text) p.set("q", text); else p.delete("q");
    p.delete("page");
    start(() => router.replace(p.size ? `${path}?${p}` : path, { scroll: false }));
  };
  return (
    <div className={`relative ${className}`} data-busy={pending}>
      <Search size={17} strokeWidth={1.75} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-mute" />
      <input
        ref={box} type="search" name="q" defaultValue={q} aria-label={label} placeholder="Hero, skin or rank" enterKeyHint="search" autoComplete="off" className="field pl-10"
        onInput={() => { clearTimeout(timer.current); timer.current = setTimeout(go, PAUSE); }}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); go(); e.currentTarget.blur(); } }}
      />
    </div>
  );
}
