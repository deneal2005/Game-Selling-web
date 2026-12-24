import Link from "next/link";
import type { ReactNode } from "react";
import type { Card } from "@/lib/catalog";
import { rupees } from "@/lib/money";
import { Art } from "./art";

export function ItemRow({ a, note, children }: { a: Card; note?: string; children?: ReactNode }) {
  return (
    <li className="flex items-center gap-4 p-4">
      <span className="art block aspect-[4/5] w-16 shrink-0 rounded-xl sm:w-20">
        <Art a={a} sizes="96px" />
      </span>
      <span className="min-w-0 flex-1">
        <Link href={`/accounts/${a.slug}`} className="line-clamp-2 leading-5 hover:underline hover:underline-offset-4">{a.title}</Link>
        <span className="mt-1 block text-sm text-mute">{a.rank}, {a.totalSkins} skins</span>
        {note && <span className="mt-1 block text-sm text-warn">{note}</span>}
      </span>
      <span className="flex flex-col items-end gap-1"><span className="text-lg font-semibold">{rupees(a.price)}</span>{children}</span>
    </li>
  );
}
