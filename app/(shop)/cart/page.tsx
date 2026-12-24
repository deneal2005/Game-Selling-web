import Link from "next/link";
import { Empty, STATUS_LABEL } from "@/components/account-card";
import { cartIds } from "@/lib/cart";
import { accountsByIds } from "@/lib/catalog";
import { rupees } from "@/lib/money";
import { releaseExpired } from "@/lib/orders";
import { toggleCart } from "../actions";
import { ItemRow } from "@/components/item-row";

export const metadata = { title: "Cart", robots: { index: false } };

export default async function CartPage() {
  await releaseExpired();
  const items = await accountsByIds(await cartIds());
  const ready = items.filter((a) => a.status === "available");
  return (
    <div className="wrap max-w-4xl pt-8 lg:pt-12">
      <h1 className="display mb-6 text-4xl lg:text-6xl">Cart</h1>
      {!items.length ? (
        <Empty title="Nothing in here yet"><p>Accounts are one of a kind. Adding one to the cart does not hold it, checkout does.</p><Link href="/accounts" className="btn-main mt-4">Browse accounts</Link></Empty>
      ) : (
        <>
          <ul className="card divide-y divide-line">
            {items.map((a) => (
              <ItemRow key={a.id} a={a} note={a.status !== "available" ? STATUS_LABEL[a.status] : undefined}>
                <form action={toggleCart}><input type="hidden" name="id" value={a.id} /><button className="btn-quiet btn-sm -mr-3">Remove<span className="sr-only"> {a.title}</span></button></form>
              </ItemRow>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <p className="text-soft">{ready.length} {ready.length === 1 ? "account" : "accounts"} ready to buy <span className="ml-3 text-2xl font-medium text-ink">{rupees(ready.reduce((s, a) => s + a.price, 0))}</span></p>
            {ready.length > 0 && <Link href="/checkout" className="btn-main h-12 w-full px-6 sm:w-auto">Go to checkout</Link>}
          </div>
        </>
      )}
    </div>
  );
}
