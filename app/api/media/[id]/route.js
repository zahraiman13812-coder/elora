import { getPool } from "../../../../lib/db.js";
import { z } from "zod";
export async function GET(req, { params }) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success)
    return new Response(null, { status: 404 });
  const {
    rows: [r],
  } = await getPool().query("SELECT body,mime FROM shop_media WHERE id=$1", [
    id,
  ]);
  if (!r) return new Response(null, { status: 404 });
  return new Response(r.body, {
    headers: {
      "Content-Type": r.mime,
      "Cache-Control": "public,max-age=31536000,immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
