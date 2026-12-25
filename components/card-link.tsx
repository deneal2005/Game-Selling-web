"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { LinkPending } from "./link-pending";

export type Brief = { id: string; slug: string; title: string; src: string; line: string; price: number; shape: number | null | "" };
const opened = new Map<string, Brief>();
/** What the card that was pressed already showed. The account page's skeleton starts from this instead of from grey boxes. */
export const lastSeen = (slug: string) => opened.get(slug);

export const CardLink = ({ brief, className, children }: { brief: Brief; className?: string; children?: ReactNode }) => (
  <Link href={`/accounts/${brief.slug}`} transitionTypes={["deeper"]} onClick={() => void opened.set(brief.slug, brief)} aria-label={children ? undefined : brief.title} className={className}>
    {children}<LinkPending className="top-0" />
  </Link>
);
