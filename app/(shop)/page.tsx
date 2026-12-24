import { ArrowRight, KeyRound, Search, ShieldCheck, Star } from "lucide-react";
import Form from "next/form";
import Link from "next/link";
import { ViewTransition } from "react";
import { CardGrid } from "@/components/account-card";
import { JsonLd } from "@/components/json-ld";
import { CountUp, Mosaic, TierLegend } from "@/components/mosaic";
import { Tray } from "@/components/tray";
import { recentIds } from "@/lib/cart";
import { accountsByIds, featuredAccounts, filterOptions, listCategories, newestAccounts, publishedReviews } from "@/lib/catalog";
import { rupees } from "@/lib/money";
import { releaseExpired } from "@/lib/orders";
import { getSettings } from "@/lib/settings";
import { RESERVE_MINUTES, SITE } from "@/lib/site";
import { TIERS } from "@/lib/tiers";

export const metadata = { alternates: { canonical: "/" } };

function Shelf({ title, href, children }: { title: string; href?: string; children: React.ReactNode }) {
  return (
    <section className="wrap mt-14 lg:mt-24">
      <div className="mb-4 lg:mb-5 flex items-baseline justify-between gap-4">
        <h2 className="text-2xl">{title}</h2>
        {href && <Link href={href} className="flex items-center gap-1.5 py-2 text-sm text-soft hover:text-ink">See all<ArrowRight size={16} strokeWidth={1.5} aria-hidden="true" /></Link>}
      </div>
      {children}
    </section>
  );
}

export default async function Home() {
  await releaseExpired();
  const [featured, newest, categories, reviews, settings, recent, options] = await Promise.all([
    featuredAccounts(5), newestAccounts(8), listCategories(), publishedReviews(3), getSettings(), recentIds().then(accountsByIds), filterOptions(),
  ]);
  const emi = Boolean(settings.emiDelivery);
  const hero = [...featured, ...newest].find((a) => TIERS.some((t) => a.tiers[t.key]));
  // Each account shows up once above "You looked at", so its art has a single place to travel from.
  const picks = featured.filter((a) => a.id !== hero?.id).slice(0, 4);
  const fresh = newest.filter((a) => a.id !== hero?.id && !picks.some((p) => p.id === a.id));
  return (
    <>
      <JsonLd data={{ "@type": "Organization", name: SITE.name, url: SITE.url, description: SITE.description }} />
      <JsonLd data={{ "@type": "WebSite", name: SITE.name, url: SITE.url, potentialAction: { "@type": "SearchAction", target: `${SITE.url}/accounts?q={search_term_string}`, "query-input": "required name=search_term_string" } }} />
      <section className="overflow-hidden border-b border-line bg-deep">
        <div className="wrap grid items-center gap-8 pt-8 pb-10 lg:min-h-[min(720px,calc(100vh-4rem))] lg:grid-cols-[minmax(0,6fr)_minmax(0,8fr)] lg:gap-12 lg:py-12">
          <div>
            <h1 className="text-[40px] leading-[1.03] font-medium tracking-[-0.02em] sm:text-5xl xl:text-[58px]">Every skin counted before you pay</h1>
            <p className="rise mt-4 max-w-[34rem] text-base leading-6 text-soft sm:text-lg sm:leading-7 lg:mt-5" style={{ animationDelay: "50ms" }}>Ready-made Mobile Legends accounts. See the rank, screenshots and full skin split first, then get the login on your order page.</p>
            <div className="rise mt-6 flex gap-3 lg:mt-8" style={{ animationDelay: "100ms" }}>
              <Link href="/accounts" className="btn-main h-12 flex-1 px-5 sm:flex-none">Browse accounts</Link>
              <Link href="/faq" className="btn-side h-12 flex-1 px-5 sm:flex-none">How it works</Link>
            </div>
          </div>
          {hero && (
            <div className="mosaic-scope min-w-0">
              <Link href={`/accounts/${hero.slug}`} transitionTypes={["deeper"]} aria-label={`Open ${hero.title}`} className="block rounded-2xl transition-transform active:scale-[0.99]">
                <ViewTransition name={`art-${hero.id}`} share="art" default="none"><div className="overflow-hidden rounded-2xl border border-line bg-deep"><Tray className="p-3 sm:p-5"><Mosaic tiers={hero.tiers} total={hero.totalSkins} aspect={1.6} setIn className="w-full" /></Tray></div></ViewTransition>
              </Link>
              <div className="mt-4 flex items-end justify-between gap-4">
                <p><span className="block text-[44px] leading-none font-medium lg:text-[56px]" style={{ fontStretch: "116%" }}><CountUp to={hero.totalSkins} /></span><span className="mt-1.5 block text-sm whitespace-nowrap text-soft">skins, one stone each</span></p>
                <p className="min-w-0 text-right text-balance"><Link href={`/accounts/${hero.slug}`} className="block text-sm hover:underline hover:underline-offset-4 sm:text-[15px]">{hero.title}</Link><span className="text-soft">{rupees(hero.price)}</span></p>
              </div>
              <TierLegend tiers={hero.tiers} total={hero.totalSkins} className="mt-3 border-t border-line pt-2" />
            </div>
          )}
        </div>
      </section>

      <section className="border-b border-line">
        <div className="wrap grid gap-4 py-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)] lg:items-center lg:gap-14 lg:py-8">
          <Form action="/accounts" role="search" className="relative">
            <Search size={18} strokeWidth={1.5} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-mute" />
            <input name="q" type="search" required enterKeyHint="search" aria-label="Which hero or skin are you after" placeholder="Hero or skin name" className="field h-14 pr-24 pl-11" />
            <button className="btn-main btn-sm absolute top-1/2 right-2.5 -translate-y-1/2">Find</button>
          </Form>
          {options.skins.length > 0 && (
            <ul className="no-bar -mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:flex-wrap lg:px-0" aria-label="Skins on sale now">
              {[...new Set([...(hero?.rareSkins ?? []), ...featured.flatMap((a) => a.rareSkins), ...options.skins])].slice(0, 8).map((s) => <li key={s} className="shrink-0"><Link href={`/accounts?skin=${encodeURIComponent(s)}`} className="flex h-10 items-center rounded-lg border border-line px-3 text-sm text-soft transition-[color,background-color,transform] hover:bg-raised hover:text-ink active:scale-[0.97]">{s}</Link></li>)}
            </ul>
          )}
        </div>
      </section>

      {picks.length > 0 && <Shelf title="Featured accounts" href="/accounts?sort=featured"><CardGrid rail items={picks} emi={emi} /></Shelf>}

      <Shelf title="Pick by category">
        <ul className="grid gap-x-10 border-t border-line lg:grid-cols-2">
          {categories.map((c) => (
            <li key={c.id} className="border-b border-line">
              <Link href={`/category/${c.slug}`} className="group flex items-center gap-4 py-4 transition-opacity active:opacity-60">
                <span className="min-w-0 flex-1"><span className="block text-lg">{c.name}</span><span className="block text-sm text-mute">{c.description}</span></span>
                <span className="text-sm whitespace-nowrap text-soft">{c.available} for sale</span>
                <ArrowRight size={16} strokeWidth={1.5} aria-hidden="true" className="text-mute transition-[color,transform] group-hover:translate-x-1 group-hover:text-ink" />
              </Link>
            </li>
          ))}
        </ul>
      </Shelf>

      {fresh.length > 0 && <Shelf title="Recently added" href="/accounts?sort=new"><CardGrid rail items={fresh.slice(0, 8)} emi={emi} /></Shelf>}

      <Shelf title="From payment to playing">
        <ol className="grid gap-8 border-t border-line pt-6 lg:grid-cols-3 lg:gap-14">
          {([[Search, "Check it", "Rank, screenshots and skin split are on the page. Ask us for anything that is missing."], [ShieldCheck, "Pay with a hold on it", `Checkout keeps the account for you for ${RESERVE_MINUTES} minutes. Card and UPI details go to the payment provider, not to us.`], [KeyRound, "Take it over", "The login opens on your order page, never in a chat. Change the password and linked email first."]] as const).map(([Icon, t, d]) => (
            <li key={t} className="reveal flex gap-4 lg:flex-col"><Icon size={18} strokeWidth={1.5} aria-hidden="true" className="mt-1 shrink-0 text-mute" /><div><h3 className="text-lg">{t}</h3><p className="mt-1 text-soft">{d}</p></div></li>
          ))}
        </ol>
      </Shelf>

      {recent.length > 0 && <Shelf title="You looked at"><CardGrid rail items={recent.slice(0, 4)} emi={emi} morph={false} /></Shelf>}

      {reviews.length > 0 && (
        <Shelf title="From buyers">
          <div className="rail sm:grid gap-4 lg:grid-cols-3">
            {reviews.map((r) => (
              <figure key={r.id} className="card p-5">
                <div className="flex gap-1" role="img" aria-label={`${r.rating} out of 5`}>{Array.from({ length: 5 }, (_, i) => <Star key={i} size={16} strokeWidth={1.5} className={i < r.rating ? "fill-ink" : "text-mute"} aria-hidden="true" />)}</div>
                <blockquote className="mt-3 text-soft">{r.body}</blockquote>
                <figcaption className="mt-3 text-sm text-mute">{r.name}, delivered order</figcaption>
              </figure>
            ))}
          </div>
        </Shelf>
      )}
    </>
  );
}
