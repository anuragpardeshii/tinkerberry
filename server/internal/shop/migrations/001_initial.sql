CREATE TABLE products (
    id text PRIMARY KEY,
    data jsonb NOT NULL CHECK (jsonb_typeof(data) = 'object'),
    slug text GENERATED ALWAYS AS (data->>'slug') STORED NOT NULL UNIQUE,
    sku text GENERATED ALWAYS AS (data->>'sku') STORED NOT NULL UNIQUE,
    live jsonb CHECK (live IS NULL OR jsonb_typeof(live) = 'object'),
    stock integer NOT NULL CHECK (stock >= 0),
    status text NOT NULL CHECK (status IN ('draft','in_review','published','archived')),
    revision integer NOT NULL CHECK (revision > 0),
    updated_at timestamptz NOT NULL
);
CREATE INDEX products_updated_at ON products (updated_at DESC);
CREATE INDEX products_public_image ON products ((live->>'image')) WHERE status <> 'archived';
CREATE TABLE orders (
    id text PRIMARY KEY,
    data jsonb NOT NULL CHECK (jsonb_typeof(data) = 'object'),
    idempotency_key text NOT NULL UNIQUE,
    token_hash text NOT NULL,
    request_hash text NOT NULL,
    created_at timestamptz NOT NULL
);
CREATE INDEX orders_created_at ON orders (created_at DESC);
CREATE TABLE stock_movements (
    id text PRIMARY KEY,
    product_id text NOT NULL REFERENCES products(id),
    order_id text REFERENCES orders(id) DEFERRABLE INITIALLY DEFERRED,
    delta integer NOT NULL,
    reason text NOT NULL,
    at timestamptz NOT NULL
);
CREATE INDEX stock_movements_product ON stock_movements (product_id, at DESC);
CREATE TABLE sessions (
    id text PRIMARY KEY,
    email text NOT NULL,
    expires_at timestamptz NOT NULL
);
CREATE INDEX sessions_expiry ON sessions (expires_at);
CREATE TABLE enquiries (
    id text PRIMARY KEY,
    name text NOT NULL,
    email text NOT NULL,
    kind text NOT NULL CHECK (kind IN ('bulk','support','newsletter')),
    message text NOT NULL,
    status text NOT NULL CHECK (status IN ('new','resolved')),
    created_at timestamptz NOT NULL
);
CREATE INDEX enquiries_created_at ON enquiries (created_at DESC);
CREATE TABLE audit (
    id text PRIMARY KEY,
    actor text NOT NULL,
    action text NOT NULL,
    entity_id text NOT NULL,
    at timestamptz NOT NULL
);
CREATE INDEX audit_at ON audit (at DESC);
