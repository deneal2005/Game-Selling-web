"use client";

import { useId, useState } from "react";
import { Stone } from "@/components/art";

const FIRST = 24;

/** The whole list is in the HTML for search engines. Long ones start folded and can be filtered. */
export function SkinList({ title, skins, rare }: { title: string; skins: string[]; rare?: boolean }) {
  const [q, setQ] = useState("");
  const [all, setAll] = useState(false);
  const id = useId();
  const hits = skins.map((s) => s.toLowerCase().includes(q.trim().toLowerCase()));
  const long = skins.length > FIRST;
  return (
    <section className="mt-14">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="display text-[28px] lg:text-[36px]">{title} <span className="text-mute">{skins.length}</span></h2>
        {long && <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a skin" aria-label={`Find in ${title.toLowerCase()}`} aria-controls={id} className="field h-10 w-full sm:w-52" />}
      </div>
      <ul id={id} className="mt-6 flex flex-wrap gap-2 text-[15px]">
        {skins.map((s, i) => <li key={s} hidden={!hits[i] || (!all && !q && i >= FIRST)} className={`items-center gap-2.5 rounded-xl border px-3.5 py-2 not-[[hidden]]:flex ${rare ? "border-gold/35 bg-gold/8 text-ink" : "border-line bg-card text-soft"}`}>{rare && <Stone tier="gold" />}{s}</li>)}
      </ul>
      {q && !hits.includes(true) && <p className="mt-3 text-mute">No {q} on this list</p>}
      {long && !q && <button onClick={() => setAll(!all)} className="btn-side btn-sm mt-4">{all ? "Show fewer" : `Show all ${skins.length}`}</button>}
    </section>
  );
}
