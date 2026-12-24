"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { Wordmark } from "@/components/wordmark";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { LinkPending } from "@/components/link-pending";
import { Command } from "./command";

type Group = { title: string; links: { href: string; label: string; n: number; icon: ReactNode }[] };

export function AdminNav({ groups, name, extra, children }: { groups: Group[]; name: string; extra: { href: string; label: string }[]; children: ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const links = groups.flatMap((g) => g.links);
  // The longest matching link is current, so a nested page lights up its section.
  const current = links.filter((l) => path === l.href || (l.href !== "/admin" && path.startsWith(`${l.href}/`))).sort((a, b) => b.href.length - a.href.length)[0]?.href;
  return (
    <aside style={{ viewTransitionName: "admin-nav" }} className="sticky top-0 z-30 flex flex-col border-line bg-deep max-lg:border-b lg:h-screen lg:border-r">
      <div className="flex h-14 shrink-0 items-center justify-between px-4 lg:px-5">
        <Link href="/admin" aria-label="Admin overview"><Wordmark text="Admin" /></Link>
        <button className="btn-quiet lg:hidden" aria-expanded={open} aria-controls="admin-nav" onClick={() => setOpen(!open)}>{open ? <X size={18} strokeWidth={1.5} aria-hidden="true" /> : <Menu size={18} strokeWidth={1.5} aria-hidden="true" />}Menu</button>
      </div>
      <div className={`${open ? "block" : "hidden"} shrink-0 px-3 pb-3 lg:block`}><Command pages={[...links, ...extra]} /></div>
      <nav id="admin-nav" aria-label="Admin" className={`${open ? "block max-h-[calc(100dvh-7rem)]" : "hidden"} min-h-0 flex-1 overflow-y-auto px-3 pb-3 lg:block lg:max-h-none`}>
        {groups.map((g) => (
          <div key={g.title} className="mt-4 first:mt-0">
            {g.title && <h2 className="mb-1 px-3 text-xs leading-5 text-mute" style={{ fontStretch: "100%", letterSpacing: "0.01em" }}>{g.title}</h2>}
            <ul className="grid gap-0.5">
              {g.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} onClick={() => setOpen(false)} aria-current={l.href === current ? "page" : undefined} className={`relative flex h-10 items-center gap-2.5 overflow-hidden rounded-lg px-3 text-sm transition-colors lg:h-8 ${l.href === current ? "bg-raised text-ink" : "text-soft hover:bg-raised/60 hover:text-ink"}`}>
                    <span className={l.href === current ? "text-ink" : "text-mute"}>{l.icon}</span>{l.label}
                    {l.n > 0 && <span key={l.n} className="pop ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-gold px-1 text-xs font-semibold text-deep">{l.n}<span className="sr-only"> waiting</span></span>}
                    <LinkPending className="bottom-0" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className={`${open ? "flex" : "hidden"} shrink-0 items-center gap-1 border-t border-line px-3 py-2 lg:flex`}>
        <span className="min-w-0 flex-1 truncate px-2 text-xs text-mute">{name}</span>
        <Link href="/" className="rounded-lg px-2 py-1.5 text-xs text-soft hover:bg-raised hover:text-ink">View shop</Link>{children}
      </div>
    </aside>
  );
}
