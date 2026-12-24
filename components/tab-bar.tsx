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
    <nav aria-label="Quick" style={{ viewTransitionName: "tab-bar" }} className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-page pb-[env(safe-area-inset-bottom)] lg:hidden">
      <span aria-hidden="true" className="absolute top-0 left-0 flex w-1/5 justify-center transition-[transform,opacity] duration-300" style={{ transform: `translateX(${Math.max(at, 0) * 100}%)`, opacity: at < 0 ? 0 : 1 }}><span className="h-0.5 w-8 rounded-b bg-ink" /></span>
      <ul className="grid grid-cols-5">
        {items.map((i, n) => (
          <li key={i.href}>
            <Link href={i.href} aria-current={n === at ? "page" : undefined} className={`relative flex h-14 flex-col items-center justify-center gap-1 text-xs transition-[color,transform] active:scale-95 ${n === at ? "text-ink" : "text-mute"}`}>
              {i.icon}{i.label}
              {i.count ? <span key={i.count} className="pop absolute top-1.5 left-1/2 ml-2 grid h-4 min-w-4 place-items-center rounded bg-ink px-1 text-[11px] leading-none font-medium text-deep"><span className="sr-only">Items: </span>{i.count}</span> : null}
              <LinkPending className="bottom-0" />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
