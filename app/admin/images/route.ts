import sharp from "sharp";
import { audit } from "@/lib/audit";
import { requireStaff } from "@/lib/auth";
import { db, images } from "@/lib/db";

/** Takes one image, re-encodes it (which also drops location data) and returns its id. */
export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!origin || new URL(origin).host !== host) return new Response("Bad origin", { status: 403 });
  const me = await requireStaff("admin");
  if (Number(req.headers.get("content-length") ?? Infinity) > 8_000_000) return new Response("Image is over 8 MB", { status: 413 });
  try {
    const { data, info } = await sharp(await req.arrayBuffer(), { limitInputPixels: 50_000_000 })
      .rotate()
      .resize(2400, 2400, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer({ resolveWithObject: true });
    const [row] = await db.insert(images).values({ data, width: info.width, height: info.height }).returning({ id: images.id });
    await audit(me.id, "image.upload", row.id);
    return Response.json(row);
  } catch {
    return new Response("That file is not an image we can read", { status: 415 });
  }
}
