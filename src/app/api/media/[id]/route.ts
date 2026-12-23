import { eq } from "drizzle-orm";
import { db } from "@/db";
import { media } from "@/db/schema";
import { isUuid } from "@/lib/options";

/** Serves uploaded cover photos. An upload never changes, so browsers may keep it for good. */
export async function GET(_request: Request, { params }: RouteContext<"/api/media/[id]">) {
  const { id } = await params;
  const [file] = isUuid(id)
    ? await db.select({ data: media.data, type: media.mimeType }).from(media).where(eq(media.id, id)).limit(1)
    : [];
  if (!file) return new Response("Not found", { status: 404 });

  return new Response(new Uint8Array(file.data), {
    headers: {
      "Content-Type": file.type,
      "Cache-Control": "public, max-age=31536000, immutable",
      "Content-Security-Policy": "default-src 'none'",
    },
  });
}
