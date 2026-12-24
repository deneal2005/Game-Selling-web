import type { Metadata } from "next";
import { filterSchema } from "@/lib/catalog";
import { Marketplace } from "../marketplace";

export async function generateMetadata({ searchParams }: PageProps<"/accounts">): Promise<Metadata> {
  const { q } = filterSchema.parse(await searchParams);
  return {
    title: q ? `Accounts matching ${q}` : "Mobile Legends accounts for sale",
    description: "Filter Mobile Legends accounts by price, rank, skin count and the exact hero skins you want.",
    alternates: { canonical: "/accounts" },
    // Filter combinations are endless, so only the plain list is indexed. Category pages cover the rest.
    robots: Object.keys(await searchParams).length ? { index: false, follow: true } : undefined,
  };
}

export default async function AccountsPage({ searchParams }: PageProps<"/accounts">) {
  const query = await searchParams;
  const f = filterSchema.parse(query);
  return (
    <div className="wrap pt-8 lg:pt-12">
      <h1 className="display text-4xl lg:text-6xl">{f.q ? `Results for ${f.q}` : "All accounts"}</h1>
      <Marketplace f={f} query={query} base="/accounts" />
    </div>
  );
}
