import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import Image from "next/image";
import { STATUS_LABEL } from "@/components/account-card";
import { Art, artSrc, shotSrc, TierChip, TierSplit } from "@/components/art";
import { CardGrid } from "@/components/card-grid";
import { JsonLd } from "@/components/json-ld";
import { Remember } from "@/components/remember";
import { cartIds, savedIds } from "@/lib/cart";
import { getAccount, relatedAccounts } from "@/lib/catalog";
import { emiPlan, rupees } from "@/lib/money";
import { getSettings } from "@/lib/settings";
import { SITE } from "@/lib/site";
import { tierSummary } from "@/lib/tiers";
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
    openGraph: { title: a.title, description, images: a.shots[0] ? [{ url: shotSrc(a.shots[0].id), width: a.shots[0].width, height: a.shots[0].height }] : [{ url: artSrc(a), width: 800, height: 1000 }] },
  };
}

export default async function AccountPage({ params }: PageProps<"/accounts/[slug]">) {
  const a = (await getAccount((await params).slug)) ?? notFound();
  const [saved, cart, settings, related] = await Promise.all([savedIds(), cartIds(), getSettings(), relatedAccounts(a)]);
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
  const buy = open ? <Link href={`/checkout?buy=${a.slug}`} className="btn-main h-13 flex-1 text-base!">Buy now</Link> : <span className="btn-side h-12 flex-1 opacity-60">{STATUS_LABEL[a.status]}</span>;

  return (
    <div className="hero stage-page">
      <Remember id={a.id} />
      <JsonLd data={{
        "@type": "Product", name: a.title, url, category: a.category,
        description: a.description || tierSummary(a.tiers, a.totalSkins),
        ...(a.shots.length ? { image: a.shots.map((s) => `${SITE.url}/img/${s.id}.webp`) } : {}),
        additionalProperty: [["Rank", a.rank], ["Total skins", a.totalSkins], ["Heroes", a.heroCount], ["Account level", a.accountLevel]].filter(([, v]) => v).map(([name, value]) => ({ "@type": "PropertyValue", name, value })),
        offers: { "@type": "Offer", url, price: a.price, priceCurrency: "INR", availability: `https://schema.org/${open ? "InStock" : "SoldOut"}`, seller: { "@type": "Organization", name: SITE.name } },
      }} />
      <JsonLd data={{ "@type": "BreadcrumbList", itemListElement: [["Accounts", "/accounts"], [a.category, `/category/${a.categorySlug}`], [a.title, `/accounts/${a.slug}`]].map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: SITE.url + path })) }} />
      <div className="wrap stage-grid">
        {a.shots.length > 0
          ? <ViewTransition name={`art-${a.id}`} share="art" default="none"><div className="stage-shots"><Gallery shots={a.shots} title={a.title} /></div></ViewTransition>
          : (
            <div className="stage">
              <Image src={artSrc(a)} alt="" fill sizes="64px" className="stage-glow" />
              <ViewTransition name={`art-${a.id}`} share="art" default="none"><Art a={a} priority sizes="(min-width:1024px) 860px, 100vw" className="stage-art" /></ViewTransition>
            </div>
          )}

        <div className="stage-buy">
          <nav aria-label="Breadcrumb" className="mb-3 flex min-w-0 gap-2 text-sm text-soft">
            <Link href="/accounts" transitionTypes={["back"]} className="flex items-center gap-1.5 hover:text-ink"><ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />Accounts</Link><span aria-hidden="true" className="text-mute">/</span>
            <Link href={`/category/${a.categorySlug}`} className="hover:text-ink">{a.category}</Link>
          </nav>
          <h1 className="display text-[34px] lg:text-[44px]">{a.title}</h1>
          <p className="mt-3 text-soft">{a.rank}, {a.totalSkins} skins</p>
          <p className="mt-6 text-[34px] leading-none font-semibold lg:text-[40px]" style={{ fontStretch: "118%" }}>{rupees(a.price)}</p>
          <p className="mt-4 flex flex-wrap items-center gap-2 text-sm"><TierChip tiers={a.tiers} /><span className="chip"><span className={`size-2 rounded-full ${open ? "bg-good" : "bg-mute"}`} aria-hidden="true" />{STATUS_LABEL[a.status]}</span></p>
          <div className="mt-7 hidden gap-3 lg:flex">{buy}</div>
          <BuyExtras id={a.id} slug={a.slug} open={open} inCart={inCart} saved={saved?.has(a.id) ?? false} signedIn={!!saved} />
          <div className="card mt-6 p-5 text-sm">
            <h2 className="text-sm text-mute" style={{ fontStretch: "100%", letterSpacing: 0 }}>Ways to pay</h2>
            <p className="mt-3 flex justify-between gap-4"><span className="text-soft">In full by UPI, card or net banking</span><span className="font-medium">{rupees(a.price)}</span></p>
            {emiOn && <>
              <p className="mt-2 flex justify-between gap-4"><span className="text-soft">{a.emiMonths} monthly installments</span><span className="font-medium">{rupees(emi.amounts.at(-1)!)} × {a.emiMonths}</span></p>
              <p className="mt-2 text-mute">{rupees(emi.total)} in total{emi.fee ? `, including a ${rupees(emi.fee)} fee` : ", no extra fee"}. The login is delivered after {settings.emiDelivery === "after_first" ? "your first installment" : "your last installment"}.</p>
            </>}
          </div>
          <p className="mt-4 text-sm text-mute">Game accounts can be recovered or banned by the publisher. Read <Link href="/refunds" className="link">what we cover</Link> before you buy.</p>
        </div>

        <div className="mt-12 min-w-0 lg:col-start-1">
          {!a.shots.length && <p className="mb-10 text-sm text-mute">The picture is our own artwork, not a screenshot. <Link className="link" href="/contact">Ask us for screenshots</Link> before you buy.</p>}
          <section>
            <h2 className="display text-[28px] lg:text-[36px]">{a.totalSkins} skins by rarity</h2>
            <div className="mt-6"><TierSplit tiers={a.tiers} total={a.totalSkins} /></div>
          </section>
          <section className="mt-14">
            <h2 className="display text-[28px] lg:text-[36px]">Account details</h2>
            <dl className="card mt-6 grid gap-px overflow-hidden bg-line! sm:grid-cols-2">
              {specs.map(([k, v]) => <div key={k} className="bg-card px-5 py-4 last:odd:sm:col-span-2"><dt className="text-sm text-mute">{k}</dt><dd className="mt-1 text-[17px] font-medium">{v}</dd></div>)}
            </dl>
          </section>
          {a.description && <section className="mt-14"><h2 className="display text-[28px] lg:text-[36px]">About this account</h2><p className="mt-5 max-w-[68ch] text-base whitespace-pre-line text-soft">{a.description}</p></section>}
          {a.rareSkins.length > 0 && <SkinList title="Rare skins" skins={a.rareSkins} rare />}
          {a.heroSkins.length > 0 && <SkinList title="Hero skins" skins={a.heroSkins} />}
          {a.tags.length > 0 && <ul className="mt-10 flex flex-wrap gap-2">{a.tags.map((t) => <li key={t}><Link href={`/accounts?tag=${encodeURIComponent(t)}`} className="flex h-10 items-center rounded-full border border-line px-4 text-sm text-soft hover:bg-raised">{t}</Link></li>)}</ul>}
        </div>
      </div>

      {related.length > 0 && <section className="wrap mt-20 lg:mt-32"><h2 className="display mb-8 text-[32px] lg:text-[52px]">Similar accounts</h2><CardGrid rail items={related} emi={Boolean(settings.emiDelivery)} /></section>}

      <div className="dock fixed z-20 flex items-center gap-4 p-2.5 pl-5 lg:hidden" style={{ viewTransitionName: "tab-bar" }}><span className="leading-5"><span className="block text-xl font-semibold">{rupees(a.price)}</span>{emiOn && <span className="block text-xs text-mute">or {rupees(emi.amounts.at(-1)!)} × {a.emiMonths}</span>}</span>{buy}</div>
    </div>
  );
}
