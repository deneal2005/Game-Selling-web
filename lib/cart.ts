import "server-only";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { cache } from "react";
import { getUser } from "./auth";
import { db, wishlist } from "./db";
import { MAX_CART } from "./site";

const read = async (name: string) => ((await cookies()).get(name)?.value ?? "").split(".").filter(Boolean);
export const cartIds = async () => (await read("cart")).slice(0, MAX_CART);
export const recentIds = async () => (await read("recent")).slice(0, 8);

/** Accounts the visitor saved, or null when nobody is signed in. */
export const savedIds = cache(async () => {
  const user = await getUser();
  return user && new Set((await db.select({ id: wishlist.accountId }).from(wishlist).where(eq(wishlist.userId, user.id))).map((r) => r.id));
});

export async function setCart(ids: string[]) {
  (await cookies()).set("cart", ids.slice(0, MAX_CART).join("."), {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 30 * 86_400,
  });
}
