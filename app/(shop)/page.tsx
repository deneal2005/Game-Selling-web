import { ArrowRight, Star } from "lucide-react";
import Link from "next/link";
import { CardGrid } from "@/components/account-card";
import { JsonLd } from "@/components/json-ld";
import { Mosaic, TierLegend } from "@/components/mosaic";
import { recentIds } from "@/lib/cart";
import { accountsByIds, featuredAccounts, listCategories, newestAccounts, publishedReviews } from "@/lib/catalog";
import { rupees } from "@/lib/money";
import { releaseExpired } from "@/lib/orders";
import { getSettings } from "@/lib/settings";
import { SITE } from "@/lib/site";
import { TIERS } from "@/lib/tiers";

export const metadata = { alternates: { canonical: "/" } };

function Shelf({ title, href, children }: { title: string; href?: string; children: React.ReactNode }) {
  return (
    <section className="wrap mt-16 lg:mt-24">
      <div className="mb-5 flex items-baseline justify-between gap-4">
        <h2 className="text-2xl">{title}</h2>
        {href && <Link href={href} className="flex items-center gap-1.5 py-2 text-sm text-soft hover:text-ink">See all<ArrowRight size={16} strokeWidth={1.5} aria-hidden="true" /></Link>}
      </div>
      {children}
    </section>
  );
}

export default async function Home() {
  await releaseExpired();
  const [featured, newest, categories, reviews, settings, recent] = await Promise.all([
    featuredAccounts(5), newestAccounts(8), listCategories(), publishedReviews(3), getSettings(), recentIds().then(accountsByIds),
  ]);
  const emi = Boolean(settings.emiDelivery);
  const hero = [...featured, ...newest].find((a) => TIERS.some((t) => a.tiers[t.key]));
  return (
    <>
      <JsonLd data={{ "@type": "Organization", name: SITE.name, url: SITE.url, description: SITE.description }} />
      <JsonLd data={{ "@type": "WebSite", name: SITE.name, url: SITE.url, potentialAction: { "@type": "SearchAction", target: `${SITE.url}/accounts?q={search_term_string}`, "query-input": "required name=search_term_string" } }} />
      <section className="border-b border-line bg-deep">
        <div className="wrap grid items-center gap-10 py-10 lg:min-h-[min(640px,calc(100vh-4rem))] lg:grid-cols-[5fr_7fr] lg:gap-14 lg:py-12">
          <div className="rise">
            <h1 className="text-[40px] leading-[1.05] font-medium tracking-[-0.02em] sm:text-5xl xl:text-[60px]">Every skin counted before you pay</h1>
            <p className="mt-5 max-w-[34rem] text-lg leading-7 text-soft">Ready-made Mobile Legends accounts. See the rank, the screenshots and the full skin split first, then get the login on your order page.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/accounts" className="btn-main h-12 px-5">Browse accounts</Link>
              <Link href="/faq" className="btn-side h-12 px-5">How buying works</Link>
            </div>
          </div>
          {hero && (
            <div className="mosaic-scope rise min-w-0" style={{ animationDelay: "60ms" }}>
              <Link href={`/accounts/${hero.slug}`} className="block rounded-lg">
                <Mosaic tiers={hero.tiers} total={hero.totalSkins} aspect={1.75} className="w-full" />
              </Link>
              <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                <Link href={`/accounts/${hero.slug}`} className="font-medium hover:underline hover:underline-offset-4">{hero.title}</Link>
                <span className="text-soft">{hero.totalSkins} skins, one stone each. <span className="text-ink">{rupees(hero.price)}</span></span>
              </div>
              <TierLegend tiers={hero.tiers} total={hero.totalSkins} className="mt-2" />
            </div>
          )}
        </div>
      </section>

      {featured.length > 1 && <Shelf title="Featured accounts" href="/accounts?sort=featured"><CardGrid items={featured.filter((a) => a.id !== hero?.id).slice(0, 4)} emi={emi} /></Shelf>}

      <Shelf title="Pick by category">
        <ul className="grid gap-x-10 border-t border-line lg:grid-cols-2">
          {categories.map((c) => (
            <li key={c.id} className="border-b border-line">
              <Link href={`/category/${c.slug}`} className="group flex items-center gap-4 py-4">
                <span className="min-w-0 flex-1"><span className="block text-lg">{c.name}</span><span className="block text-sm text-mute">{c.description}</span></span>
                <span className="text-sm text-soft">{c.available} for sale</span>
                <ArrowRight size={16} strokeWidth={1.5} aria-hidden="true" className="text-mute transition-colors group-hover:text-ink" />
              </Link>
            </li>
          ))}
        </ul>
      </Shelf>

      <Shelf title="Recently added" href="/accounts?sort=new"><CardGrid items={newest} emi={emi} /></Shelf>
      {recent.length > 0 && <Shelf title="You looked at"><CardGrid items={recent.slice(0, 4)} emi={emi} /></Shelf>}

      {reviews.length > 0 && (
        <Shelf title="From buyers">
          <div className="grid gap-4 lg:grid-cols-3">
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
