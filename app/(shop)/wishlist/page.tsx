import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { CardGrid, Empty } from "@/components/account-card";
import { requireUser } from "@/lib/auth";
import { accountsByIds } from "@/lib/catalog";
import { db, wishlist } from "@/lib/db";

export const metadata = { title: "Saved accounts", robots: { index: false } };

export default async function WishlistPage() {
  const user = await requireUser("/wishlist");
  const rows = await db.select({ id: wishlist.accountId }).from(wishlist).where(eq(wishlist.userId, user.id)).orderBy(desc(wishlist.createdAt));
  const items = await accountsByIds(rows.map((r) => r.id));
  return (
    <div className="wrap pt-8 lg:pt-12">
      <h1 className="mb-6 text-3xl">Saved accounts</h1>
      {items.length ? <CardGrid items={items} /> : <Empty title="No saved accounts"><p>Press Save on an account to keep it here.</p><Link href="/accounts" className="btn-main mt-4">Browse accounts</Link></Empty>}
    </div>
  );
}
