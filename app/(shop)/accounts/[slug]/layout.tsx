import { notFound } from "next/navigation";
import { getAccount } from "@/lib/catalog";

/** Decided above the skeleton, so a missing account still answers with a real 404. */
export default async function AccountLayout({ params, children }: LayoutProps<"/accounts/[slug]">) {
  if (!(await getAccount((await params).slug))) notFound();
  return children;
}
