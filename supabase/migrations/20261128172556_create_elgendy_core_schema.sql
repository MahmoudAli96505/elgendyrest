/*
# El Gendy Restaurant - core schema

1. New Tables
- `admin_users`: admin accounts. `username` unique, `password_hash` (scrypt salted hex), `salt`, `password_changed_at`.
- `admin_sessions`: server-side sessions. `token_hash` (sha256 of token), `admin_id`, `expires_at`, `created_at`, `ip`.
- `login_attempts`: brute-force rate limiting log (`username`, `ip`, `success`, `created_at`).
- `categories`: menu categories. `slug` unique stable id, `name_ar`, `name_en`, `description_ar`, `description_en`, `image_url`, `sort_order`, `is_active`.
- `products`: menu items. `category_id` FK (RESTRICT so delete requires moving children), name/description ar+en, `base_price` numeric, `size_options` jsonb array [{label_ar,label_en,price}] (null for single-price items; single price lives in base_price), `customization_options` jsonb array [{id,label_ar,label_en,default}] for meat-meal style choices, `image_url`, `images` jsonb array of extra urls, `is_available`, `is_featured`, `is_note` (informational note rows, not purchasable), `sort_order`.
- `delivery_areas`: unified Ajman + Sharjah areas. `emirate` ('ajman'|'sharjah'), `name_ar` (exact source name), `fee` numeric, `sort_order`, `is_active`, `name_en` optional.
- `orders`: customer orders. `order_number` text unique, `order_type` ('pickup'|'delivery'), status enum-like text ('new','accepted','preparing','ready','out_for_delivery','completed','cancelled'), customer fields, delivery fields (emirate, area, address, lat, lng, address_text, location_instructions), `payment_method` ('cash'|'card'), `delivery_fee`, `subtotal`, `total`, `general_notes`, `items` jsonb snapshot (name_ar/name_en, quantity, unit_price, size_label, customization, item_note), `created_at`.
- `settings`: key/value store. `key` text primary key, `value` jsonb.
2. Columns / notes
- Prices stored as numeric(10,2). Ajman fees seeded exactly as source file (2/3/5 AED).
- `orders.order_number` uses format EG-YYYYMMDD-XXXX via check-free generated default in app code (stored as text unique).
3. Security
- RLS ENABLED on ALL tables.
- Public (anon, authenticated): SELECT only on categories/products (active menu is filtered by is_active/is_available columns, not by policy) and delivery_areas, settings. No write grants to anon/authenticated anywhere.
- orders: NO anon/authenticated policies at all (not granted either) - orders only via service_role (order submission edge function + admin dashboard).
- admin_users, admin_sessions, login_attempts: no grants to anon/authenticated; only service_role.
- All tables granted to service_role with full CRUD.
4. Notes
- Storage bucket `menu-images` created in a follow-up migration (needs storage schema policies).
*/

-- ============ admin tables (service_role only) ============
CREATE TABLE IF NOT EXISTS admin_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username text UNIQUE NOT NULL,
  password_hash text NOT NULL,
  salt text NOT NULL,
  password_changed_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS admin_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token_hash text UNIQUE NOT NULL,
  admin_id uuid NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS login_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username text,
  ip text,
  success boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============ menu ============
CREATE TABLE IF NOT EXISTS categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  name_ar text NOT NULL,
  name_en text NOT NULL,
  description_ar text NOT NULL DEFAULT '',
  description_en text NOT NULL DEFAULT '',
  image_url text NOT NULL DEFAULT '',
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  name_ar text NOT NULL,
  name_en text NOT NULL,
  description_ar text NOT NULL DEFAULT '',
  description_en text NOT NULL DEFAULT '',
  base_price numeric(10,2),
  size_options jsonb NOT NULL DEFAULT '[]'::jsonb,
  customization_options jsonb NOT NULL DEFAULT '[]'::jsonb,
  image_url text NOT NULL DEFAULT '',
  images jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_available boolean NOT NULL DEFAULT true,
  is_featured boolean NOT NULL DEFAULT false,
  is_note boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_categories_sort ON categories(sort_order);

-- ============ delivery ============
CREATE TABLE IF NOT EXISTS delivery_areas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  emirate text NOT NULL CHECK (emirate IN ('ajman','sharjah')),
  name_ar text NOT NULL,
  name_en text NOT NULL DEFAULT '',
  fee numeric(10,2) NOT NULL DEFAULT 0,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============ orders (service_role only) ============
CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text UNIQUE NOT NULL,
  order_type text NOT NULL CHECK (order_type IN ('pickup','delivery')),
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','accepted','preparing','ready','out_for_delivery','completed','cancelled')),
  customer_name text NOT NULL,
  customer_phone text NOT NULL,
  emirate text,
  area text,
  address text,
  building text,
  apartment text,
  location_instructions text,
  latitude double precision,
  longitude double precision,
  location_address text,
  payment_method text NOT NULL CHECK (payment_method IN ('cash','card')),
  delivery_fee numeric(10,2) NOT NULL DEFAULT 0,
  subtotal numeric(10,2) NOT NULL,
  total numeric(10,2) NOT NULL,
  general_notes text NOT NULL DEFAULT '',
  items jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);

-- ============ settings ============
CREATE TABLE IF NOT EXISTS settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL
);

-- ============ RLS ============
ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE login_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE delivery_areas ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;

-- public read of menu / delivery areas / settings
DROP POLICY IF EXISTS "Public read categories" ON categories;
CREATE POLICY "Public read categories" ON categories FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public read products" ON products;
CREATE POLICY "Public read products" ON products FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public read delivery_areas" ON delivery_areas;
CREATE POLICY "Public read delivery_areas" ON delivery_areas FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public read settings" ON settings;
CREATE POLICY "Public read settings" ON settings FOR SELECT TO anon, authenticated USING (true);

-- no policies for orders / admin_users / admin_sessions / login_attempts -> denied to anon+authenticated

-- ============ grants ============
GRANT SELECT ON categories, products, delivery_areas, settings TO anon, authenticated;
GRANT ALL ON admin_users, admin_sessions, login_attempts, orders, categories, products, delivery_areas, settings TO service_role;