"use client";

import { Check, LoaderCircle } from "lucide-react";
import { createContext, startTransition, useActionState, useContext, useId, type ComponentProps, type ReactNode } from "react";
import type { FormState } from "@/lib/form";

const Pending = createContext(false);

/** Form bound to a server action. Submitting by hand keeps what was typed when the action returns an error. */
export function ActionForm({ action, children, confirm: ask, ...rest }: {
  action: (state: FormState, fd: FormData) => Promise<FormState>;
  children: ReactNode;
  confirm?: string;
} & Omit<ComponentProps<"form">, "action">) {
  const [state, run, pending] = useActionState(action, {});
  return (
    <form
      {...rest}
      action={run}
      onSubmit={(e) => {
        e.preventDefault();
        if (pending || (ask && !window.confirm(ask))) return;
        const fd = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
        startTransition(() => run(fd));
      }}
    >
      <Pending value={pending}>{children}</Pending>
      <p role="status" className={state.error ? "text-sm text-bad" : state.ok ? "flex items-center gap-2 text-sm text-good" : "sr-only"}>
        {state.ok && !state.error && <Check size={16} strokeWidth={1.5} aria-hidden="true" />}
        {state.error ?? state.ok}
      </p>
    </form>
  );
}

export function Submit({ children, className = "btn-main", ...rest }: ComponentProps<"button">) {
  const pending = useContext(Pending);
  return (
    <button {...rest} type="submit" className={className} aria-busy={pending} disabled={pending || rest.disabled}>
      {pending && <LoaderCircle size={16} strokeWidth={1.5} className="animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

type Common = { label: string; hint?: ReactNode; wide?: boolean };
const Wrap = ({ id, label, hint, wide, children }: Common & { id: string; children: ReactNode }) => (
  <div className={`flex min-w-0 flex-col gap-1.5 ${wide ? "sm:col-span-full" : ""}`}>
    <label htmlFor={id} className="text-sm text-soft">{label}</label>
    {children}
    {hint && <p id={`${id}-hint`} className="text-[13px] leading-5 text-mute">{hint}</p>}
  </div>
);

export function Field({ label, hint, wide, ...input }: Common & ComponentProps<"input">) {
  const id = useId();
  return <Wrap {...{ id, label, hint, wide }}><input id={id} aria-describedby={hint ? `${id}-hint` : undefined} {...input} className={`field ${input.className ?? ""}`} /></Wrap>;
}
export function Area({ label, hint, wide = true, ...input }: Common & ComponentProps<"textarea">) {
  const id = useId();
  return <Wrap {...{ id, label, hint, wide }}><textarea id={id} aria-describedby={hint ? `${id}-hint` : undefined} {...input} className="field" /></Wrap>;
}
export function Select({ label, hint, wide, options, ...input }: Common & ComponentProps<"select"> & { options: { value: string; label: string }[] }) {
  const id = useId();
  return (
    <Wrap {...{ id, label, hint, wide }}>
      <select id={id} aria-describedby={hint ? `${id}-hint` : undefined} {...input} className="field">
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </Wrap>
  );
}
