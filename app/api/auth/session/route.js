import { currentCustomer } from "../../../../lib/session.js";
import { loginReady } from "../../../../lib/providers.js";
import { json, error } from "../../../../lib/security.js";
export async function GET() {
  try {
    const c = await currentCustomer();
    return json({
      enabled: loginReady(),
      customer: c ? { email: c.email } : null,
    });
  } catch (e) {
    return error(e);
  }
}
