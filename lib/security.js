import { currentCustomer } from "./session.js";
import { roleFor } from "./control.js";
export async function adminRole() {
  return roleFor((await currentCustomer())?.email);
}
export async function authorized() {
  return Boolean(await adminRole());
}
export function sameOrigin(req) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  try {
    return !!origin && new URL(origin).host === host;
  } catch {
    return false;
  }
}
export const json = (data, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
export function error(e) {
  if (e?.publicMessage)
    return json({ error: e.publicMessage }, e.status || 400);
  console.error("ELORA request failed:", e?.code || e?.message || "unknown");
  return json({ error: "خطای سرور؛ دوباره تلاش کنید." }, 500);
}
export function fail(message, status = 400) {
  const e = new Error(message);
  e.publicMessage = message;
  e.status = status;
  throw e;
}
