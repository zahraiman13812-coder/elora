import { sandbox, missing } from "../../../../lib/mail.js";
import { paymentReady } from "../../../../lib/providers.js";
import { config } from "../../../../lib/catalog.js";
import {
  adminRole,
  json,
  error,
  sameOrigin,
  fail,
} from "../../../../lib/security.js";
import {
  checkSettings,
  owner,
  setup,
  settings,
  staffEmail,
} from "../../../../lib/control.js";
import { getPool, tx } from "../../../../lib/db.js";
import { z } from "zod";
const list = async () =>
  (
    await getPool().query(
      "SELECT email FROM shop_staff WHERE owner=$1 ORDER BY email",
      [owner()],
    )
  ).rows.map((r) => r.email);
export async function GET() {
  try {
    const role = await adminRole();
    if (!role) fail("فقط ایمیل‌های مجاز به پنل دسترسی دارند.", 403);
    await setup();
    const pages = (
      await getPool().query("SELECT * FROM shop_pages ORDER BY slug")
    ).rows;
    const saved = await settings();
    const cfg = config(saved.site);
    return json({
      ...saved,
      readiness: {
        testSender: sandbox(),
        emailReady: !missing().length,
        offline: cfg.paymentMode === "offline",
        paymentConfigured: paymentReady(),
        ordersOn: process.env.ORDERS_ENABLED === "true",
        shipping: cfg.shipping,
        enabled: cfg.enabled,
      },
      role,
      staff: role === "owner" ? await list() : [],
      pages,
    });
  } catch (e) {
    return error(e);
  }
}
export async function POST(req) {
  try {
    if (!sameOrigin(req)) fail("درخواست نامعتبر", 403);
    const role = await adminRole();
    if (!role) fail("دسترسی ندارید", 403);
    const d = await req.json();
    if (d.action === "save") {
      if (!checkSettings(d.site) || !Number.isSafeInteger(d.revision))
        fail(
          "رنگ، تصویر، لینک، هزینه یا چهار عنوان منوی موبایل را بررسی کنید.",
        );
      const {
        rows: [r],
      } = await getPool().query(
        "UPDATE shop_control SET settings=$1, revision=revision+1 WHERE id=1 AND revision=$2 RETURNING revision",
        [d.site, d.revision],
      );
      if (!r) fail("تنظیمات جای دیگری تغییر کرده است. صفحه را تازه کنید.", 409);
      return json(r);
    }
    if (d.action === "page") {
      const page = z
        .object({
          slug: z
            .string()
            .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
            .max(64),
          title: z.string().trim().min(1).max(160),
          body: z.string().trim().min(1).max(30000),
          active: z.boolean(),
        })
        .safeParse(d.page);
      if (!page.success) fail("عنوان، متن و شناسه انگلیسی صفحه را بررسی کنید.");
      const { slug, title, body, active } = page.data;
      await getPool().query(
        "INSERT INTO shop_pages VALUES($1,$2,$3,$4) ON CONFLICT(slug) DO UPDATE SET title=$2,body=$3,active=$4",
        [slug, title, body, active],
      );
      return json({ page: page.data });
    }
    if (role !== "owner")
      fail("فقط مالک می‌تواند دسترسی‌ها را تغییر دهد.", 403);
    const email = staffEmail.safeParse(d.email).data;
    if (!email || email === owner() || !["add", "remove"].includes(d.action))
      fail("ایمیل معتبر و متفاوت از مالک وارد کنید.");
    await tx(async (c) => {
      if (d.action === "add") {
        const change = await c.query(
          "INSERT INTO shop_staff(email,owner) VALUES($1,$2) ON CONFLICT(email) DO UPDATE SET owner=$2,granted_at=now() WHERE shop_staff.owner<>$2",
          [email, owner()],
        );
        if (!change.rowCount) fail("این ایمیل قبلاً اضافه شده است.", 409);
        await c.query(
          "DELETE FROM customer_sessions WHERE customer_id IN (SELECT id FROM customers WHERE email=$1)",
          [email],
        );
        await c.query(
          "UPDATE email_challenges SET consumed_at=now() WHERE email=$1 AND consumed_at IS NULL",
          [email],
        );
      } else
        await c.query("DELETE FROM shop_staff WHERE email=$1 AND owner=$2", [
          email,
          owner(),
        ]);
    });
    return json({ staff: await list() });
  } catch (e) {
    return error(e);
  }
}
