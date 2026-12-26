import { getPool, tx } from "../../../../lib/db.js";
import {
  authorized,
  sameOrigin,
  json,
  error,
  fail,
} from "../../../../lib/security.js";
import { z } from "zod";
export const runtime = "nodejs";
export async function GET() {
  try {
    if (!(await authorized())) return json({ error: "ورود لازم است" }, 401);
    const { rows } = await getPool().query(
      "SELECT o.*, a.status AS attempt_status, a.track_id AS bluepal_track_id,(SELECT json_agg(i) FROM order_items i WHERE i.order_id=o.id) items FROM orders o LEFT JOIN payment_attempts a ON a.order_id=o.id ORDER BY o.created_at DESC LIMIT 100",
    );
    return json({ orders: rows });
  } catch (e) {
    return error(e);
  }
}
export async function PATCH(req) {
  try {
    if (!sameOrigin(req) || !(await authorized()))
      return json({ error: "دسترسی ندارید" }, 403);
    const p = z
      .object({
        id: z.string().uuid(),
        status: z.enum(["confirmed", "shipped", "cancelled", "paid"]),
        shipment: z
          .object({
            carrier: z.string().trim().min(2).max(60),
            code: z
              .string()
              .trim()
              .transform((s) =>
                s
                  .replace(/[۰-۹]/g, (c) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(c)))
                  .replace(/[٠-٩]/g, (c) => String("٠١٢٣٤٥٦٧٨٩".indexOf(c))),
              )
              .pipe(z.string().regex(/^[A-Za-z0-9-]{4,60}$/)),
          })
          .optional(),
        reference: z.string().trim().min(3).max(100).optional(),
      })
      .safeParse(await req.json());
    if (!p.success) return json({ error: "درخواست نامعتبر" }, 400);
    const { id, status, reference } = p.data;
    await tx(async (c) => {
      const o = (
        await c.query("SELECT * FROM orders WHERE id=$1 FOR UPDATE", [id])
      ).rows[0];
      if (!o) fail("سفارش پیدا نشد", 404);
      if (status === "paid") {
        if (o.payment_method !== "offline")
          fail("پرداخت آنلاین فقط از طریق تأیید درگاه ثبت می‌شود.", 409);
        if (!reference) fail("شناسه پرداخت واقعی لازم است", 400);
        if (o.status !== "confirmed") fail("ابتدا سفارش را تأیید کنید", 409);
        if (o.payment_status === "paid") {
          if (o.payment_reference !== reference)
            fail("پرداخت قبلاً ثبت شده است", 409);
          return;
        }
        await c.query(
          "UPDATE orders SET payment_status='paid',payment_reference=$1,paid_at=now() WHERE id=$2",
          [reference, id],
        );
        return;
      }
      if (p.data.shipment) {
        if (
          status !== "shipped" ||
          !["confirmed", "shipped"].includes(o.status) ||
          o.payment_status !== "paid"
        )
          fail("ثبت مرسوله فقط برای سفارش تأیید و پرداخت شده مجاز است.", 409);
        const shipment = {
          ...p.data.shipment,
          sentAt: o.shipment?.sentAt || new Date().toISOString(),
        };
        await c.query("UPDATE orders SET shipment=$1::jsonb WHERE id=$2", [
          JSON.stringify(shipment),
          id,
        ]);
      }
      if (o.status === status) return;
      if (
        !(
          {
            pending: ["confirmed", "cancelled"],
            confirmed: ["shipped", "cancelled"],
            shipped: [],
            cancelled: [],
          }[o.status] || []
        ).includes(status)
      )
        fail("تغییر وضعیت مجاز نیست", 409);
      if (status === "shipped" && o.payment_status !== "paid")
        fail("ارسال فقط پس از پرداخت تأییدشده مجاز است", 409);
      if (status === "cancelled") {
        if (
          (
            await c.query("SELECT 1 FROM payment_attempts WHERE order_id=$1", [
              id,
            ])
          ).rowCount
        )
          fail("تراکنش درگاه باید تعیین تکلیف شود.", 409);
        if (o.payment_status === "paid")
          fail("لغو سفارش پرداخت‌شده نیازمند فرایند بازپرداخت است", 409);
        await c.query(
          "UPDATE variants v SET stock=v.stock+i.quantity FROM order_items i WHERE i.order_id=$1 AND i.variant_id=v.id",
          [id],
        );
      }
      await c.query("UPDATE orders SET status=$1 WHERE id=$2", [status, id]);
      await c.query(
        "INSERT INTO order_events(order_id,from_status,to_status) VALUES($1,$2,$3)",
        [id, o.status, status],
      );
    });
    return json({ ok: true });
  } catch (e) {
    if (e.code === "23505")
      return json({ error: "این شناسه پرداخت قبلاً ثبت شده است" }, 409);
    return error(e);
  }
}
