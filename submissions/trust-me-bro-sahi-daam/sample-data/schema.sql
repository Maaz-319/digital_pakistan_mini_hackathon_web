PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS catalog_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  name_ur TEXT NOT NULL,
  category TEXT NOT NULL,
  unit TEXT NOT NULL,
  sample_dc_rate REAL NOT NULL CHECK (sample_dc_rate > 0),
  image_path TEXT NOT NULL,
  image_credit TEXT NOT NULL,
  image_source TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS vendors (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  owner TEXT NOT NULL,
  area TEXT NOT NULL,
  rating REAL NOT NULL CHECK (rating >= 0 AND rating <= 5),
  review_count INTEGER NOT NULL CHECK (review_count >= 0),
  sample_distance_km REAL NOT NULL CHECK (sample_distance_km >= 0),
  offers_delivery INTEGER NOT NULL CHECK (offers_delivery IN (0, 1)),
  bio TEXT NOT NULL,
  profile_image_path TEXT NOT NULL,
  profile_credit TEXT NOT NULL,
  profile_source TEXT NOT NULL,
  banner_image_path TEXT NOT NULL,
  banner_credit TEXT NOT NULL,
  banner_source TEXT NOT NULL,
  demo_phone TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS vendor_products (
  vendor_id TEXT NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  price REAL NOT NULL CHECK (price > 0),
  PRIMARY KEY (vendor_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_vendor_products_product ON vendor_products(product_id);
