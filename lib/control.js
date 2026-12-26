import { getPool, tx } from "./db.js";
import { defaults, fields, lines, links } from "./appearance.js";
import { z } from "zod";
const email = z.string().trim().toLowerCase().email().max(254);
export function owner() {
  return email.safeParse(process.env.ADMIN_EMAIL).data || "";
}
export const staffEmail = email;
const validImage = (s) =>
  !s ||
  /^\/assets\/[\w.-]+$/.test(s) ||
  /^\/api\/media\/[a-f0-9-]{36}$/.test(s) ||
  (/^https:\/\/[^\s"()'<>\\]+$/.test(s) && URL.canParse(s));
export function checkSettings(v) {
  if (
    !v ||
    typeof v !== "object" ||
    Object.keys(v).some((k) => !Object.hasOwn(fields, k))
  )
    return false;
  for (const [k, [, , type]] of Object.entries(fields)) {
    const s = v[k];
    if (type === "check") {
      if (typeof s !== "boolean") return false;
      continue;
    }
    if (
      typeof s !== "string" ||
      s.length >
        (type === "area"
          ? 5000
          : type === "image"
            ? 1000
            : type === "links"
              ? 1600
              : 180)
    )
      return false;
    if (type === "color" && !/^#[a-f\d]{6}$/i.test(s)) return false;
    if (type === "image" && (!validImage(s) || (!s && k !== "logo")))
      return false;
    if (type === "url" && !/^https:\/\/ble\.ir\/[\w.-]+$/.test(s)) return false;
    if (type === "mode" && !["auto", "off", "on"].includes(s)) return false;
    if (type === "amount" && !/^\d{0,9}$/.test(s)) return false;
    if (
      type === "links" &&
      links(s).some(
        (p) =>
          p.length !== 2 ||
          !p[0] ||
          !/^\/(?:shop|showroom|cart|checkout|favorites|about|account|contact|login|product\/[a-z0-9-]+|pages\/[a-z0-9-]+)?(?:\?[^\s#]*)?$/.test(
            p[1],
          ),
      )
    )
      return false;
  }
  return (
    lines(v.bottom).length === 4 &&
    v.name.trim() &&
    v.title.trim() &&
    v.cta.trim() &&
    lines(v.categories).every((x) => x.length <= 60)
  );
}
export async function setup() {
  await tx(async (c) => {
    await c.query("SELECT pg_advisory_xact_lock(hashtext('elora-control'))");
    const schema = await c.query(
      "SELECT attname FROM pg_attribute WHERE NOT attisdropped AND ((attrelid='products'::regclass AND attname='gallery') OR (attrelid='orders'::regclass AND attname='shipment'))",
    );
    if (schema.rowCount !== 2)
      await c.query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS gallery jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS shipment jsonb;`);
    await c.query(`
  CREATE TABLE IF NOT EXISTS shop_control(id int primary key check(id=1), settings jsonb not null default '{}', revision int not null default 0);
  INSERT INTO shop_control(id) VALUES(1) ON CONFLICT DO NOTHING;
  CREATE TABLE IF NOT EXISTS shop_staff(email text primary key,owner text not null,granted_at timestamptz default now());
  CREATE TABLE IF NOT EXISTS shop_media(id uuid primary key default gen_random_uuid(),mime text not null,body bytea not null);
  CREATE TABLE IF NOT EXISTS shop_pages(slug text primary key,title text not null,body text not null,active boolean not null);
  `);
  });
}
export async function settings() {
  if (!process.env.DATABASE_URL) return { site: defaults, revision: 0 };
  try {
    const {
      rows: [row],
    } = await getPool().query(
      "SELECT settings,revision FROM shop_control WHERE id=1",
    );
    return {
      site: { ...defaults, ...row?.settings },
      revision: row?.revision || 0,
    };
  } catch (e) {
    if (e.code === "42P01") return { site: defaults, revision: 0 };
    throw e;
  }
}
export async function roleFor(address) {
  const root = owner();
  if (!root || !address) return null;
  if (root === address) return "owner";
  try {
    return (
      await getPool().query(
        "SELECT 1 FROM shop_staff WHERE email=$1 AND owner=$2",
        [address, root],
      )
    ).rowCount
      ? "staff"
      : null;
  } catch (e) {
    if (e.code === "42P01") return null;
    throw e;
  }
}
