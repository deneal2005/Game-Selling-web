import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, images } from "@/lib/db";

export async function GET(_: Request, { params }: RouteContext<"/img/[id]">) {
  const id = z.uuid().safeParse((await params).id.replace(/\.webp$/, ""));
  const [row] = id.success ? await db.select({ data: images.data }).from(images).where(eq(images.id, id.data)) : [];
  if (!row) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(row.data), {
    headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable" },
  });
}
