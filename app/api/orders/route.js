import { settings } from "../../../lib/control.js";
import { currentCustomer } from "../../../lib/session.js";
import { tx } from "../../../lib/db.js";
import { checkoutSchema } from "../../../lib/validation.js";
import { sameOrigin, json, error, fail } from "../../../lib/security.js";
import { config } from "../../../lib/catalog.js";
export const runtime = "nodejs";
export async function POST(req) {
  try {
    if (!sameOrigin(req)) return json({ error: "درخواست نامعتبر" }, 403);
    const cfg = config((await settings()).site);
    if (!cfg.enabled)
      return json({ error: "ثبت سفارش هنوز فعال نشده است." }, 503);
    const parsed = checkoutSchema.safeParse(await req.json());
    if (!parsed.success)
      return json({ error: "اطلاعات سفارش را بررسی کنید." }, 400);
    const d = parsed.data;
    const customer = await currentCustomer();
    if (cfg.paymentMode === "bluepal" && !customer)
      return json({ error: "ابتدا با ایمیل وارد شوید." }, 401);
    const result = await tx(async (c) => {
      await c.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [
        d.key,
      ]);
      const existing = (
        await c.query(
          "SELECT id,total_toman,phone,customer_id,payment_method FROM orders WHERE request_key=$1",
          [d.key],
        )
      ).rows[0];
      if (existing) {
        if (
          existing.phone !== d.phone ||
          existing.customer_id !== (customer?.id || null)
        )
          fail("شناسه درخواست نامعتبر است.", 409);
        return {
          id: existing.id,
          total: Number(existing.total_toman),
          paymentMethod: existing.payment_method,
        };
      }
      if (cfg.paymentMode === "bluepal") {
        await c.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 1))", [
          customer.id,
        ]);
        const pending = await c.query(
          "SELECT count(*)::int AS n FROM orders WHERE customer_id=$1 AND payment_method='bluepal' AND payment_status='unpaid' AND status<>'cancelled'",
          [customer.id],
        );
        if (pending.rows[0].n >= 3)
          fail("ابتدا وضعیت سفارش‌های پرداخت‌نشده حساب خود را مشخص کنید.", 409);
      }
      const ids = d.items.map((x) => x.id).sort();
      const { rows } = await c.query(
        "SELECT v.*,p.name,p.active AS product_active FROM variants v JOIN products p ON p.id=v.product_id WHERE v.id=ANY($1::uuid[]) ORDER BY v.id FOR UPDATE OF v,p",
        [ids],
      );
      let subtotal = 0;
      for (const item of d.items) {
        const v = rows.find((x) => x.id === item.id);
        if (!v || !v.active || !v.product_active || v.stock < item.quantity)
          fail("موجودی تغییر کرده؛ سبد را بازبینی کنید.", 409);
        if (v.price_toman !== item.expectedPrice)
          fail("قیمت تغییر کرده؛ سبد را بازبینی کنید.", 409);
        subtotal += v.price_toman * item.quantity;
      }
      const order = (
        await c.query(
          "INSERT INTO orders(request_key,customer_name,phone,address,postal_code,subtotal_toman,shipping_toman,customer_id,payment_method) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id,total_toman",
          [
            d.key,
            d.name,
            d.phone,
            d.address,
            d.postal,
            subtotal,
            cfg.shipping,
            customer?.id || null,
            cfg.paymentMode,
          ],
        )
      ).rows[0];
      for (const item of d.items) {
        const v = rows.find((x) => x.id === item.id);
        await c.query("UPDATE variants SET stock=stock-$1 WHERE id=$2", [
          item.quantity,
          v.id,
        ]);
        await c.query(
          "INSERT INTO order_items(order_id,variant_id,product_name,size,color,sku,quantity,price_toman) VALUES($1,$2,$3,$4,$5,$6,$7,$8)",
          [
            order.id,
            v.id,
            v.name,
            v.size,
            v.color,
            v.sku,
            item.quantity,
            v.price_toman,
          ],
        );
      }
      await c.query(
        "INSERT INTO order_events(order_id,to_status) VALUES($1,'pending')",
        [order.id],
      );
      return {
        id: order.id,
        total: Number(order.total_toman),
        paymentMethod: cfg.paymentMode,
      };
    });
    return json({ ...result, status: "pending", payment: "unpaid" }, 201);
  } catch (e) {
    return error(e);
  }
}
