import Link from "next/link";
import { redirect } from "next/navigation";
import { Empty } from "@/components/account-card";
import { requireUser } from "@/lib/auth";
import { cartIds } from "@/lib/cart";
import { accountsByIds, getAccount } from "@/lib/catalog";
import { emiPlan } from "@/lib/money";
import { paymentsReady } from "@/lib/payments";
import { getSettings } from "@/lib/settings";
import { RESERVE_MINUTES } from "@/lib/site";
import { ItemRow } from "@/components/item-row";
import { CheckoutForm } from "./checkout-form";

export const metadata = { title: "Checkout", robots: { index: false } };

export default async function CheckoutPage({ searchParams }: PageProps<"/checkout">) {
  const { buy } = await searchParams;
  const slug = typeof buy === "string" ? buy : null;
  const user = await requireUser(slug ? `/checkout?buy=${slug}` : "/checkout");
  const single = slug ? await getAccount(slug) : null;
  if (slug && !single) redirect("/accounts");
  const [found, settings] = await Promise.all([accountsByIds(single ? [single.id] : await cartIds()), getSettings()]);
  // An account the buyer already holds stays in the list: placing the order again reopens the same one.
  const items = single ? found : found.filter((a) => a.status === "available");
  const only = items.length === 1 ? items[0] : null;
  const emi = only?.emiEnabled && settings.emiDelivery ? { ...emiPlan(only.price, only.emiMonths, only.emiFeePercent), delivery: settings.emiDelivery } : null;

  return (
    <div className="wrap max-w-5xl pt-8 lg:pt-12">
      <h1 className="mb-6 lg:mb-10 display text-4xl lg:text-5xl">Checkout</h1>
      {!items.length || single?.status === "sold" ? (
        <Empty title="Nothing to check out"><p>These accounts were sold or removed.</p><Link href="/accounts" className="btn-main mt-4">Browse accounts</Link></Empty>
      ) : !paymentsReady ? (
        <Empty title="Payments are not open yet"><p>The shop is still being set up. <Link href="/contact" className="link">Message us</Link> to buy in the meantime.</p></Empty>
      ) : (
        <CheckoutForm ids={items.map((a) => a.id)} subtotal={items.reduce((s, a) => s + a.price, 0)} emi={emi} user={{ name: user.name, phone: user.phone, email: user.email }} minutes={RESERVE_MINUTES}>
          <ul className="card divide-y divide-line">{items.map((a) => <ItemRow key={a.id} a={a} />)}</ul>
        </CheckoutForm>
      )}
    </div>
  );
}
