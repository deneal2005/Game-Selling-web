import { and, count, desc, eq, gte, ilike, lte, or, sql } from "drizzle-orm";
import Link from "next/link";
import { z } from "zod";
import { Head, Pager, pageOf, Table, Tabs } from "@/components/admin";
import { AutoSelect } from "@/components/auto-select";
import { Mosaic } from "@/components/mosaic";
import Image from "next/image";
import { requireStaff } from "@/lib/auth";
import { listCategories } from "@/lib/catalog";
import { accountPrivate, accounts, categories, db } from "@/lib/db";
import { profit, rupees } from "@/lib/money";
import { releaseExpired } from "@/lib/orders";
import { stockId } from "@/lib/stock";
import { changeStatus } from "../actions";

export const metadata = { title: "Inventory" };
const SIZE = 50;
const STATUSES = ["available", "reserved", "sold", "unavailable"] as const;
const LABEL = { available: "Available", reserved: "Reserved", sold: "Sold", unavailable: "Unavailable" };

export default async function Inventory({ searchParams }: PageProps<"/admin/inventory">) {
  await requireStaff("admin");
  await releaseExpired();
  const raw = await searchParams;
  const text = z.string().trim().max(100).catch("");
  const q = text.parse(raw.q), category = text.parse(raw.category);
  const [min, max] = [raw.min, raw.max].map((v) => z.coerce.number().int().positive().max(1e8).optional().catch(undefined).parse(v || undefined));
  const status = z.enum(STATUSES).optional().catch(undefined).parse(raw.status);
  const page = pageOf(raw.page);
  const no = q.match(/^(?:stk-?)?0*(\d{1,9})$/i)?.[1];
  const where = and(
    q ? or(ilike(accounts.title, `%${q.replace(/[\\%_]/g, "\\$&")}%`), no ? eq(accountPrivate.stockNo, Number(no)) : undefined) : undefined,
    category ? eq(categories.slug, category) : undefined,
    min ? gte(accounts.price, min) : undefined, max ? lte(accounts.price, max) : undefined,
    status ? eq(accounts.status, status) : undefined,
  );
  const [rows, [{ n }], counts, cats] = await Promise.all([
    db.select({ id: accounts.id, title: accounts.title, price: accounts.price, status: accounts.status, category: categories.name, stockNo: accountPrivate.stockNo, cost: accountPrivate.cost, creds: accountPrivate.credentialsEnc, rank: accounts.rank, totalSkins: accounts.totalSkins, tiers: accounts.tiers, cover: sql<string | null>`(select i.id from images i where i.account_id = ${accounts.id} order by i.position limit 1)` })
      .from(accounts).innerJoin(accountPrivate, eq(accountPrivate.accountId, accounts.id)).innerJoin(categories, eq(categories.id, accounts.categoryId))
      .where(where).orderBy(desc(accountPrivate.stockNo)).limit(SIZE).offset((page - 1) * SIZE),
    db.select({ n: count() }).from(accounts).innerJoin(accountPrivate, eq(accountPrivate.accountId, accounts.id)).innerJoin(categories, eq(categories.id, accounts.categoryId)).where(where),
    db.select({ status: accounts.status, n: count() }).from(accounts).groupBy(accounts.status),
    listCategories(),
  ]);
  const href = (p: number) => `/admin/inventory?${new URLSearchParams({ ...(q && { q }), ...(category && { category }), ...(min && { min: String(min) }), ...(max && { max: String(max) }), ...(status && { status }), page: String(p) })}`;
  return (
    <>
      <Head title="Inventory"><Link href="/admin/inventory/import" className="btn-side btn-sm">Bulk upload</Link><Link href="/admin/inventory/new" className="btn-main btn-sm">Add stock</Link></Head>
      <Tabs base="/admin/inventory" param="status" value={status ?? ""} options={[{ value: "", label: "All", n: counts.reduce((s, c) => s + c.n, 0) }, ...STATUSES.map((s) => ({ value: s, label: LABEL[s], n: counts.find((c) => c.status === s)?.n }))]} />
      <form className="mb-4 grid grid-cols-2 gap-2 sm:flex">
        {status && <input type="hidden" name="status" value={status} />}
        <input name="q" type="search" defaultValue={q} aria-label="Stock ID or title" placeholder="Stock ID or title" className="field col-span-2 h-10 sm:max-w-64" />
        <select name="category" defaultValue={category} aria-label="Category" className="field col-span-2 h-10 sm:max-w-52"><option value="">Any category</option>{cats.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}</select>
        <input name="min" type="number" min={0} defaultValue={min} aria-label="Minimum price" placeholder="Min ₹" className="field h-10 sm:w-28" />
        <input name="max" type="number" min={0} defaultValue={max} aria-label="Maximum price" placeholder="Max ₹" className="field h-10 sm:w-28" />
        <button className="btn-side col-span-2 h-10">Search</button>
      </form>
      <Table
        head={["Stock ID", "Art", "Account", "Category", ">Cost", ">Price", ">Profit", "Login", "Status"]}
        empty="No stock matches"
        rows={rows.map((r) => ({ key: r.id, cells: [
          <span key="s" className="whitespace-nowrap text-soft">{stockId(r.stockNo)}</span>,
          <span key="a" className="relative grid aspect-[16/10] w-16 place-items-center overflow-hidden rounded-md bg-deep">{r.cover ? <Image src={`/img/${r.cover}`} alt="" fill sizes="64px" className="object-cover" /> : <Mosaic tiers={r.tiers} total={r.totalSkins} className="max-h-full w-full p-0.5" />}</span>,
          <Link key="t" href={`/admin/inventory/${r.id}`} className="row-link block min-w-48">{r.title}<span className="block text-xs text-mute">{r.rank}, {r.totalSkins} skins</span></Link>,
          <span key="c" className="whitespace-nowrap text-soft">{r.category}</span>,
          rupees(r.cost), rupees(r.price),
          <span key="p" className={profit(r.cost, r.price) < 0 ? "text-bad" : ""}>{rupees(profit(r.cost, r.price))}</span>,
          r.creds ? "Stored" : <span key="n" className="text-warn">Missing</span>,
          <AutoSelect key={`f${r.status}`} action={changeStatus} name="status" value={r.status} hidden={{ id: r.id }} options={STATUSES.map((x) => ({ value: x, label: LABEL[x] }))} label={`Status of ${r.title}`} done={`${stockId(r.stockNo)} updated`} className="w-36" />,
        ] }))}
      />
      <Pager page={page} size={SIZE} total={n} href={href} />
    </>
  );
}
