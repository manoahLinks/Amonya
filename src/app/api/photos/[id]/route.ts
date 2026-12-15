import sharp from "sharp";
import { db } from "@/lib/db";

/**
 * Serves a contestant photo. URLs carry ?v=<updatedAt>, so a new upload gets a new URL
 * and responses can be cached forever. `?format=jpg` returns a JPEG for link previews
 * (WhatsApp and some other apps don't render WebP previews).
 */
export async function GET(request: Request, ctx: RouteContext<"/api/photos/[id]">) {
  const { id } = await ctx.params;
  const photo = await db.contestantPhoto.findUnique({ where: { contestantId: id } });
  if (!photo) return new Response("Not found", { status: 404 });

  const wantsJpeg = new URL(request.url).searchParams.get("format") === "jpg";
  const body = wantsJpeg ? await sharp(photo.data).jpeg({ quality: 82, mozjpeg: true }).toBuffer() : photo.data;

  return new Response(new Uint8Array(body), {
    headers: {
      "Content-Type": wantsJpeg ? "image/jpeg" : photo.mimeType,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
