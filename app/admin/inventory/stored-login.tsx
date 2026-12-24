"use client";

import { useState, useTransition } from "react";
import { revealStock } from "../actions";

export function StoredLogin({ id }: { id: string }) {
  const [c, setC] = useState<{ login: string; password: string; extra: string } | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="rounded-lg border border-line bg-deep p-4 text-sm sm:col-span-full">
      <div className="flex items-center justify-between gap-4"><span className="text-soft">Login stored and encrypted</span>
        <button type="button" className="btn-side btn-sm" disabled={pending} onClick={() => (c ? setC(null) : start(async () => setC(await revealStock(id))))}>{c ? "Hide" : "Show login"}</button>
      </div>
      {c && <dl className="mt-3 grid gap-2 border-t border-line pt-3">{[["Login", c.login], ["Password", c.password], ["Recovery details", c.extra]].map(([k, v]) => v && <div key={k}><dt className="text-mute">{k}</dt><dd className="break-all whitespace-pre-line">{v}</dd></div>)}</dl>}
      <p className="mt-2 text-[13px] text-mute">Each look is written to the activity log</p>
    </div>
  );
}
