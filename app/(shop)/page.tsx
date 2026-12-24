import { ArrowRight, ArrowUpRight, Eye, Search, Star } from "lucide-react";
import Form from "next/form";
import Image, { getImageProps } from "next/image";
import Link from "next/link";
import { Stone } from "@/components/art";
import { CardGrid, Rack } from "@/components/card-grid";
import { JsonLd } from "@/components/json-ld";
import { recentIds } from "@/lib/cart";
import { accountsByIds, featuredAccounts, filterOptions, listCategories, newestAccounts, publishedReviews, tierCounts } from "@/lib/catalog";
import { releaseExpired } from "@/lib/orders";
import { getSettings } from "@/lib/settings";
import { RESERVE_MINUTES, SITE } from "@/lib/site";
import { relicSrc, TIERS } from "@/lib/tiers";

export const metadata = { alternates: { canonical: "/" } };
const art = (name: string) => `${process.env.BASE}/art/${name}.webp`;

function Shelf({ title, note, href, children }: { title: string; note?: string; href?: string; children: React.ReactNode }) {
  return (
    <section className="wrap mt-20 lg:mt-32">
      <div className="mb-6 flex items-end justify-between gap-4 lg:mb-10">
        <div><h2 className="display text-[32px] lg:text-[52px]">{title}</h2>{note && <p className="mt-3 max-w-[46ch] text-soft lg:text-lg">{note}</p>}</div>
        {href && <Link href={href} className="btn-side btn-sm shrink-0 rounded-full!">See all<ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" /></Link>}
      </div>
      {children}
    </section>
  );
}

/** A wide scene from lg up and a tall one below, so neither is cropped to fit. */
function HeroArt() {
  const common = { alt: "", sizes: "100vw", loading: "eager" as const, fetchPriority: "high" as const };
  const { props: wide } = getImageProps({ ...common, src: art("hero-wide"), width: 2000, height: 1125 });
  const { props: tall } = getImageProps({ ...common, src: art("hero-tall"), width: 1080, height: 1560 });
  return (
    <picture>
      <source media="(min-width: 1024px)" srcSet={wide.srcSet ?? wide.src} sizes="100vw" />
      {/* eslint-disable-next-line jsx-a11y/alt-text -- the empty alt is in the props */}
      <img {...tall} className="hero-art absolute inset-x-0 top-7 h-auto w-full sm:top-0 sm:h-[74svh] sm:object-cover sm:object-[50%_4%] lg:h-full lg:object-[100%_0%]" />
    </picture>
  );
}

export default async function Home() {
  await releaseExpired();
  const [featured, newest, categories, reviews, settings, recent, options, tiers] = await Promise.all([
    featuredAccounts(5), newestAccounts(9), listCategories(), publishedReviews(3), getSettings(), recentIds().then(accountsByIds), filterOptions(), tierCounts(),
  ]);
  const emi = Boolean(settings.emiDelivery);
  // Each account shows up once above "You looked at", so its art has a single place to travel from.
  const fresh = newest.filter((a) => !featured.some((p) => p.id === a.id)).slice(0, 8);
  const wanted = [...new Set([...featured.flatMap((a) => a.rareSkins), ...options.skins])].slice(0, 7);
  return (
    <>
      <JsonLd data={{ "@type": "Organization", name: SITE.name, url: SITE.url, description: SITE.description }} />
      <JsonLd data={{ "@type": "WebSite", name: SITE.name, url: SITE.url, potentialAction: { "@type": "SearchAction", target: `${SITE.url}/accounts?q={search_term_string}`, "query-input": "required name=search_term_string" } }} />
      <section className="hero relative overflow-hidden bg-deep">
        <HeroArt />
        <div className="hero-fade absolute inset-0" aria-hidden="true" />
        <div className="wrap relative flex flex-col justify-end pt-[118vw] pb-4 sm:pt-[52svh] lg:min-h-[min(1000px,95svh)] lg:justify-center lg:pt-24 lg:pb-16">
          <h1 className="display text-[clamp(30px,9.1vw,72px)] lg:text-[clamp(64px,5.9vw,104px)]">Skip the<br className="max-lg:hidden" /> grind.<br />Keep the<br className="max-lg:hidden" /> skins.</h1>
          <p className="mt-4 max-w-[34rem] text-base leading-6 text-soft lg:mt-6 lg:max-w-[30rem] lg:text-xl lg:leading-8">Ready-made Mobile Legends accounts. See the rank and every listed skin first, then get the login on your own order page.</p>
          <div className="mt-6 flex gap-3 lg:mt-9">
            <Link href="/accounts" className="btn-main h-13 flex-1 rounded-2xl! px-6 text-base! sm:flex-none lg:h-14 lg:px-8">Browse accounts</Link>
            <Link href="/faq" className="btn-glass h-13 flex-1 rounded-2xl! px-6 text-base! sm:flex-none lg:h-14 lg:px-8">How it works</Link>
          </div>
        </div>
      </section>

      <section className="wrap relative mt-6 lg:-mt-6">
        <div className="card p-3 lg:flex lg:items-center lg:gap-4 lg:p-4">
          <Form action="/accounts" role="search" className="relative lg:w-[420px] lg:shrink-0">
            <Search size={18} strokeWidth={1.75} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-mute" />
            <input name="q" type="search" required enterKeyHint="search" aria-label="Which hero or skin are you after" placeholder="Hero or skin name" className="field h-13 pr-22 pl-11" />
            <button className="btn-side btn-sm absolute top-1/2 right-2 -translate-y-1/2">Find</button>
          </Form>
          {wanted.length > 0 && (
            <ul className="no-bar -mx-3 mt-3 flex gap-2 overflow-x-auto px-3 lg:mx-0 lg:mt-0 lg:min-w-0 lg:px-0" aria-label="Skins on sale now">
              {wanted.map((s) => <li key={s} className="shrink-0"><Link href={`/accounts?skin=${encodeURIComponent(s)}`} className="flex h-10 items-center rounded-full border border-line px-4 text-sm text-soft transition-[color,background-color,transform] hover:bg-raised hover:text-ink active:scale-[0.97]">{s}</Link></li>)}
            </ul>
          )}
        </div>
      </section>

      {featured.length > 0 && <Shelf title="Featured" href="/accounts?sort=featured"><Rack items={featured} /></Shelf>}

      <Shelf title="Start from the rarest skin" note="The material tells you what an account is known for. Gold is Legend, crimson is Collector.">
        <ul className="rail tiers-rail sm:grid sm:grid-cols-5 sm:gap-4">
          {TIERS.map((t, i) => (
            <li key={t.key}>
              <Link href={`/accounts?tier=${t.key}`} className="art group block aspect-[3/4] rounded-3xl transition-transform active:scale-[0.98]">
                <Image src={relicSrc(t.key, [0, 1, 3, 4, 2][i])} alt="" fill sizes="(min-width:640px) 20vw, 46vw" className="object-cover" />
                <span className="shade" />
                <span className="absolute inset-x-4 bottom-4 lg:inset-x-5 lg:bottom-5"><span className="flex items-center gap-2 text-lg font-semibold lg:text-xl" style={{ fontStretch: "118%" }}><Stone tier={t.key} className="size-2.5" />{t.label}</span><span className="mt-1 block text-sm text-soft">{tiers[t.key]} {tiers[t.key] === 1 ? "account" : "accounts"}</span></span>
              </Link>
            </li>
          ))}
        </ul>
      </Shelf>

      {fresh.length > 0 && <Shelf title="Just added" href="/accounts?sort=new"><CardGrid items={fresh} emi={emi} /></Shelf>}

      <Shelf title="Pick by how you play">
        <ul className="border-t border-line">
          {categories.map((c) => (
            <li key={c.id} className="border-b border-line">
              <Link href={`/category/${c.slug}`} className="group flex items-center gap-4 py-5 transition-opacity active:opacity-60 lg:py-7">
                <span className="min-w-0 flex-1 lg:grid lg:grid-cols-2 lg:items-center lg:gap-8"><span className="block text-xl font-semibold transition-transform duration-300 lg:text-[32px] lg:leading-10 lg:group-hover:translate-x-3" style={{ fontStretch: "118%" }}>{c.name}</span><span className="mt-1 block text-sm text-mute lg:mt-0 lg:text-base">{c.description}</span></span>
                <span className="text-sm whitespace-nowrap text-soft">{c.available} for sale</span>
                <ArrowUpRight size={20} strokeWidth={1.75} aria-hidden="true" className="text-mute transition-colors group-hover:text-gold" />
              </Link>
            </li>
          ))}
        </ul>
      </Shelf>

      <section className="wrap mt-20 lg:mt-32">
        <div className="grid gap-10 overflow-hidden rounded-3xl border border-line bg-card p-6 sm:p-10 lg:grid-cols-2 lg:gap-16 lg:p-16">
          <div>
            <h2 className="display text-[32px] lg:text-[52px]">From payment to playing</h2>
            <ol className="mt-8 grid gap-7 lg:mt-12">
              {[["Check it", "Rank, screenshots and skin split are on the page. Ask us for anything that is missing."], ["Pay with a hold on it", `Checkout keeps the account for you for ${RESERVE_MINUTES} minutes. Card and UPI details go to the payment provider, not to us.`], ["Take it over", "The login opens on your order page, never in a chat. Change the password and linked email first."]].map(([t, d], i) => (
                <li key={t} className="flex gap-5"><span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full border border-edge text-base font-semibold">{i + 1}</span><div><h3 className="text-lg lg:text-xl">{t}</h3><p className="mt-1 max-w-[46ch] text-soft">{d}</p></div></li>
              ))}
            </ol>
          </div>
          {/* A drawing of the order page. The details in it are made up. */}
          <div aria-hidden="true" className="relative -mx-6 -mb-6 min-h-[340px] sm:mx-0 sm:mb-0">
            <div className="art absolute inset-0 rounded-3xl max-sm:rounded-none"><Image src={relicSrc("legend", 3)} alt="" fill sizes="(min-width:1024px) 600px, 100vw" className="object-cover" /><div className="shade" /></div>
            <div className="absolute inset-x-5 bottom-5 rounded-2xl border border-white/12 bg-deep/80 p-4 backdrop-blur-md sm:inset-x-8 sm:bottom-8 sm:p-5">
              <p className="flex items-center justify-between text-sm"><span className="text-soft">Your order</span><span className="flex items-center gap-2 font-medium"><span className="size-2 rounded-full bg-good" />Delivered</span></p>
              {[["Email", "••••••••@•••••.com"], ["Password", "••••••••••••"]].map(([k, v]) => <p key={k} className="mt-3 flex justify-between border-t border-line pt-3 text-sm"><span className="text-mute">{k}</span><span>{v}</span></p>)}
              <p className="btn-main mt-4 w-full"><Eye size={17} strokeWidth={1.75} />Show login</p>
            </div>
          </div>
        </div>
      </section>

      {recent.length > 0 && <Shelf title="You looked at"><CardGrid rail items={recent.slice(0, 4)} emi={emi} morph={false} /></Shelf>}

      {reviews.length > 0 && (
        <Shelf title="From buyers">
          <div className="rail gap-4 sm:grid lg:grid-cols-3">
            {reviews.map((r) => (
              <figure key={r.id} className="card p-6">
                <div className="flex gap-1" role="img" aria-label={`${r.rating} out of 5`}>{Array.from({ length: 5 }, (_, i) => <Star key={i} size={17} strokeWidth={1.5} className={i < r.rating ? "fill-gold text-gold" : "text-mute"} aria-hidden="true" />)}</div>
                <blockquote className="mt-4 text-lg leading-7">{r.body}</blockquote>
                <figcaption className="mt-4 text-sm text-mute">{r.name}, delivered order</figcaption>
              </figure>
            ))}
          </div>
        </Shelf>
      )}
    </>
  );
}
