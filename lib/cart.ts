import "server-only";
import { cookies } from "next/headers";
import { MAX_CART } from "./site";

const read = async (name: string) => ((await cookies()).get(name)?.value ?? "").split(".").filter(Boolean);
export const cartIds = async () => (await read("cart")).slice(0, MAX_CART);
export const recentIds = async () => (await read("recent")).slice(0, 8);

export async function setCart(ids: string[]) {
  (await cookies()).set("cart", ids.slice(0, MAX_CART).join("."), {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 30 * 86_400,
  });
}
