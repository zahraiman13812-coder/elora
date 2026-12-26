import { z } from "zod";
import { getPool } from "../../../../lib/db.js";
import { currentCustomer } from "../../../../lib/session.js";
import { reconcilePayment } from "../../../../lib/payments.js";
import { json, error, sameOrigin } from "../../../../lib/security.js";
export async function GET() {
  try {
    const c = await currentCustomer();
    if (!c) return json({ error: "ورود لازم است." }, 401);
    const { rows } = await getPool().query(
      "SELECT o.id,to_jsonb(o)->'shipment' AS shipment,o.shipping_toman,o.subtotal_toman,o.total_toman,o.status,o.payment_status,o.payment_method,o.created_at,a.status AS attempt_status,(SELECT json_agg(json_build_object('name',i.product_name,'size',i.size,'quantity',i.quantity,'color',i.color)) FROM order_items i WHERE i.order_id=o.id) AS items FROM orders o LEFT JOIN payment_attempts a ON a.order_id=o.id WHERE o.customer_id=$1 ORDER BY o.created_at DESC LIMIT 100",
      [c.id],
    );
    return json({ orders: rows });
  } catch (e) {
    return error(e);
  }
}
export async function POST(req) {
  try {
    if (!sameOrigin(req)) return json({ error: "درخواست نامعتبر" }, 403);
    const c = await currentCustomer();
    if (!c) return json({ error: "ورود لازم است." }, 401);
    const p = z.object({ id: z.string().uuid() }).safeParse(await req.json());
    if (!p.success) return json({ error: "سفارش نامعتبر" }, 400);
    const r = await getPool().query(
      "SELECT id FROM orders WHERE id=$1 AND customer_id=$2 AND payment_method=$3",
      [p.data.id, c.id, "bluepal"],
    );
    if (!r.rowCount) return json({ error: "سفارش پیدا نشد" }, 404);
    return json({ paid: await reconcilePayment(p.data.id) });
  } catch (e) {
    return error(e);
  }
}
