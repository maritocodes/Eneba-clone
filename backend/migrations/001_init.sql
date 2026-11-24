-- Enable trigram indexing for typo-tolerant and partial-name search
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- 1. Users
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE CHECK (email = lower(email)),
    password_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Products (selling price is derived dynamically from cheapest active offer)
CREATE TABLE IF NOT EXISTS products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    description TEXT NOT NULL,
    platform TEXT NOT NULL,
    region TEXT NOT NULL,
    genre TEXT NOT NULL,
    original_price_cents INT CHECK (original_price_cents IS NULL OR original_price_cents > 0),
    image_url TEXT NOT NULL,
    sales_count INT NOT NULL DEFAULT 0 CHECK (sales_count >= 0),
    release_date DATE NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_products_name_trgm ON products USING GIN (name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_products_platform ON products (platform);
CREATE INDEX IF NOT EXISTS idx_products_region ON products (region);
CREATE INDEX IF NOT EXISTS idx_products_genre ON products (genre);
CREATE INDEX IF NOT EXISTS idx_products_sales_count ON products (sales_count DESC);
CREATE INDEX IF NOT EXISTS idx_products_release_date ON products (release_date DESC);

-- 3. Offers
CREATE TABLE IF NOT EXISTS offers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES products(id),
    seller_name TEXT NOT NULL,
    seller_rating NUMERIC(5, 2) NOT NULL CHECK (seller_rating >= 0 AND seller_rating <= 100),
    price_cents INT NOT NULL CHECK (price_cents > 0),
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_offers_product_active_price
    ON offers (product_id, price_cents ASC)
    WHERE is_active = true;

-- 4. Homepage Blocks (backend-driven landing page layout)
CREATE TABLE IF NOT EXISTS homepage_blocks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    type TEXT NOT NULL CHECK (type IN ('banner', 'product_carousel')),
    title TEXT NOT NULL,
    subtitle TEXT,
    sort_order INT NOT NULL,
    config JSONB NOT NULL DEFAULT '{}'::jsonb,
    is_active BOOLEAN NOT NULL DEFAULT true
);

CREATE INDEX IF NOT EXISTS idx_homepage_blocks_active_order
    ON homepage_blocks (sort_order ASC)
    WHERE is_active = true;

-- 5. Cart Items (authenticated users; guests use localStorage + /cart/merge)
CREATE TABLE IF NOT EXISTS cart_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    offer_id UUID NOT NULL REFERENCES offers(id),
    quantity INT NOT NULL CHECK (quantity > 0 AND quantity <= 10),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (user_id, offer_id)
);

CREATE INDEX IF NOT EXISTS idx_cart_items_user_id ON cart_items (user_id);

-- 6. Orders
CREATE TABLE IF NOT EXISTS orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    total_price_cents INT NOT NULL CHECK (total_price_cents >= 0),
    status TEXT NOT NULL DEFAULT 'completed',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_orders_user_created ON orders (user_id, created_at DESC);

-- 7. Order Items (1 row = 1 fulfilled digital key)
CREATE TABLE IF NOT EXISTS order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
    offer_id UUID NOT NULL REFERENCES offers(id) ON DELETE RESTRICT,
    seller_name TEXT NOT NULL,
    unit_price_cents INT NOT NULL CHECK (unit_price_cents > 0),
    digital_key TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items (order_id);