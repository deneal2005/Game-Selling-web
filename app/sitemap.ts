import { ne } from "drizzle-orm";
import type { MetadataRoute } from "next";
import { accounts, db } from "@/lib/db";
import { listCategories } from "@/lib/catalog";
import { SITE } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [items, categories] = await Promise.all([
    db.select({ slug: accounts.slug, updatedAt: accounts.updatedAt }).from(accounts).where(ne(accounts.status, "unavailable")).limit(49_000),
    listCategories(),
  ]);
  return [
    ...["", "/accounts", "/faq", "/about", "/contact", "/terms", "/privacy", "/refunds"].map((p) => ({ url: SITE.url + p })),
    ...categories.map((c) => ({ url: `${SITE.url}/category/${c.slug}` })),
    ...items.map((a) => ({ url: `${SITE.url}/accounts/${a.slug}`, lastModified: a.updatedAt })),
  ];
}
