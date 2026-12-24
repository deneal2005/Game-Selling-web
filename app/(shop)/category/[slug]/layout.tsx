import { notFound } from "next/navigation";
import { listCategories } from "@/lib/catalog";

/** Decided above the skeleton, so an unknown category still answers with a real 404. */
export default async function CategoryLayout({ params, children }: LayoutProps<"/category/[slug]">) {
  const { slug } = await params;
  if (!(await listCategories()).some((c) => c.slug === slug)) notFound();
  return children;
}
