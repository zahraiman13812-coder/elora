// Older installations may predate email authentication. Never modify store tables here.
export async function ensureLoginTables(client){
  const {rows:[state]}=await client.query(`SELECT to_regclass('customers') IS NOT NULL AND
    to_regclass('email_challenges') IS NOT NULL AND to_regclass('customer_sessions') IS NOT NULL AS ready`);
  if(state.ready)return;
  await client.query("SELECT pg_advisory_xact_lock(hashtext('elora-login-schema-v1'))");
  await client.query(`CREATE TABLE IF NOT EXISTS customers (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), email text UNIQUE NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS email_challenges (
 id uuid PRIMARY KEY, email text NOT NULL, code_hash text NOT NULL, attempts integer NOT NULL DEFAULT 0,
 expires_at timestamptz NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), consumed_at timestamptz
);
CREATE INDEX IF NOT EXISTS email_challenges_email_idx ON email_challenges(email,created_at DESC);
CREATE TABLE IF NOT EXISTS customer_sessions (
 token_hash text PRIMARY KEY, customer_id uuid NOT NULL REFERENCES customers(id),
 expires_at timestamptz NOT NULL
);
`);
}
