"use client";

import { Copy, KeyRound } from "lucide-react";
import { useState, useTransition } from "react";
import { revealCredentials } from "../../actions";

type Item = { title: string; login: string; password: string; extra: string };

function Row({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex items-center justify-between gap-4 border-t border-line py-2">
      <div className="min-w-0"><dt className="text-sm text-mute">{label}</dt><dd className="break-all">{value}</dd></div>
      <button className="btn-quiet btn-sm" onClick={() => navigator.clipboard.writeText(value).then(() => setCopied(true))}>
        <Copy size={16} strokeWidth={1.5} aria-hidden="true" /><span aria-live="polite">{copied ? "Copied" : "Copy"}</span><span className="sr-only"> {label}</span>
      </button>
    </div>
  );
}

/** Login details stay on the server until the buyer asks for them, and each look is logged. */
export function Reveal({ number }: { number: string }) {
  const [items, setItems] = useState<Item[]>();
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  return (
    <section className="card mt-6 p-5">
      <h2 className="flex items-center gap-2.5 text-xl"><KeyRound size={18} strokeWidth={1.5} aria-hidden="true" />Login details</h2>
      {!items ? (
        <>
          <p className="mt-2 text-soft">Make sure nobody is looking over your shoulder. Change the password and linked email as soon as you are in.</p>
          <button className="btn-main mt-4" disabled={pending} onClick={() => start(async () => { const r = await revealCredentials(number); if (r.items) setItems(r.items); else setError(r.error ?? ""); })}>{pending ? "Opening" : "Show login details"}</button>
          <p role="alert" className="mt-2 text-sm text-bad">{error}</p>
        </>
      ) : items.map((i) => (
        <div key={i.title + i.login} className="unveil mt-4">
          <h3>{i.title}</h3>
          <dl className="mt-2"><Row label="Login" value={i.login} /><Row label="Password" value={i.password} /></dl>
          {i.extra && <p className="border-t border-line pt-3 whitespace-pre-line text-soft">{i.extra}</p>}
        </div>
      ))}
      {items && <button className="btn-side btn-sm mt-4" onClick={() => setItems(undefined)}>Hide</button>}
    </section>
  );
}
