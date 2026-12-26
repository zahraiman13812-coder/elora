import { missing, checkRecipient } from "./mail.js";
import { ensureLoginTables } from "./loginSchema.js";
import {
  randomBytes,
  randomInt,
  randomUUID,
  createHash,
  createHmac,
  timingSafeEqual,
} from "node:crypto";
import { getPool, tx } from "./db.js";
import { loginReady, sendCode } from "./providers.js";
export const digest = (value) =>
  createHash("sha256").update(value).digest("hex");
export const normalizedEmail = (value) =>
  typeof value === "string" ? value.trim().toLowerCase() : "";
const mac = (id, code) =>
  createHmac("sha256", process.env.SESSION_SECRET)
    .update(id + ":" + code)
    .digest("hex");
const issue = (message, status) =>
  Object.assign(Error(message), { publicMessage: message, status });
export const sessionCookie = "elora_session";
export const sessionOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
  maxAge: 60 * 60 * 24 * 7,
};
export async function startLogin(email, deliver = sendCode) {
  if (!loginReady()) {
    console.error("ELORA OTP configuration", missing().join(","));
    throw issue(
      "تنظیمات ورود ایمیلی کامل نیست. لطفاً به پشتیبانی اطلاع دهید.",
      503,
    );
  }
  checkRecipient(email);
  const id = randomUUID(),
    code = String(randomInt(100000, 1000000));
  try {
    await tx(async (c) => {
      await ensureLoginTables(c);
      await c.query(
        "SELECT pg_advisory_xact_lock(hashtext('elora-email-global'))",
      );
      const {
        rows: [r],
      } = await c.query(
        "SELECT count(*) FILTER(WHERE email=$1)::int AS personal,count(*)::int AS global,count(*) FILTER(WHERE email=$1 AND created_at>now()-interval '60 seconds')::int AS recent FROM email_challenges WHERE created_at>now()-interval '1 hour'",
        [email],
      );
      if (r.personal >= 5 || r.global >= 100 || r.recent)
        throw issue("تعداد درخواست زیاد است؛ کمی صبر کنید.", 429);
      await c.query(
        "UPDATE email_challenges SET consumed_at=now() WHERE email=$1 AND consumed_at IS NULL",
        [email],
      );
      await c.query(
        "INSERT INTO email_challenges(id,email,code_hash,expires_at) VALUES($1,$2,$3,now()+interval '10 minutes')",
        [id, email, mac(id, code)],
      );
    });
  } catch (e) {
    if (e.publicMessage) throw e;
    console.error("ELORA OTP database", e.code || "connection");
    throw issue(
      "ارتباط با پایگاه داده ورود برقرار نشد. لطفاً به پشتیبانی اطلاع دهید.",
      503,
    );
  }
  try {
    await deliver(email, code);
  } catch (e) {
    console.error("ELORA OTP failed", e.name);
    await getPool()
      .query("UPDATE email_challenges SET consumed_at=now() WHERE id=$1", [id])
      .catch(() => console.error("OTP cleanup failed"));
    if (e.publicMessage) throw e;
    throw issue("ارسال ایمیل انجام نشد. یک دقیقه دیگر تلاش کنید.", 503);
  }
  return id;
}
export async function finishLogin(id, code) {
  if (!loginReady()) throw issue("ورود ایمیلی هنوز تنظیم نشده است.", 503);
  const result = await tx(async (c) => {
    const {
      rows: [r],
    } = await c.query(
      "SELECT *,expires_at>now() AS valid FROM email_challenges WHERE id=$1 FOR UPDATE",
      [id],
    );
    if (!r || !r.valid || r.consumed_at || r.attempts >= 5) return null;
    await c.query(
      "UPDATE email_challenges SET attempts=attempts+1 WHERE id=$1",
      [id],
    );
    if (
      !timingSafeEqual(
        Buffer.from(r.code_hash, "hex"),
        Buffer.from(mac(id, code), "hex"),
      )
    )
      return null;
    await c.query("UPDATE email_challenges SET consumed_at=now() WHERE id=$1", [
      id,
    ]);
    const {
      rows: [customer],
    } = await c.query(
      "INSERT INTO customers(email) VALUES($1) ON CONFLICT(email) DO UPDATE SET email=excluded.email RETURNING id,email",
      [r.email],
    );
    const token = randomBytes(32).toString("base64url");
    await c.query(
      "INSERT INTO customer_sessions(token_hash,customer_id,expires_at) VALUES($1,$2,now()+interval '7 days')",
      [digest(token), customer.id],
    );
    return { token, customer };
  });
  if (!result) throw issue("کد نادرست، مصرف‌شده یا منقضی است.", 401);
  return result;
}
export async function customerForToken(token) {
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token) || !process.env.DATABASE_URL)
    return null;
  const {
    rows: [r],
  } = await getPool().query(
    "SELECT c.id,c.email FROM customer_sessions s JOIN customers c ON c.id=s.customer_id WHERE s.token_hash=$1 AND s.expires_at>now()",
    [digest(token)],
  );
  return r || null;
}
export async function revoke(token) {
  if (token && process.env.DATABASE_URL)
    await getPool().query("DELETE FROM customer_sessions WHERE token_hash=$1", [
      digest(token),
    ]);
}
