"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { findAnything, type Hit } from "./actions";

type Row = { href: string; label: string; note: string; kind: string };

/** Ctrl or Cmd K: jump to a page, a stock entry, an order or a customer. */
export function Command({ pages }: { pages: { href: string; label: string }[] }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const latest = useRef("");
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [at, setAt] = useState(0);
  const [pending, start] = useTransition();

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); if (dialog.current?.open) dialog.current.close(); else dialog.current?.showModal(); }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  useEffect(() => {
    if (q.trim().length < 2) return;
    const t = setTimeout(() => start(async () => { const found = await findAnything(q); if (latest.current === q) setHits(found); }), 140);
    return () => clearTimeout(t);
  }, [q]);

  const word = q.trim().toLowerCase();
  const rows: Row[] = [
    ...pages.filter((p) => p.label.toLowerCase().includes(word)).slice(0, word ? 4 : 20).map((p) => ({ ...p, note: "", kind: "Go to" })),
    ...(word.length < 2 ? [] : hits),
  ];
  const go = (r?: Row) => { if (!r) return; dialog.current?.close(); router.push(r.href); };
  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} className="flex h-9 w-full items-center gap-2.5 rounded-lg border border-line px-3 text-sm text-mute transition-colors hover:bg-raised hover:text-ink">
        <Search size={16} strokeWidth={1.5} aria-hidden="true" />Search<span className="ml-auto flex gap-1 max-lg:hidden" aria-hidden="true"><kbd className="key">Ctrl</kbd><kbd className="key">K</kbd></span>
      </button>
      <dialog ref={dialog} aria-label="Search the admin" onClose={() => { setQ(""); setHits([]); setAt(0); }} onClick={(e) => e.target === dialog.current && dialog.current.close()} className="mx-auto mt-[12vh] mb-auto w-[min(640px,calc(100vw-32px))] overflow-hidden rounded-2xl border border-edge bg-card p-0">
        <label className="flex items-center gap-3 border-b border-line px-4"><Search size={18} strokeWidth={1.5} className="text-mute" aria-hidden="true" />
          <input
            autoFocus value={q} role="combobox" aria-expanded aria-controls="command-list" aria-activedescendant={rows[at] ? `cmd-${at}` : undefined} aria-label="Search" autoComplete="off" spellCheck={false}
            placeholder="Stock ID, title, order, customer or page" className="h-14 w-full bg-transparent text-base outline-none placeholder:text-mute"
            onChange={(e) => { latest.current = e.target.value; setQ(e.target.value); setAt(0); }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") { e.preventDefault(); setAt((i) => Math.min(i + 1, rows.length - 1)); }
              if (e.key === "ArrowUp") { e.preventDefault(); setAt((i) => Math.max(i - 1, 0)); }
              if (e.key === "Enter") { e.preventDefault(); go(rows[at]); }
            }}
          />
        </label>
        <ul id="command-list" role="listbox" aria-label="Results" className="max-h-[52vh] overflow-y-auto p-2">
          {rows.map((r, i) => (
            <li key={r.kind + r.href} id={`cmd-${i}`} role="option" aria-selected={i === at} ref={(el) => { if (i === at) el?.scrollIntoView({ block: "nearest" }); }} onPointerMove={() => setAt(i)} onClick={() => go(r)} className={`flex min-h-11 cursor-pointer items-center gap-4 rounded-lg px-3 py-2 text-sm ${i === at ? "bg-raised text-ink" : "text-soft"}`}>
              <span className="w-16 shrink-0 text-xs text-mute">{r.kind}</span><span className="min-w-0 flex-1 truncate">{r.label}</span><span className="truncate text-xs text-mute">{r.note}</span>
            </li>
          ))}
          {!rows.length && <li className="px-3 py-6 text-sm text-mute">{pending ? "Searching" : `Nothing matches ${q}`}</li>}
        </ul>
        <p className="flex gap-4 border-t border-line px-4 py-2.5 text-xs text-mute max-lg:hidden" aria-hidden="true"><span><kbd className="key">↑</kbd> <kbd className="key">↓</kbd> move</span><span><kbd className="key">Enter</kbd> open</span><span><kbd className="key">Esc</kbd> close</span></p>
      </dialog>
    </>
  );
}
