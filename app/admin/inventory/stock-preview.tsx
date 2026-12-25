"use client";

import { useEffect, useRef, useState } from "react";
import { AccountCard } from "@/components/account-card";
import type { Card } from "@/lib/catalog";
import { marginPercent, profit, rupees } from "@/lib/money";
import { TIERS } from "@/lib/tiers";

const split = (v: unknown) => String(v ?? "").split(/[\n,;]/).map((s) => s.trim()).filter(Boolean);

function read(form: HTMLFormElement) {
  const fd = new FormData(form);
  const n = (k: string) => Math.min(3000, Math.max(0, Math.floor(Number(fd.get(k)) || 0)));
  const shots = [...form.querySelectorAll<HTMLInputElement>("input[name=image]")];
  const tiers = Object.fromEntries(TIERS.map((t) => [t.key, n(t.key)]));
  const card: Card = {
    id: "preview", slug: "preview", title: String(fd.get("title") || "Your title"), price: Number(fd.get("price")) || 0, totalSkins: n("totalSkins"), rank: String(fd.get("rank") || "Rank"),
    tiers, tags: [], status: "available", heroSkins: split(fd.get("heroSkins")), rareSkins: split(fd.get("rareSkins")), emiEnabled: fd.has("emiEnabled"), emiMonths: n("emiMonths") || 3, emiFeePercent: n("emiFeePercent"),
    category: "", categorySlug: "", cover: (fd.get("image") as string) || null, wide: shots[0]?.dataset.wide === "true" ? shots.filter((x) => x.dataset.wide === "true").slice(0, 2).map((x) => x.value) : null,
  };
  return { card, cost: fd.get("cost") ? Number(fd.get("cost")) : null, tierSum: TIERS.reduce((s, t) => s + (tiers[t.key] ?? 0), 0) };
}

/** The card customers will see, redrawn while the form is filled in. Ctrl or Cmd S saves. */
export function StockPreview() {
  const box = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState<ReturnType<typeof read> | null>(null);
  useEffect(() => {
    const form = box.current!.closest("form")!;
    const update = () => setNow(read(form));
    const save = (e: KeyboardEvent) => { if (e.key.toLowerCase() === "s" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); form.requestSubmit(); } };
    update();
    form.addEventListener("input", update);
    window.addEventListener("keydown", save);
    return () => { form.removeEventListener("input", update); window.removeEventListener("keydown", save); };
  }, []);
  const gain = now?.cost != null && now.card.price ? profit(now.cost, now.card.price) : null;
  return (
    <div ref={box} className="grid gap-4">
      <div><p className="mb-2 text-sm text-mute">What customers will see</p>{now && <div inert className="max-w-[320px]"><AccountCard a={now.card} emi /></div>}</div>
      {now && now.tierSum > now.card.totalSkins && <p className="text-sm text-bad">The tiers add up to {now.tierSum}, more than the {now.card.totalSkins} total</p>}
      <dl className="card grid gap-2 p-4 text-sm">
        <div className="flex justify-between"><dt className="text-mute">Cost</dt><dd>{now?.cost != null ? rupees(now.cost) : "Not set"}</dd></div>
        <div className="flex justify-between"><dt className="text-mute">Selling price</dt><dd>{now?.card.price ? rupees(now.card.price) : "Not set"}</dd></div>
        <div className="flex items-baseline justify-between border-t border-line pt-2"><dt>Profit</dt><dd className={`text-xl font-medium ${gain === null ? "text-mute" : gain < 0 ? "text-bad" : "text-good"}`}>{gain === null ? "Not set" : rupees(gain)}{gain !== null && <span className="ml-2 text-sm font-normal text-mute">{marginPercent(now!.cost!, now!.card.price)}%</span>}</dd></div>
      </dl>
    </div>
  );
}
