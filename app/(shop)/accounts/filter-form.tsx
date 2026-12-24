"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";

/** A plain GET form, so filters live in the address and work without scripts. Collapsed behind a button on phones. */
export function FilterForm({ action, count, icon, children }: { action: string; count: number; icon: ReactNode; children: ReactNode }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  return (
    <form
      action={action}
      onSubmit={(e) => {
        e.preventDefault();
        const p = new URLSearchParams();
        for (const [k, v] of new FormData(e.currentTarget)) if (typeof v === "string" && v.trim() && !(k === "sort" && v === "new")) p.append(k, v.trim());
        start(() => router.push(p.size ? `${action}?${p}` : action));
      }}
      className="lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:self-start lg:overflow-y-auto lg:pr-2"
    >
      <button type="button" className="btn-side w-full lg:hidden" aria-expanded={open} aria-controls="filters" onClick={() => setOpen(!open)}>
        {icon}Search and filter{count > 0 && ` (${count})`}
      </button>
      <div id="filters" className={`${open ? "mt-4 block" : "hidden"} lg:mt-0 lg:block`}>
        {children}
        <div className="sticky bottom-14 border-t border-line bg-page py-3 lg:bottom-0"><button className="btn-main w-full" aria-busy={pending}>{pending ? "Searching" : "Show accounts"}</button></div>
      </div>
    </form>
  );
}
