import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import type { Card } from "@/lib/catalog";
import { rupees } from "@/lib/money";
import { Mosaic } from "./mosaic";

export function ItemRow({ a, note, children }: { a: Card; note?: string; children?: ReactNode }) {
  return (
    <li className="flex items-center gap-4 p-4">
      <span className="relative block aspect-[16/10] w-20 shrink-0 overflow-hidden rounded-md bg-deep sm:w-28">
        {a.cover ? <Image src={`/img/${a.cover}`} alt="" fill sizes="112px" className="object-cover" /> : <Mosaic tiers={a.tiers} total={a.totalSkins} className="size-full p-1" />}
      </span>
      <span className="min-w-0 flex-1">
        <Link href={`/accounts/${a.slug}`} className="line-clamp-2 leading-5 hover:underline hover:underline-offset-4">{a.title}</Link>
        <span className="mt-1 block text-sm text-mute">{a.rank}, {a.totalSkins} skins</span>
        {note && <span className="mt-1 block text-sm text-warn">{note}</span>}
      </span>
      <span className="flex flex-col items-end gap-1"><span className="font-medium">{rupees(a.price)}</span>{children}</span>
    </li>
  );
}
