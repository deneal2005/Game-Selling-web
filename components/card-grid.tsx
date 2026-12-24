import { ViewTransition } from "react";
import { savedIds } from "@/lib/cart";
import type { Card } from "@/lib/catalog";
import { AccountCard, Poster } from "./account-card";
import { Heart } from "./heart";

const heartsFor = async () => {
  const saved = await savedIds();
  return function heart(a: Card) { return <Heart id={a.id} title={a.title} saved={saved?.has(a.id) ?? false} signedIn={!!saved} />; };
};

/** Two across on phones. With `rail` it becomes a swipeable shelf there instead. */
export async function CardGrid({ items, emi, priority, rail, morph = true }: { items: Card[]; emi?: boolean; priority?: boolean; rail?: boolean; morph?: boolean }) {
  const heart = await heartsFor();
  return (
    <div className={`${rail ? "rail sm:grid" : "grid grid-cols-2"} gap-x-3 gap-y-7 sm:grid-cols-2 sm:gap-x-5 sm:gap-y-9 md:grid-cols-3 xl:grid-cols-4`}>
      {items.map((a, i) => (
        <ViewTransition key={a.id} enter="card-in" exit="card-out" update="card-move" default="none">
          <div className={priority ? "" : "reveal"}><AccountCard a={a} heart={heart(a)} emi={emi} morph={morph} priority={priority && i < 4} /></div>
        </ViewTransition>
      ))}
    </div>
  );
}

export async function Rack({ items }: { items: Card[] }) {
  const heart = await heartsFor();
  return <div className="rail rack">{items.map((a) => <Poster key={a.id} a={a} heart={heart(a)} morph />)}</div>;
}
