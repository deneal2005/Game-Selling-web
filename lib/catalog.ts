import "server-only";
import { and, arrayContains, arrayOverlaps, asc, count, desc, eq, gte, ilike, inArray, lte, ne, or, sql, type SQL } from "drizzle-orm";
import { cache } from "react";
import { z } from "zod";
import { accounts, categories, db, images, reviews, users } from "./db";
import { releaseExpired } from "./orders";
import { TIERS, type TierKey } from "./tiers";

/**
 * Everything customers can read about stock. This file must never touch account_private,
 * which is where the stock number, owner, cost and login details live.
 */
const cover = sql<string | null>`(select i.id from ${images} i where i.account_id = ${accounts.id} order by i.position limit 1)`;
/** When the first picture is a wide screenshot, the first two wide ones. A card stacks them, because one alone would lose its sides. */
const wide = sql<string[] | null>`(select case when (array_agg(i.width > i.height order by i.position))[1]
  then to_json((array_agg(i.id order by i.position) filter (where i.width > i.height))[1:2]) end from ${images} i where i.account_id = ${accounts.id})`;
const card = {
  id: accounts.id, slug: accounts.slug, title: accounts.title, price: accounts.price, totalSkins: accounts.totalSkins,
  rank: accounts.rank, tiers: accounts.tiers, tags: accounts.tags, status: accounts.status, heroSkins: accounts.heroSkins,
  rareSkins: accounts.rareSkins, emiEnabled: accounts.emiEnabled, emiMonths: accounts.emiMonths, emiFeePercent: accounts.emiFeePercent,
  category: categories.name, categorySlug: categories.slug, cover, wide,
};
const cards = () => db.select(card).from(accounts).innerJoin(categories, eq(categories.id, accounts.categoryId)).$dynamic();
export type Card = Awaited<ReturnType<typeof cards>>[number];

export const listCategories = cache(() =>
  db
    .select({
      id: categories.id, slug: categories.slug, name: categories.name, description: categories.description,
      available: count(accounts.id),
    })
    .from(categories)
    .leftJoin(accounts, and(eq(accounts.categoryId, categories.id), eq(accounts.status, "available")))
    .groupBy(categories.id)
    .orderBy(asc(categories.id)));

export const SORTS = {
  new: "Newly added", featured: "Featured", price_asc: "Price, low to high", price_desc: "Price, high to low", skins: "Most skins",
} as const;
const list = z.preprocess((v) => (v == null || v === "" ? [] : [v].flat()), z.array(z.string().max(80)).max(20)).catch([]);
const num = z.coerce.number().int().positive().max(100_000_000).optional().catch(undefined);
export const filterSchema = z.object({
  q: z.string().trim().max(100).catch(""),
  min: num, max: num, skins: num,
  skin: list, tag: list, rank: list,
  category: z.string().max(80).catch(""),
  tier: z.enum(TIERS.map((t) => t.key) as [TierKey]).optional().catch(undefined),
  rare: z.literal("1").optional().catch(undefined),
  emi: z.literal("1").optional().catch(undefined),
  sort: z.enum(Object.keys(SORTS) as [keyof typeof SORTS]).catch("new"),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
});
export type Filters = z.infer<typeof filterSchema>;
export const PAGE_SIZE = 24;

const has = (t: TierKey) => sql<boolean>`(${accounts.tiers} ->> ${t})::int > 0`;

/** How many accounts for sale have at least one skin of each tier. */
export async function tierCounts() {
  const [row] = await db.select(Object.fromEntries(TIERS.map((t) => [t.key, sql<number>`count(*) filter (where ${has(t.key)})`.mapWith(Number)])) as Record<TierKey, SQL<number>>).from(accounts).where(eq(accounts.status, "available"));
  return row;
}

export async function searchAccounts(f: Filters) {
  await releaseExpired();
  const where: (SQL | undefined)[] = [
    eq(accounts.status, "available"),
    ...f.q.toLowerCase().split(/\s+/).filter(Boolean).map((w) => ilike(accounts.searchText, `%${w.replace(/[\\%_]/g, "\\$&")}%`)),
    f.min ? gte(accounts.price, f.min) : undefined,
    f.max ? lte(accounts.price, f.max) : undefined,
    f.skins ? gte(accounts.totalSkins, f.skins) : undefined,
    ...f.skin.map((s) => or(arrayContains(accounts.heroSkins, [s]), arrayContains(accounts.rareSkins, [s]))),
    f.tag.length ? arrayOverlaps(accounts.tags, f.tag) : undefined,
    f.rank.length ? inArray(accounts.rank, f.rank) : undefined,
    f.category ? eq(categories.slug, f.category) : undefined,
    f.tier ? has(f.tier) : undefined,
    f.rare ? sql`cardinality(${accounts.rareSkins}) > 0` : undefined,
    f.emi ? eq(accounts.emiEnabled, true) : undefined,
  ];
  const order = {
    new: [desc(accounts.createdAt)], featured: [desc(accounts.featured), desc(accounts.createdAt)],
    price_asc: [asc(accounts.price)], price_desc: [desc(accounts.price)], skins: [desc(accounts.totalSkins)],
  }[f.sort];
  const [rows, [{ total }]] = await Promise.all([
    cards().where(and(...where)).orderBy(...order, asc(accounts.id)).limit(PAGE_SIZE).offset((f.page - 1) * PAGE_SIZE),
    db.select({ total: count() }).from(accounts).innerJoin(categories, eq(categories.id, accounts.categoryId)).where(and(...where)),
  ]);
  return { rows, total };
}

/** Values for the filter form, taken from what is on sale now. */
export async function filterOptions() {
  const available = eq(accounts.status, "available");
  const [skins, tags] = await Promise.all([
    db.selectDistinct({ v: sql<string>`unnest(${accounts.heroSkins} || ${accounts.rareSkins})` }).from(accounts).where(available),
    db.selectDistinct({ v: sql<string>`unnest(${accounts.tags})` }).from(accounts).where(available),
  ]);
  const sorted = (r: { v: string }[]) => r.map((x) => x.v).sort((a, b) => a.localeCompare(b));
  return { skins: sorted(skins), tags: sorted(tags) };
}

export const getAccount = cache(async (slug: string) => {
  await releaseExpired();
  const [row] = await db
    .select({
      ...card, description: accounts.description, heroCount: accounts.heroCount, accountLevel: accounts.accountLevel,
      bindInfo: accounts.bindInfo, deliveryMode: accounts.deliveryMode, updatedAt: accounts.updatedAt, categoryId: accounts.categoryId,
    })
    .from(accounts)
    .innerJoin(categories, eq(categories.id, accounts.categoryId))
    .where(and(eq(accounts.slug, slug), ne(accounts.status, "unavailable")));
  if (!row) return null;
  const shots = await db
    .select({ id: images.id, width: images.width, height: images.height })
    .from(images)
    .where(eq(images.accountId, row.id))
    .orderBy(asc(images.position));
  return { ...row, shots };
});

/** Same category first, then shared rare skins, then nearest price. */
export const relatedAccounts = (a: { id: string; categoryId: number; price: number; rareSkins: string[] }) =>
  cards()
    .where(and(eq(accounts.status, "available"), ne(accounts.id, a.id)))
    .orderBy(
      desc(sql`(${accounts.categoryId} = ${a.categoryId})::int + (${a.rareSkins.length ? arrayOverlaps(accounts.rareSkins, a.rareSkins) : sql`false`})::int`),
      asc(sql`abs(${accounts.price} - ${a.price})`),
    )
    .limit(4);

export const newestAccounts = (n: number) => cards().where(eq(accounts.status, "available")).orderBy(desc(accounts.createdAt)).limit(n);
export const featuredAccounts = (n: number) =>
  cards().where(and(eq(accounts.status, "available"), eq(accounts.featured, true))).orderBy(desc(accounts.price)).limit(n);

/** Cards by id, in the order given. */
export async function accountsByIds(ids: string[]) {
  const valid = ids.filter((id) => z.uuid().safeParse(id).success);
  if (!valid.length) return [];
  const rows = await cards().where(and(inArray(accounts.id, valid), ne(accounts.status, "unavailable")));
  return valid.flatMap((id) => rows.find((r) => r.id === id) ?? []);
}

export const publishedReviews = (n: number) =>
  db
    .select({ id: reviews.id, rating: reviews.rating, body: reviews.body, name: sql<string>`split_part(${users.name}, ' ', 1)`, at: reviews.createdAt })
    .from(reviews)
    .innerJoin(users, eq(users.id, reviews.userId))
    .where(sql`${reviews.approvedAt} is not null`)
    .orderBy(desc(reviews.createdAt))
    .limit(n);
