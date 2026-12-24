"use client";

import { Check, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

type Note = { text: string; bad?: boolean; href?: string; action?: string };
export const toast = (note: Note) => window.dispatchEvent(new CustomEvent("toast", { detail: note }));

export function Toaster() {
  const [note, setNote] = useState<(Note & { id: number }) | null>(null);
  useEffect(() => {
    const show = (e: Event) => setNote({ ...(e as CustomEvent<Note>).detail, id: Date.now() });
    window.addEventListener("toast", show);
    return () => window.removeEventListener("toast", show);
  }, []);
  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => setNote(null), 3500);
    return () => clearTimeout(t);
  }, [note]);
  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-[calc(6rem+env(safe-area-inset-bottom))] z-50 flex justify-center lg:bottom-8">
      {note && (
        <div key={note.id} className="rise pointer-events-auto flex min-h-12 items-center gap-3 rounded-xl border border-edge bg-raised py-2 pr-2 pl-4 text-sm shadow-[0_12px_32px_rgb(0_0_0/0.45)]">
          {note.bad ? <TriangleAlert size={16} strokeWidth={1.5} className="shrink-0 text-warn" aria-hidden="true" /> : <Check size={16} strokeWidth={1.5} className="shrink-0 text-good" aria-hidden="true" />}{note.text}
          {note.href ? <Link href={note.href} className="btn-side btn-sm ml-2">{note.action}</Link> : <span className="w-2" />}
        </div>
      )}
    </div>
  );
}
