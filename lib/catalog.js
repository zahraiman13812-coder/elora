import { paymentReady, loginReady } from "./providers.js";
import { getPool } from "./db.js";
export { samples } from "./samples.js";
export async function catalog(admin = false) {
  const { rows } = await getPool().query(
    `SELECT p.*,COALESCE((SELECT json_agg(json_build_object('id',v.id,'size',v.size,'color',v.color,'sku',v.sku,'price_toman',v.price_toman,'stock',v.stock,'active',v.active) ORDER BY v.size,v.color) FROM variants v WHERE v.product_id=p.id AND ($1 OR v.active)), '[]'::json) variants FROM products p WHERE $1 OR p.active ORDER BY p.created_at DESC`,
    [admin],
  );
  return rows;
}
export function config(site = {}) {
  const value = site.shipping || process.env.SHIPPING_TOMAN;
  const shipping = value !== undefined && value !== "" ? Number(value) : null;
  const paymentMode =
    process.env.PAYMENT_MODE === "offline" ? "offline" : "bluepal";
  return {
    paymentMode,
    loginEnabled: loginReady(),
    shipping:
      Number.isSafeInteger(shipping) && shipping >= 0 && shipping <= 2147483647
        ? shipping
        : null,
    enabled:
      !site.paused &&
      (paymentMode === "offline" || paymentReady()) &&
      process.env.ORDERS_ENABLED === "true" &&
      Number.isSafeInteger(shipping) &&
      shipping >= 0 &&
      shipping <= 2147483647,
  };
}
