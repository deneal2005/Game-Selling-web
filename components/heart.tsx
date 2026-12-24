"use client";

import { Heart as Icon } from "lucide-react";
import { usePathname } from "next/navigation";
import { useOptimistic } from "react";
import { toggleWish } from "@/app/(shop)/actions";
import { toast } from "./toast";

/** Fills the moment it is pressed. If the server says no, it goes back by itself. */
export function Heart({ id, title, saved, signedIn }: { id: string; title: string; saved: boolean; signedIn: boolean }) {
  const [now, set] = useOptimistic(saved);
  const path = usePathname();
  return (
    <form
      className="relative z-10"
      action={async (fd) => {
        if (!signedIn) { toast({ text: "Sign in to save accounts", href: `/login?next=${encodeURIComponent(path)}`, action: "Sign in" }); return; }
        set(!now);
        await toggleWish(fd).catch(() => { toast({ text: "That did not save. Try again.", bad: true }); });
      }}
    >
      <input type="hidden" name="id" value={id} /><input type="hidden" name="from" value={path} />
      <button aria-pressed={now} aria-label={`Save ${title}`} className="-m-1 grid size-11 place-items-center rounded-full transition-transform active:scale-90">
        <span className="grid size-9 place-items-center rounded-full border border-white/12 bg-deep/70 transition-colors hover:bg-deep"><Icon key={String(now)} size={17} strokeWidth={1.75} aria-hidden="true" className={now ? "pop fill-gold text-gold" : "text-ink"} /></span>
      </button>
    </form>
  );
}
