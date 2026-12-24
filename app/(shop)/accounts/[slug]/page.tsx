import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import { and, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import { CardGrid, STATUS_LABEL } from "@/components/account-card";
import { JsonLd } from "@/components/json-ld";
import { Mosaic, tierSummary, TierLegend } from "@/components/mosaic";
import { Tray } from "@/components/tray";
import { Remember } from "@/components/remember";
import { getUser } from "@/lib/auth";
import { cartIds } from "@/lib/cart";
import { getAccount, relatedAccounts } from "@/lib/catalog";
import { db, wishlist } from "@/lib/db";
import { emiPlan, rupees } from "@/lib/money";
import { getSettings } from "@/lib/settings";
import { SITE } from "@/lib/site";
import { BuyExtras } from "./buy-extras";
import { Gallery } from "./gallery";
import { SkinList } from "./skin-list";

export async function generateMetadata({ params }: PageProps<"/accounts/[slug]">): Promise<Metadata> {
  const a = (await getAccount((await params).slug)) ?? notFound();
  const top = [...new Set([...a.rareSkins, ...a.heroSkins])].slice(0, 4).join(", ");
  const description = `${a.rank} Mobile Legends account with ${a.totalSkins} skins${top ? `, including ${top}` : ""}. ${rupees(a.price)}.`;
  return {
    title: a.title,
    description,
    alternates: { canonical: `/accounts/${a.slug}` },
    openGraph: { title: a.title, description, images: a.shots[0] ? [{ url: `/img/${a.shots[0].id}`, width: a.shots[0].width, height: a.shots[0].height }] : undefined },
  };
}

export default async function AccountPage({ params }: PageProps<"/accounts/[slug]">) {
  const a = (await getAccount((await params).slug)) ?? notFound();
  const [user, cart, settings, related] = await Promise.all([getUser(), cartIds(), getSettings(), relatedAccounts(a)]);
  const saved = user ? (await db.select().from(wishlist).where(and(eq(wishlist.userId, user.id), eq(wishlist.accountId, a.id)))).length > 0 : false;
  const inCart = cart.includes(a.id);
  const open = a.status === "available";
  const emiOn = a.emiEnabled && settings.emiDelivery;
  const emi = emiPlan(a.price, a.emiMonths, a.emiFeePercent);
  const url = `${SITE.url}/accounts/${a.slug}`;
  const specs: [string, React.ReactNode][] = [
    ["Rank", a.rank],
    ["Total skins", a.totalSkins],
    ...(a.heroCount ? [["Heroes", a.heroCount] as [string, number]] : []),
    ...(a.accountLevel ? [["Account level", a.accountLevel] as [string, number]] : []),
    ["Category", <Link key="c" href={`/category/${a.categorySlug}`} className="link">{a.category}</Link>],
    ...(a.bindInfo ? [["Login type", a.bindInfo] as [string, string]] : []),
    ["Delivery", a.deliveryMode === "automatic" ? "Automatic, right after payment" : "By our team, after we check the payment"],
  ];
  const buy = open ? <Link href={`/checkout?buy=${a.slug}`} className="btn-main h-12 flex-1">Buy now</Link> : <span className="btn-side h-12 flex-1 opacity-60">{STATUS_LABEL[a.status]}</span>;

  return (
    <div className="wrap pt-4 lg:pt-8">
      <Remember id={a.id} />
      <JsonLd data={{
        "@type": "Product", name: a.title, url, category: a.category,
        description: a.description || tierSummary(a.tiers, a.totalSkins),
        ...(a.shots.length ? { image: a.shots.map((s) => `${SITE.url}/img/${s.id}`) } : {}),
        additionalProperty: [["Rank", a.rank], ["Total skins", a.totalSkins], ["Heroes", a.heroCount], ["Account level", a.accountLevel]].filter(([, v]) => v).map(([name, value]) => ({ "@type": "PropertyValue", name, value })),
        offers: { "@type": "Offer", url, price: a.price, priceCurrency: "INR", availability: `https://schema.org/${open ? "InStock" : "SoldOut"}`, seller: { "@type": "Organization", name: SITE.name } },
      }} />
      <JsonLd data={{ "@type": "BreadcrumbList", itemListElement: [["Accounts", "/accounts"], [a.category, `/category/${a.categorySlug}`], [a.title, `/accounts/${a.slug}`]].map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: SITE.url + path })) }} />
      <nav aria-label="Breadcrumb" className="mb-4 flex min-w-0 gap-2 text-sm text-mute">
        <Link href="/accounts" transitionTypes={["back"]} className="flex items-center gap-1.5 hover:text-ink"><ArrowLeft size={16} strokeWidth={1.5} aria-hidden="true" className="lg:hidden" />Accounts</Link><span aria-hidden="true">/</span>
        <Link href={`/category/${a.categorySlug}`} className="hover:text-ink">{a.category}</Link>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-10">
        <div className="min-w-0 lg:row-span-2">
          {a.shots.length > 0
            ? <ViewTransition name={`art-${a.id}`} share="art" default="none"><div><Gallery shots={a.shots} title={a.title} /></div></ViewTransition>
            : <p className="card px-4 py-3 text-sm text-mute">No screenshots yet. <Link className="link" href="/contact">Ask us for some</Link> before you buy.</p>}

          <section className="mosaic-scope mt-6">
            <div className="overflow-hidden rounded-2xl border border-line bg-deep">
              {a.shots.length
                ? <Tray className="p-3 sm:p-5"><Mosaic tiers={a.tiers} total={a.totalSkins} aspect={2.2} setIn className="w-full" /></Tray>
                : <ViewTransition name={`art-${a.id}`} share="art" default="none"><div><Tray className="p-3 sm:p-5"><Mosaic tiers={a.tiers} total={a.totalSkins} className="w-full" /></Tray></div></ViewTransition>}
            </div>
            <div className="mt-3 flex flex-wrap items-baseline gap-x-6"><p className="text-sm text-mute">One stone per skin, bigger for Legend and Collector</p><TierLegend tiers={a.tiers} total={a.totalSkins} /></div>
          </section>
        </div>

        <div className="lg:sticky lg:top-24 lg:col-start-2 lg:self-start">
          <h1 className="text-2xl leading-8 lg:text-[28px] lg:leading-9">{a.title}</h1>
          <p className="mt-2 text-soft">{a.rank}, {a.totalSkins} skins</p>
          <p className="mt-5 text-[32px] leading-none font-medium">{rupees(a.price)}</p>
          <p className="mt-3 flex items-center gap-2 text-sm text-soft"><span className={`size-2 rounded-full ${open ? "bg-good" : "bg-mute"}`} aria-hidden="true" />{STATUS_LABEL[a.status]}</p>
          <div className="mt-6 hidden gap-3 lg:flex">{buy}</div>
          <BuyExtras id={a.id} slug={a.slug} open={open} inCart={inCart} saved={saved} signedIn={!!user} />
          <div className="mt-6 border-t border-line pt-5 text-sm">
            <h2 className="text-sm text-mute" style={{ fontStretch: "100%" }}>Ways to pay</h2>
            <p className="mt-2 flex justify-between gap-4"><span className="text-soft">In full by UPI, card or net banking</span><span>{rupees(a.price)}</span></p>
            {emiOn && <>
              <p className="mt-2 flex justify-between gap-4"><span className="text-soft">{a.emiMonths} monthly installments</span><span>{rupees(emi.amounts.at(-1)!)} × {a.emiMonths}</span></p>
              <p className="mt-1 text-mute">{rupees(emi.total)} in total{emi.fee ? `, including a ${rupees(emi.fee)} fee` : ", no extra fee"}. The login is delivered after {settings.emiDelivery === "after_first" ? "your first installment" : "your last installment"}.</p>
            </>}
          </div>
          <p className="mt-5 border-t border-line pt-5 text-sm text-mute">Game accounts can be recovered or banned by the publisher. Read <Link href="/refunds" className="link">what we cover</Link> before you buy.</p>
        </div>

        <div className="min-w-0 lg:col-start-1">
          <section>
            <h2 className="text-xl">Account details</h2>
            <dl className="mt-3 grid border-t border-line sm:grid-cols-2 sm:gap-x-10">
              {specs.map(([k, v]) => <div key={k} className="flex justify-between gap-6 border-b border-line py-3"><dt className="text-mute">{k}</dt><dd className="text-right">{v}</dd></div>)}
            </dl>
          </section>
          {a.description && <section className="mt-10"><h2 className="text-xl">About this account</h2><p className="mt-3 max-w-[68ch] whitespace-pre-line text-soft">{a.description}</p></section>}
          {a.rareSkins.length > 0 && <SkinList title="Rare and special skins" skins={a.rareSkins} />}
          {a.heroSkins.length > 0 && <SkinList title="Hero skins" skins={a.heroSkins} />}
          {a.tags.length > 0 && <ul className="mt-10 flex flex-wrap gap-2">{a.tags.map((t) => <li key={t}><Link href={`/accounts?tag=${encodeURIComponent(t)}`} className="flex h-9 items-center rounded-lg border border-line px-3 text-sm text-soft hover:bg-raised">{t}</Link></li>)}</ul>}
        </div>
      </div>

      {related.length > 0 && <section className="mt-16 lg:mt-24"><h2 className="mb-5 text-2xl">Similar accounts</h2><CardGrid rail items={related} emi={Boolean(settings.emiDelivery)} /></section>}

      <div className="fixed inset-x-0 bottom-0 z-20 flex items-center gap-4 border-t border-line bg-card px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:hidden" style={{ viewTransitionName: "tab-bar" }}><span className="leading-5"><span className="block text-lg font-medium">{rupees(a.price)}</span>{emiOn && <span className="block text-xs text-mute">or {rupees(emi.amounts.at(-1)!)} × {a.emiMonths}</span>}</span>{buy}</div>
    </div>
  );
}
