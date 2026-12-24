import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/json-ld";
import { filterSchema, listCategories } from "@/lib/catalog";
import { SITE } from "@/lib/site";
import { Marketplace } from "../../accounts/marketplace";

const find = async (slug: string) => (await listCategories()).find((c) => c.slug === slug) ?? notFound();

export async function generateMetadata({ params, searchParams }: PageProps<"/category/[slug]">): Promise<Metadata> {
  const c = await find((await params).slug);
  return {
    title: `${c.name} Mobile Legends accounts`,
    description: `${c.description}. ${c.available} for sale now, each with rank, screenshots and skin count.`,
    alternates: { canonical: `/category/${c.slug}` },
    robots: Object.keys(await searchParams).length ? { index: false, follow: true } : undefined,
  };
}

export default async function CategoryPage({ params, searchParams }: PageProps<"/category/[slug]">) {
  const c = await find((await params).slug);
  const query = await searchParams;
  return (
    <div className="wrap pt-8 lg:pt-12">
      <JsonLd data={{ "@type": "CollectionPage", name: `${c.name} Mobile Legends accounts`, description: c.description, url: `${SITE.url}/category/${c.slug}` }} />
      <h1 className="display text-4xl lg:text-6xl">{c.name} accounts</h1>
      <p className="mt-3 text-soft lg:text-lg">{c.description}</p>
      <Marketplace f={{ ...filterSchema.parse(query), category: c.slug }} query={query} base={`/category/${c.slug}`} fixedCategory />
    </div>
  );
}
