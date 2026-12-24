"use client";

import { Heart, ShoppingCart } from "lucide-react";
import { useOptimistic } from "react";
import { toast } from "@/components/toast";
import { toggleCart, toggleWish } from "../../actions";

/** Cart and save buttons that answer the tap at once and settle when the server does. */
export function BuyExtras({ id, slug, open, inCart, saved, signedIn }: { id: string; slug: string; open: boolean; inCart: boolean; saved: boolean; signedIn: boolean }) {
  const [now, set] = useOptimistic({ inCart, saved });
  return (
    <div className="mt-6 grid grid-cols-2 gap-3 lg:mt-3">
      <form action={async (fd) => { set({ ...now, inCart: !now.inCart }); await toggleCart(fd); if (!inCart) toast({ text: "Added to cart", href: "/cart", action: "View cart" }); }}>
        <input type="hidden" name="id" value={id} />
        <button className="btn-side h-12 w-full" disabled={!open && !now.inCart}>
          <ShoppingCart key={String(now.inCart)} size={16} strokeWidth={1.5} className={now.inCart ? "pop fill-gold text-gold" : ""} aria-hidden="true" />{now.inCart ? "In cart" : "Add to cart"}<span className="sr-only">{now.inCart && ", press to remove"}</span>
        </button>
      </form>
      <form action={async (fd) => { if (!signedIn) { toast({ text: "Sign in to save accounts", href: `/login?next=/accounts/${slug}`, action: "Sign in" }); return; } set({ ...now, saved: !now.saved }); await toggleWish(fd); }}>
        <input type="hidden" name="id" value={id} /><input type="hidden" name="from" value={`/accounts/${slug}`} />
        <button className="btn-side h-12 w-full" aria-pressed={now.saved}><Heart key={String(now.saved)} size={16} strokeWidth={1.5} className={now.saved ? "pop fill-gold text-gold" : ""} aria-hidden="true" />{now.saved ? "Saved" : "Save"}</button>
      </form>
    </div>
  );
}
