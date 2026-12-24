"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";

type Group = { title: string; links: { href: string; label: string; n: number }[] };

export function AdminNav({ groups, name, children }: { groups: Group[]; name: string; children: ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  // The longest matching link is current, so a stock entry lights up Inventory and not Add stock.
  const current = groups.flatMap((g) => g.links).filter((l) => path === l.href || (l.href !== "/admin" && path.startsWith(`${l.href}/`))).sort((a, b) => b.href.length - a.href.length)[0]?.href;
  return (
    <aside className="sticky top-0 z-30 border-line bg-deep max-lg:border-b lg:h-screen lg:overflow-y-auto lg:border-r">
      <div className="flex h-14 items-center justify-between px-4 lg:h-16 lg:px-6">
        <Link href="/admin" className="font-medium" style={{ fontStretch: "116%" }}>Admin</Link>
        <button className="btn-quiet btn-sm lg:hidden" aria-expanded={open} aria-controls="admin-nav" onClick={() => setOpen(!open)}><Menu size={18} strokeWidth={1.5} aria-hidden="true" />Menu</button>
      </div>
      <nav id="admin-nav" aria-label="Admin" className={`${open ? "block" : "hidden"} max-h-[calc(100vh-3.5rem)] overflow-y-auto px-3 pb-6 lg:block lg:max-h-none`}>
        {groups.map((g) => (
          <div key={g.title} className="mt-6 first:mt-0">
            {g.title && <h2 className="mb-2 px-3 text-xs text-mute" style={{ fontStretch: "100%", letterSpacing: "0.01em" }}>{g.title}</h2>}
            <ul className="grid gap-0.5">
              {g.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} onClick={() => setOpen(false)} aria-current={l.href === current ? "page" : undefined} className={`flex h-9 items-center justify-between rounded-lg px-3 text-sm transition-colors ${l.href === current ? "bg-raised text-ink" : "text-soft hover:bg-raised/60 hover:text-ink"}`}>
                    {l.label}{l.n > 0 && <span className="text-xs text-ink">{l.n}<span className="sr-only"> waiting</span></span>}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <div className="mt-6 grid gap-0.5 border-t border-line pt-4">
          <p className="truncate px-3 pb-1 text-xs text-mute">{name}</p>
          <Link href="/" className="flex h-9 items-center rounded-lg px-3 text-sm text-soft hover:bg-raised hover:text-ink">View shop</Link>
          {children}
        </div>
      </nav>
    </aside>
  );
}
