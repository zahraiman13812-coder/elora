import {
  authorized,
  sameOrigin,
  json,
  error,
  fail,
} from "../../../../lib/security.js";
import { getPool } from "../../../../lib/db.js";
export async function POST(req) {
  try {
    if (!sameOrigin(req) || !(await authorized())) fail("دسترسی ندارید", 403);
    const max = 2 * 1024 * 1024;
    if (Number(req.headers.get("content-length")) > max)
      fail("حداکثر حجم دو مگابایت است.");
    const b = Buffer.from(await req.arrayBuffer());
    const mime =
      b.subarray(0, 8).toString("hex") === "89504e470d0a1a0a"
        ? "image/png"
        : b.subarray(0, 3).toString("hex") === "ffd8ff"
          ? "image/jpeg"
          : b.toString("ascii", 0, 4) === "RIFF" &&
              b.toString("ascii", 8, 12) === "WEBP"
            ? "image/webp"
            : null;
    if (b.length > max || !mime) fail("تصویر معتبر PNG، JPG یا WebP لازم است.");
    const {
      rows: [r],
    } = await getPool().query(
      "INSERT INTO shop_media(mime,body) VALUES($1,$2) RETURNING id",
      [mime, b],
    );
    return json({ url: "/api/media/" + r.id });
  } catch (e) {
    return error(e);
  }
}
