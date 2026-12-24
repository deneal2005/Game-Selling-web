"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** Bottom navigation on phones. Pages with their own sticky buy bar sit above it. */
export function TabBar({ items }: { items: { href: string; label: string; icon: ReactNode; count?: number }[] }) {
  const path = usePathname();
  return (
    <nav aria-label="Quick" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-page pb-[env(safe-area-inset-bottom)] lg:hidden">
      <ul className="grid grid-cols-5">
        {items.map((i) => {
          const on = i.href === "/" ? path === "/" : path.startsWith(i.href);
          return (
            <li key={i.href}>
              <Link href={i.href} aria-current={on ? "page" : undefined} className={`relative flex h-14 flex-col items-center justify-center gap-1 text-xs ${on ? "text-ink" : "text-mute"}`}>
                {i.icon}
                {i.label}
                {i.count ? <span className="absolute top-1.5 left-1/2 ml-2 grid h-4 min-w-4 place-items-center rounded bg-ink px-1 text-[11px] leading-none font-medium text-deep"><span className="sr-only">Items: </span>{i.count}</span> : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
