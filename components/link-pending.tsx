"use client";

import { useLinkStatus } from "next/link";

/** Thin line that runs while the link around it is loading. */
export function LinkPending({ className = "" }: { className?: string }) {
  const { pending } = useLinkStatus();
  return <span aria-hidden="true" className={`pointer-events-none absolute inset-x-0 h-0.5 overflow-hidden transition-opacity delay-100 ${pending ? "opacity-100" : "opacity-0"} ${className}`}>{pending && <span className="travel block h-full w-2/5 bg-gold" />}</span>;
}
