CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE TABLE IF NOT EXISTS products (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), slug text UNIQUE NOT NULL, name text NOT NULL,
 category text NOT NULL, description text NOT NULL DEFAULT '', image text NOT NULL,
 active boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS variants (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), product_id uuid NOT NULL REFERENCES products(id),
 size text NOT NULL, color text NOT NULL, sku text UNIQUE NOT NULL,
 price_toman integer NOT NULL CHECK(price_toman > 0),
 stock integer NOT NULL CHECK(stock >= 0),
 active boolean NOT NULL DEFAULT true, UNIQUE(product_id,size,color)
);
CREATE TABLE IF NOT EXISTS orders (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), request_key uuid UNIQUE NOT NULL,
 customer_name text NOT NULL, phone text NOT NULL, address text NOT NULL, postal_code text NOT NULL,
 subtotal_toman bigint NOT NULL CHECK(subtotal_toman >=0), shipping_toman integer NOT NULL CHECK(shipping_toman>=0),
 total_toman bigint GENERATED ALWAYS AS (subtotal_toman + shipping_toman) STORED,
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','confirmed','shipped','cancelled')),
 payment_status text NOT NULL DEFAULT 'unpaid' CHECK(payment_status IN ('unpaid','paid')),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS order_items (
 order_id uuid NOT NULL REFERENCES orders(id), variant_id uuid NOT NULL REFERENCES variants(id),
 product_name text NOT NULL, size text NOT NULL, color text NOT NULL, sku text NOT NULL,
 quantity integer NOT NULL CHECK(quantity BETWEEN 1 AND 20),
 price_toman integer NOT NULL CHECK(price_toman>0), PRIMARY KEY(order_id,variant_id)
);
CREATE TABLE IF NOT EXISTS order_events (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, order_id uuid NOT NULL REFERENCES orders(id),
 from_status text, to_status text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS admin_login_attempts (
 bucket text PRIMARY KEY, attempts integer NOT NULL, expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS products_active_idx ON products(active, category);
CREATE INDEX IF NOT EXISTS variants_product_idx ON variants(product_id);
CREATE INDEX IF NOT EXISTS orders_created_idx ON orders(created_at DESC);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_reference text UNIQUE;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS paid_at timestamptz;
ALTER TABLE products ADD COLUMN IF NOT EXISTS model_url text NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS customers (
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
ALTER TABLE orders ADD COLUMN IF NOT EXISTS customer_id uuid REFERENCES customers(id);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_method text NOT NULL DEFAULT 'offline' CHECK(payment_method IN ('offline','bluepal'));
CREATE INDEX IF NOT EXISTS orders_customer_idx ON orders(customer_id,created_at DESC);
CREATE TABLE IF NOT EXISTS payment_attempts (
 order_id uuid PRIMARY KEY REFERENCES orders(id), callback_hash text UNIQUE NOT NULL,
 amount_toman bigint NOT NULL CHECK(amount_toman>0), status text NOT NULL CHECK(status IN ('creating','pending','unknown','paid')),
 track_id text UNIQUE, payment_url text, created_at timestamptz NOT NULL DEFAULT now(), verified_at timestamptz
);
ALTER TABLE payment_attempts ADD COLUMN IF NOT EXISTS last_checked_at timestamptz;

ALTER TABLE products ADD COLUMN IF NOT EXISTS size_chart jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(size_chart)='array');

ALTER TABLE products ADD COLUMN IF NOT EXISTS gallery jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS shipment jsonb;
