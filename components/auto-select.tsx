"use client";

import { useState, type ComponentProps } from "react";
import type { FormState } from "@/lib/form";
import { ActionForm } from "./form";
import { toast } from "./toast";

/** A select that saves as soon as it changes, and goes back if the change is refused or not confirmed. */
export function AutoSelect({ action, value, name, hidden, options, label, done, confirm: ask, className = "" }: {
  action: ComponentProps<typeof ActionForm>["action"]; value: string; name: string; hidden: Record<string, string>; options: { value: string; label: string }[]; label: string; done: string; confirm?: string; className?: string;
}) {
  const [now, setNow] = useState(value);
  const run = async (s: FormState, fd: FormData) => {
    const res = await action(s, fd);
    if (res.error) { setNow(value); return res; }
    toast({ text: done });
    return {};
  };
  return (
    <ActionForm action={run}>
      {Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <select name={name} value={now} aria-label={label} className={`field text-sm ${className}`} onChange={(e) => {
        if (ask && !window.confirm(ask)) return;
        const form = e.currentTarget.form;
        setNow(e.target.value);
        setTimeout(() => form?.requestSubmit()); // after React has put the new value in the field
      }}>{options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
    </ActionForm>
  );
}
