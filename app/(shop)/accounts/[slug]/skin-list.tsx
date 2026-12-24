"use client";

import { useId, useState } from "react";

const FIRST = 24;

/** The whole list is in the HTML for search engines. Long ones start folded and can be filtered. */
export function SkinList({ title, skins }: { title: string; skins: string[] }) {
  const [q, setQ] = useState("");
  const [all, setAll] = useState(false);
  const id = useId();
  const hits = skins.map((s) => s.toLowerCase().includes(q.trim().toLowerCase()));
  const long = skins.length > FIRST;
  return (
    <section className="mt-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl">{title} <span className="text-mute">{skins.length}</span></h2>
        {long && <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a skin" aria-label={`Find in ${title.toLowerCase()}`} aria-controls={id} className="field h-10 w-full sm:w-52" />}
      </div>
      <ul id={id} className="mt-3 grid gap-x-10 border-t border-line text-[15px] sm:grid-cols-2">
        {skins.map((s, i) => <li key={s} hidden={!hits[i] || (!all && !q && i >= FIRST)} className="border-b border-line py-2.5 text-soft">{s}</li>)}
      </ul>
      {q && !hits.includes(true) && <p className="mt-3 text-mute">No {q} on this list</p>}
      {long && !q && <button onClick={() => setAll(!all)} className="btn-side btn-sm mt-4">{all ? "Show fewer" : `Show all ${skins.length}`}</button>}
    </section>
  );
}
