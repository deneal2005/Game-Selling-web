"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { LinkPending } from "./link-pending";

/** Pages with one job, such as buying, drop the tabs and get the space back. */
const FOCUSED = /^\/(accounts\/.+|checkout|pay\/)/;

export function TabBar({ items }: { items: { href: string; label: string; icon: ReactNode; count?: number }[] }) {
  const path = usePathname();
  if (FOCUSED.test(path)) return null;
  const at = items.findIndex((i) => (i.href === "/" ? path === "/" : path.startsWith(i.href)));
  return (
    <nav aria-label="Quick" style={{ viewTransitionName: "tab-bar" }} className="dock fixed z-30 p-1.5 lg:hidden">
      <div className="relative">
        <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1/5 rounded-2xl bg-white/10 transition-[transform,opacity] duration-300" style={{ transform: `translateX(${Math.max(at, 0) * 100}%)`, opacity: at < 0 ? 0 : 1 }} />
        <ul className="relative grid grid-cols-5">
          {items.map((i, n) => (
            <li key={i.href}>
              <Link href={i.href} aria-current={n === at ? "page" : undefined} className={`relative flex h-13 flex-col items-center justify-center gap-1 overflow-hidden rounded-2xl text-xs font-medium transition-[color,transform] active:scale-95 ${n === at ? "text-ink" : "text-soft"}`}>
                {i.icon}{i.label}
                {i.count ? <span key={i.count} className="pop absolute top-1 left-1/2 ml-2 grid h-4 min-w-4 place-items-center rounded-full bg-gold px-1 text-[11px] leading-none font-semibold text-deep"><span className="sr-only">Items: </span>{i.count}</span> : null}
                <LinkPending className="bottom-0" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
