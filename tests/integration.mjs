// Run against a fresh, disposable PostgreSQL database only.
import pg from "pg";
import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import assert from "node:assert/strict";
import { randomUUID, randomBytes, createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
const dir = fileURLToPath(new URL("../", import.meta.url));
if (
  !process.env.TEST_DATABASE_URL ||
  process.env.ALLOW_DISPOSABLE_DB_TEST !== "yes"
)
  throw Error(
    "Provide disposable TEST_DATABASE_URL and ALLOW_DISPOSABLE_DB_TEST=yes",
  );
const pool = new pg.Pool({ connectionString: process.env.TEST_DATABASE_URL });
let server;
try {
  await pool.query(
    await fs.readFile(new URL("../db/001_init.sql", import.meta.url), "utf8"),
  );
  console.log("PASS migration");
  const env = {
    ...process.env,
    DATABASE_URL: process.env.TEST_DATABASE_URL,
    ADMIN_PASSWORD: "temporary-test-admin-password",
    SESSION_SECRET: "temporary-session-secret-for-integration-only-1234",
    PAYMENT_MODE: "offline",
    ADMIN_EMAIL: "owner@example.test",
    ORDERS_ENABLED: "true",
    SHIPPING_TOMAN: "1000",
  };
  server = spawn(
    "node",
    [
      "node_modules/next/dist/bin/next",
      "start",
      "-p",
      "4199",
      "-H",
      "127.0.0.1",
    ],
    { cwd: dir, env, stdio: ["ignore", "pipe", "pipe"] },
  );
  server.stdout.on("data", (d) => process.stdout.write(d));
  server.stderr.on("data", (d) => process.stderr.write(d));
  const base = "http://127.0.0.1:4199";
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(base + "/api/catalog");
      if (r.ok) break;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  let cookie = "";
  async function call(path, method = "GET", body) {
    const r = await fetch(base + path, {
      method,
      headers: {
        Origin: base,
        "Content-Type": "application/json",
        Cookie: cookie,
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const d = await r.json();
    return { r, d };
  }
  let a = await call("/api/admin/products");
  assert.equal(a.r.status, 401);
  a = await call("/api/admin/login", "POST", { password: env.ADMIN_PASSWORD });
  assert.equal(a.r.status, 410);
  async function session(email) {
    const token = randomBytes(32).toString("base64url");
    const {
      rows: [user],
    } = await pool.query(
      "INSERT INTO customers(email) VALUES ($1) ON CONFLICT(email) DO UPDATE SET email=$1 RETURNING id",
      [email],
    );
    await pool.query(
      "INSERT INTO customer_sessions(token_hash,customer_id,expires_at) VALUES($1,$2,now()+interval '1 hour')",
      [createHash("sha256").update(token).digest("hex"), user.id],
    );
    return "elora_session=" + token;
  }
  const owner = await session(env.ADMIN_EMAIL);
  const path = "/api/admin/control",
    email = "staff@example.test";
  cookie = await session(email);
  const old = cookie;
  assert.equal((await call(path)).r.status, 403);
  cookie = owner;
  const control = (await call(path)).d;
  assert.equal(control.role, "owner");
  assert.equal(
    (await call(path, "POST", { action: "add", email })).r.status,
    200,
  );
  cookie = old;
  assert.equal((await call(path)).r.status, 403);
  cookie = await session(email);
  assert.equal((await call(path)).d.role, "staff");
  assert.equal(
    (await call(path, "POST", { action: "add", email: "another@example.test" }))
      .r.status,
    403,
  );
  const save = (site) =>
    call(path, "POST", { action: "save", revision: control.revision, site });
  assert.equal(
    (await save({ ...control.site, menu: "test | /admin" })).r.status,
    400,
  );
  assert.equal(
    (await save({ ...control.site, headline: "آزمایش" })).r.status,
    200,
  );
  assert.equal((await save(control.site)).r.status, 409);
  assert.ok((await (await fetch(base)).text()).includes("آزمایش"));
  const upload = await fetch(base + "/api/admin/upload", {
    method: "POST",
    headers: { Origin: base, Cookie: cookie },
    body: await fs.readFile(
      new URL("../public/assets/blazer.webp", import.meta.url),
    ),
  });
  assert.equal(upload.status, 200);
  const image = await fetch(base + (await upload.json()).url);
  assert.equal(image.headers.get("content-type"), "image/webp");
  const page = { slug: "faq", title: "FAQ", body: "example", active: false };
  assert.equal(
    (await call(path, "POST", { action: "page", page })).r.status,
    200,
  );
  assert.equal((await fetch(base + "/pages/faq")).status, 404);
  assert.equal(
    (
      await call(path, "POST", {
        action: "page",
        page: { ...page, active: true },
      })
    ).r.status,
    200,
  );
  assert.equal((await fetch(base + "/pages/faq")).status, 200);
  console.log("PASS upload and page draft / publish");
  const active = cookie;
  cookie = owner;
  assert.equal(
    (await call(path, "POST", { action: "remove", email })).r.status,
    200,
  );
  cookie = active;
  assert.equal((await call("/api/admin/products")).r.status, 401);
  assert.equal((await call(path)).r.status, 403);
  cookie = owner;
  console.log(
    "PASS owner, deny by default, staff grant, revoke, no escalation and CMS",
  );
  a = await call("/api/admin/products", "POST", {
    slug: "integration-test",
    name: "TEST ONLY",
    category: "test",
    description: "test",
    image: "/assets/blazer.webp",
    gallery: ["/assets/coat.webp", "/assets/blouse.webp"],
    model_url: "/assets/test.glb",
    active: true,
    variants: [
      {
        sku: "test-1",
        size: "M",
        color: "cream",
        stock: 2,
        price_toman: 10000,
        active: true,
      },
    ],
  });
  assert.equal(a.r.status, 201, JSON.stringify(a.d));
  const productId = a.d.id;
  a = await call("/api/catalog");
  assert.equal(a.d.products.length, 1);
  assert.equal(a.d.products[0].model_url, "/assets/test.glb");
  assert.deepEqual(a.d.products[0].gallery, [
    "/assets/coat.webp",
    "/assets/blouse.webp",
  ]);
  const v = a.d.products[0].variants[0];
  console.log("PASS catalog and real database price");
  const payload = {
    key: randomUUID(),
    name: "TEST ONLY",
    phone: "09123456789",
    postal: "1234567890",
    address: "TEST ONLY",
    items: [{ id: v.id, quantity: 2, expectedPrice: 9999 }],
  };
  a = await call("/api/orders", "POST", payload);
  assert.equal(a.r.status, 409);
  payload.items[0].expectedPrice = 10000;
  a = await call("/api/orders", "POST", payload);
  assert.equal(a.r.status, 201, JSON.stringify(a.d));
  assert.equal(a.d.total, 21000);
  const order = a.d.id;
  console.log("PASS checkout reprice, total, stock reservation");
  a = await call("/api/orders", "POST", payload);
  assert.equal(a.d.id, order);
  a = await call("/api/orders", "POST", { ...payload, key: randomUUID() });
  assert.equal(a.r.status, 409);
  console.log("PASS idempotency and insufficient stock");
  a = await call("/api/admin/orders", "PATCH", {
    id: order,
    status: "cancelled",
  });
  assert.equal(a.r.status, 200, JSON.stringify(a.d));
  a = await call("/api/catalog");
  assert.equal(a.d.products[0].variants[0].stock, 2);
  console.log("PASS cancellation restores stock");
  payload.key = randomUUID();
  a = await call("/api/orders", "POST", payload);
  assert.equal(a.r.status, 201);
  const o2 = a.d.id;
  a = await call("/api/admin/orders", "PATCH", { id: o2, status: "shipped" });
  assert.equal(a.r.status, 409);
  a = await call("/api/admin/orders", "PATCH", { id: o2, status: "confirmed" });
  assert.equal(a.r.status, 200);
  a = await call("/api/admin/orders", "PATCH", {
    id: o2,
    status: "paid",
    reference: "TEST-ONLY-REFERENCE",
  });
  assert.equal(a.r.status, 200);
  a = await call("/api/admin/orders", "PATCH", { id: o2, status: "shipped" });
  assert.equal(a.r.status, 200);
  console.log("PASS verified offline payment gate and shipping");
  const shipment = { carrier: "پست", code: "۰۰۱۲۳۴۵۶" };
  assert.equal(
    (
      await call("/api/admin/orders", "PATCH", {
        id: o2,
        status: "shipped",
        shipment,
      })
    ).r.status,
    200,
  );
  const own = await call("/api/account/orders");
  assert.equal(own.d.orders.find((o) => o.id === o2).shipment.code, "00123456");
  cookie = await session("outsider@example.test");
  assert.equal((await call("/api/account/orders")).d.orders.length, 0);
  assert.equal(
    (
      await call("/api/admin/orders", "PATCH", {
        id: o2,
        status: "shipped",
        shipment,
      })
    ).r.status,
    403,
  );
  cookie = owner;
  assert.equal(
    (
      await call("/api/admin/orders", "PATCH", {
        id: o2,
        status: "shipped",
        shipment: { ...shipment, code: "??" },
      })
    ).r.status,
    400,
  );
  console.log(
    "PASS gallery, private tracking, normalized digits, owner and unrelated customer",
  );
} finally {
  server?.kill();
  await pool.end();
}
