import { Search } from "lucide-react";
import Form from "next/form";
import Link from "next/link";
import { CardGrid, Empty } from "@/components/account-card";
import { LinkPending } from "@/components/link-pending";
import { filterOptions, listCategories, PAGE_SIZE, searchAccounts, SORTS, type Filters } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import { RANKS } from "@/lib/tiers";
import { FilterForm } from "./filter-form";

type Query = Record<string, string | string[] | undefined>;
const toParams = (q: Query, over: Query = {}) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...q, ...over })) for (const x of [v].flat()) if (x) p.append(k, x);
  const s = p.toString();
  return s ? `?${s}` : "";
};

const Check = ({ name, value, label, on }: { name: string; value: string; label: string; on: boolean }) => (
  <label className="flex min-h-9 items-center gap-2.5 text-sm text-soft"><input type="checkbox" name={name} value={value} defaultChecked={on} />{label}</label>
);
const Group = ({ title, open, children }: { title: string; open?: boolean; children: React.ReactNode }) => (
  <details open={open} className="group border-t border-line">
    <summary className="flex min-h-11 items-center justify-between text-sm">{title}<span aria-hidden="true" className="text-mute group-open:hidden">Show</span></summary>
    <div className="pb-4">{children}</div>
  </details>
);

export async function Marketplace({ f, query, base, fixedCategory }: { f: Filters; query: Query; base: string; fixedCategory?: boolean }) {
  const [{ rows, total }, options, categories, settings] = await Promise.all([searchAccounts(f), filterOptions(), listCategories(), getSettings()]);
  const emi = Boolean(settings.emiDelivery);
  const pages = Math.ceil(total / PAGE_SIZE);
  const active: { label: string; without: Query }[] = [
    ...(f.q ? [{ label: `Search: ${f.q}`, without: { q: undefined } }] : []),
    ...(f.category && !fixedCategory ? [{ label: categories.find((c) => c.slug === f.category)?.name ?? f.category, without: { category: undefined } }] : []),
    ...(f.min ? [{ label: `From ₹${f.min.toLocaleString("en-IN")}`, without: { min: undefined } }] : []),
    ...(f.max ? [{ label: `Up to ₹${f.max.toLocaleString("en-IN")}`, without: { max: undefined } }] : []),
    ...(f.skins ? [{ label: `${f.skins}+ skins`, without: { skins: undefined } }] : []),
    ...f.skin.map((s) => ({ label: s, without: { skin: f.skin.filter((x) => x !== s) } })),
    ...f.rank.map((s) => ({ label: s, without: { rank: f.rank.filter((x) => x !== s) } })),
    ...f.tag.map((s) => ({ label: s, without: { tag: f.tag.filter((x) => x !== s) } })),
    ...(f.rare ? [{ label: "Has rare skins", without: { rare: undefined } }] : []),
    ...(f.emi ? [{ label: "EMI", without: { emi: undefined } }] : []),
  ];
  return (
    <>
      <nav aria-label="Categories" className="no-bar -mx-4 mt-5 flex gap-2 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
        {[{ slug: "", name: "All" }, ...categories].map((c) => {
          const on = c.slug === (fixedCategory ? f.category : "");
          return <Link key={c.slug} href={c.slug ? `/category/${c.slug}` : "/accounts"} aria-current={on ? "page" : undefined} className={`relative flex h-10 shrink-0 items-center overflow-hidden rounded-lg border px-3.5 text-sm transition-[color,background-color,transform] active:scale-[0.97] ${on ? "border-ink bg-ink font-medium text-deep" : "border-line text-soft hover:bg-raised hover:text-ink"}`}>{c.name}<LinkPending className="bottom-0" /></Link>;
        })}
      </nav>
    <div className="mt-4 lg:mt-6 lg:grid lg:grid-cols-[248px_1fr] lg:gap-8">
      {/* A new key remounts the uncontrolled fields when a filter is removed by link */}
      <FilterForm key={toParams(query)} action={base} count={active.length} quick={
        <Form action={base} role="search" className="relative">
          <Search size={16} strokeWidth={1.5} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-mute" />
          <input type="search" name="q" defaultValue={f.q} aria-label="Search accounts" placeholder="Hero, skin or rank" enterKeyHint="search" className="field pl-9" />
          {Object.entries(query).filter(([k]) => k !== "q" && k !== "page").flatMap(([k, v]) => [v].flat().map((x) => x && <input key={k + x} type="hidden" name={k} value={x} />))}
        </Form>
      }>
        <div className="grid gap-4 pb-4">
          <label className="hidden gap-1.5 text-sm text-soft lg:grid">Search<input type="search" name="q" defaultValue={f.q} placeholder="Hero, skin or rank" className="field" /></label>
          <label className="grid gap-1.5 text-sm text-soft">Sort by
            <select name="sort" defaultValue={f.sort} className="field">{Object.entries(SORTS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          </label>
          <fieldset><legend className="mb-1.5 text-sm text-soft">Price in ₹</legend>
            <div className="grid grid-cols-2 gap-2">
              <input name="min" type="number" inputMode="numeric" min={0} defaultValue={f.min} placeholder="Min" aria-label="Minimum price" className="field" />
              <input name="max" type="number" inputMode="numeric" min={0} defaultValue={f.max} placeholder="Max" aria-label="Maximum price" className="field" />
            </div>
          </fieldset>
          <label className="grid gap-1.5 text-sm text-soft">At least this many skins<input name="skins" type="number" inputMode="numeric" min={0} defaultValue={f.skins} className="field" /></label>
          <label className="grid gap-1.5 text-sm text-soft">Has this skin
            <input name="skin" list="skins" autoComplete="off" placeholder="Start typing a hero" className="field" />
            <datalist id="skins">{options.skins.map((s) => <option key={s} value={s} />)}</datalist>
          </label>
          {f.skin.map((s) => <input key={s} type="hidden" name="skin" value={s} />)}
          <div>
            <Check name="rare" value="1" label="Has rare skins" on={!!f.rare} />
            {emi && <Check name="emi" value="1" label="EMI available" on={!!f.emi} />}
          </div>
        </div>
        {!fixedCategory && (
          <Group title="Category" open={!!f.category}>
            {[{ slug: "", name: "Any" }, ...categories].map((c) => <label key={c.slug} className="flex min-h-9 items-center gap-2.5 text-sm text-soft"><input type="radio" name="category" value={c.slug} defaultChecked={f.category === c.slug} />{c.name}</label>)}
          </Group>
        )}
        <Group title="Rank" open={f.rank.length > 0}>{RANKS.map((r) => <Check key={r} name="rank" value={r} label={r} on={f.rank.includes(r)} />)}</Group>
        {options.tags.length > 0 && <Group title="Tags" open={f.tag.length > 0}>{options.tags.map((t) => <Check key={t} name="tag" value={t} label={t} on={f.tag.includes(t)} />)}</Group>}
      </FilterForm>

      <div className="results mt-4 min-w-0 lg:mt-0">
        <div className="mb-4 flex min-h-9 flex-wrap items-center gap-2 text-sm">
          <p className="mr-2 text-soft" role="status">{total} {total === 1 ? "account" : "accounts"} for sale</p>
          {active.map((a) => (
            <Link key={a.label} href={`${base}${toParams(query, { ...a.without, page: undefined })}`} className="flex h-9 items-center gap-2 rounded-lg border border-line bg-raised px-3 hover:bg-hover">
              <span className="sr-only">Remove filter </span>{a.label}<span aria-hidden="true" className="text-mute">×</span>
            </Link>
          ))}
          {active.length > 1 && <Link href={base} className="px-2 py-2 text-soft hover:text-ink">Clear all</Link>}
        </div>
        {rows.length ? <CardGrid items={rows} emi={emi} priority /> : (
          <Empty title="No account matches all of that">
            <p>Drop a filter or two, or tell us what you want and we will message you when one comes in.</p>
            <div className="mt-4 flex flex-wrap gap-3"><Link href={base} className="btn-main">Clear filters</Link><Link href="/contact" className="btn-side">Ask for an account</Link></div>
          </Empty>
        )}
        {pages > 1 && (
          <nav aria-label="Pages" className="mt-8 flex items-center justify-between gap-4 text-sm text-soft">
            {f.page > 1 ? <Link className="btn-side" href={`${base}${toParams(query, { page: String(f.page - 1) })}`}>Previous</Link> : <span />}
            Page {f.page} of {pages}
            {f.page < pages ? <Link className="btn-side" href={`${base}${toParams(query, { page: String(f.page + 1) })}`}>Next</Link> : <span />}
          </nav>
        )}
      </div>
    </div>
    </>
  );
}
