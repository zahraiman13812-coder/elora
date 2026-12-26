import { catalog } from "../../../../lib/catalog.js";
import { tx } from "../../../../lib/db.js";
import {
  authorized,
  sameOrigin,
  json,
  error,
  fail,
} from "../../../../lib/security.js";
import { productSchema } from "../../../../lib/validation.js";
export const runtime = "nodejs";
export async function GET() {
  try {
    if (!(await authorized())) return json({ error: "ورود لازم است" }, 401);
    return json({ products: await catalog(true) });
  } catch (e) {
    return error(e);
  }
}
export async function POST(req) {
  try {
    if (!sameOrigin(req) || !(await authorized()))
      return json({ error: "دسترسی ندارید" }, 403);
    const p = productSchema.safeParse(await req.json());
    if (!p.success)
      return json(
        {
          error:
            "نام، شناسه، تصویر، قیمت، موجودی، تنوع‌ها و جدول سایز را بررسی کنید.",
        },
        400,
      );
    const d = p.data;
    const id = await tx(async (c) => {
      let id = d.id;
      if (id) {
        const r = await c.query(
          "UPDATE products SET slug=$1,name=$2,category=$3,description=$4,image=$5,active=$6,model_url=$7,size_chart=$8::jsonb,updated_at=now() WHERE id=$9 RETURNING id",
          [
            d.slug,
            d.name,
            d.category,
            d.description,
            d.image,
            d.active,
            d.model_url,
            JSON.stringify(d.size_chart),
            id,
          ],
        );
        if (!r.rowCount) fail("محصول پیدا نشد", 404);
      } else {
        id = (
          await c.query(
            "INSERT INTO products(slug,name,category,description,image,active,model_url,size_chart) VALUES($1,$2,$3,$4,$5,$6,$7,$8::jsonb) RETURNING id",
            [
              d.slug,
              d.name,
              d.category,
              d.description,
              d.image,
              d.active,
              d.model_url,
              JSON.stringify(d.size_chart),
            ],
          )
        ).rows[0].id;
      }
      if (d.gallery)
        await c.query("UPDATE products SET gallery=$1::jsonb WHERE id=$2", [
          JSON.stringify(d.gallery.filter((url) => url !== d.image)),
          id,
        ]);
      const kept = [];
      for (const v of d.variants) {
        if (v.id) {
          const r = await c.query(
            "UPDATE variants SET size=$1,color=$2,sku=$3,price_toman=$4,stock=$5,active=$6 WHERE id=$7 AND product_id=$8 RETURNING id",
            [
              v.size,
              v.color,
              v.sku,
              v.price_toman,
              v.stock,
              v.active,
              v.id,
              id,
            ],
          );
          if (!r.rowCount) fail("تنوع نامعتبر", 409);
          kept.push(v.id);
        } else {
          kept.push(
            (
              await c.query(
                "INSERT INTO variants(product_id,size,color,sku,price_toman,stock,active) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING id",
                [id, v.size, v.color, v.sku, v.price_toman, v.stock, v.active],
              )
            ).rows[0].id,
          );
        }
      }
      await c.query(
        "UPDATE variants SET active=false WHERE product_id=$1 AND NOT(id=ANY($2::uuid[]))",
        [id, kept],
      );
      return id;
    });
    return json({ id }, 201);
  } catch (e) {
    if (e.code === "23505")
      return json({ error: "شناسه محصول یا SKU تکراری است." }, 409);
    return error(e);
  }
}
