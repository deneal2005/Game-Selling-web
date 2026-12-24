import "server-only";
import { and, eq, inArray, isNull, notInArray, or, sql } from "drizzle-orm";
import { z } from "zod";
import { encrypt, publicCode } from "./crypto";
import { accountPrivate, accounts, categories, images, orderItems, orders, type Tx } from "./db";
import { ShopError, type Credentials } from "./orders";
import { RANKS, TIERS } from "./tiers";

export const stockId = (n: number) => `STK-${String(n).padStart(5, "0")}`;

/** "Gusion K', Chou Thunderfist" or one per line. Trimmed and without repeats. */
const names = z
  .string()
  .default("")
  .transform((s) => [...new Set(s.split(/[\n,;]/).map((x) => x.trim()).filter(Boolean))])
  .pipe(z.array(z.string().max(80)).max(1500));
const whole = (label: string, min = 0) => z.coerce.number({ error: `${label} must be a number` }).int(`${label} must be a whole number`).min(min, `${label} must be at least ${min}`).max(100_000_000);
const optionalWhole = (label: string) => z.preprocess((v) => (v === "" || v == null ? null : v), whole(label).nullable());
const flag = z.preprocess((v) => ["on", "1", "true", "yes"].includes(String(v).toLowerCase()), z.boolean());

export const stockSchema = z.object({
  title: z.string().trim().min(5, "Title needs at least 5 characters").max(120),
  price: whole("Selling price", 1),
  cost: whole("Original owner price"),
  totalSkins: whole("Total skins"),
  heroCount: optionalWhole("Heroes"),
  accountLevel: optionalWhole("Account level"),
  rank: z.enum(RANKS, "Pick a rank"),
  category: z.string().min(1, "Pick a category"),
  heroSkins: names, rareSkins: names, tags: names,
  description: z.string().trim().max(5000).default(""),
  bindInfo: z.string().trim().max(200).default(""),
  legend: optionalWhole("Legend skins"), collector: optionalWhole("Collector skins"), epic: optionalWhole("Epic skins"),
  special: optionalWhole("Special skins"), elite: optionalWhole("Elite skins"),
  emiEnabled: flag, featured: flag,
  emiMonths: z.preprocess((v) => v || 3, z.coerce.number().int().min(2, "EMI needs 2 to 12 months").max(12, "EMI needs 2 to 12 months")),
  emiFeePercent: z.preprocess((v) => v || 0, z.coerce.number().int().min(0).max(50, "EMI fee can be 50% at most")),
  deliveryMode: z.preprocess((v) => v || "manual", z.enum(["manual", "automatic"])),
  status: z.preprocess((v) => v || "available", z.enum(["available", "reserved", "sold", "unavailable"])),
  statusWas: z.string().optional(),
  ownerName: z.string().trim().max(120).default(""),
  ownerPhone: z.string().trim().max(30).default(""),
  notes: z.string().trim().max(5000).default(""),
  login: z.string().trim().max(300).default(""),
  password: z.string().max(300).default(""),
  extra: z.string().trim().max(2000).default(""),
}).superRefine((v, ctx) => {
  if (TIERS.reduce((s, t) => s + (v[t.key] ?? 0), 0) > v.totalSkins)
    ctx.addIssue({ code: "custom", message: "The tier counts add up to more than the total skins" });
  if (Boolean(v.login) !== Boolean(v.password)) ctx.addIssue({ code: "custom", message: "Enter both the login and the password" });
});
export type StockInput = z.infer<typeof stockSchema>;

export const slugify = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-$/, "") || "account";

/** Changes stock status. Stock tied to a live order cannot be put back on sale. */
export async function setStatus(tx: Tx, id: string, status: StockInput["status"]) {
  await tx.select({ id: accounts.id }).from(accounts).where(eq(accounts.id, id)).for("update");
  if (status === "available") {
    const [held] = await tx
      .select({ number: orders.number })
      .from(orderItems)
      .innerJoin(orders, eq(orders.id, orderItems.orderId))
      .where(and(eq(orderItems.accountId, id), sql`${orders.status} not in ('cancelled','refunded')`));
    if (held) throw new ShopError(`Order ${held.number} holds this account. Cancel or refund it first`);
  }
  await tx.update(accounts).set({ status, updatedAt: new Date() }).where(eq(accounts.id, id));
}

/** Creates or updates one stock entry. Blank login fields keep whatever is stored. */
export async function saveStock(tx: Tx, v: StockInput, id?: string) {
  // An open form may hold an old status, so only a status the admin actually changed is written.
  if (id && v.statusWas !== v.status) await setStatus(tx, id, v.status);
  const [category] = await tx.select().from(categories).where(or(eq(categories.slug, v.category), eq(categories.name, v.category)));
  if (!category) throw new ShopError(`There is no category called ${v.category}`);
  const pub = {
    title: v.title, price: v.price, totalSkins: v.totalSkins, heroCount: v.heroCount, accountLevel: v.accountLevel, rank: v.rank,
    categoryId: category.id, heroSkins: v.heroSkins, rareSkins: v.rareSkins, tags: v.tags, description: v.description, bindInfo: v.bindInfo,
    tiers: Object.fromEntries(TIERS.flatMap((t) => (v[t.key] ? [[t.key, v[t.key]]] : []))),
    emiEnabled: v.emiEnabled, emiMonths: v.emiMonths, emiFeePercent: v.emiFeePercent, deliveryMode: v.deliveryMode,
    featured: v.featured, updatedAt: new Date(),
    searchText: [v.title, v.rank, category.name, v.description, ...v.heroSkins, ...v.rareSkins, ...v.tags].join(" ").toLowerCase(),
  };
  const [row] = id
    ? await tx.update(accounts).set(pub).where(eq(accounts.id, id)).returning({ id: accounts.id })
    : await tx.insert(accounts).values({ ...pub, status: v.status, slug: `${slugify(v.title)}-${publicCode(5).toLowerCase()}` }).returning({ id: accounts.id });
  if (!row) throw new ShopError("That stock entry no longer exists");

  const creds: Credentials = { login: v.login, password: v.password, extra: v.extra };
  const priv = {
    cost: v.cost, ownerName: v.ownerName, ownerPhone: v.ownerPhone, notes: v.notes,
    ...(v.login ? { credentialsEnc: encrypt(JSON.stringify(creds), row.id) } : {}),
  };
  const [saved] = await tx
    .insert(accountPrivate)
    .values({ accountId: row.id, ...priv })
    .onConflictDoUpdate({ target: accountPrivate.accountId, set: priv })
    .returning({ stockNo: accountPrivate.stockNo });
  return { id: row.id, stockNo: saved.stockNo };
}

/** Attaches uploaded screenshots in the given order and drops the ones taken out of the form. */
export async function setImages(tx: Tx, accountId: string, ids: string[]) {
  await tx.delete(images).where(and(eq(images.accountId, accountId), ids.length ? notInArray(images.id, ids) : sql`true`));
  if (!ids.length) return;
  const mine = await tx.select({ id: images.id }).from(images).where(and(inArray(images.id, ids), or(isNull(images.accountId), eq(images.accountId, accountId))));
  for (const { id } of mine) await tx.update(images).set({ accountId, position: ids.indexOf(id) }).where(eq(images.id, id));
}
