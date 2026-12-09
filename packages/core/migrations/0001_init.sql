-- Maggie's Home Cooking — initial schema (Cloudflare D1 / SQLite).
-- Dates are ISO-8601 strings in UTC. Money is stored in kobo (₦1 = 100 kobo).

CREATE TABLE collections (
  slug TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  -- Short label for chips on cards, e.g. "Postpartum"
  short_name TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  -- Chip colour on cards: tomato | green | neutral
  tone TEXT NOT NULL DEFAULT 'neutral',
  -- Card style on the home page: tomato | cocoa | pepper | plain
  theme TEXT NOT NULL DEFAULT 'plain',
  -- Icon name from the shared icon set: bowl | star | leaf | pot | whisk | cup | notes
  icon TEXT NOT NULL DEFAULT 'pot',
  featured INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  -- Optional season for a series, e.g. the Christmas kitchen (YYYY-MM-DD)
  starts_on TEXT,
  ends_on TEXT
);

CREATE TABLE posts (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  body_html TEXT NOT NULL DEFAULT '',
  cover_url TEXT,
  -- Text shown on a coloured tile when a custom post has no cover photo
  cover_label TEXT,
  collection_slug TEXT REFERENCES collections(slug) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'published')),
  publish_at TEXT,
  tags TEXT NOT NULL DEFAULT '[]',
  -- JSON: { prepMinutes, cookMinutes, serves, ingredients: [{amount, item}], steps: [{text, at}], shoppingList }
  recipe TEXT,
  featured INTEGER NOT NULL DEFAULT 0,
  sponsored INTEGER NOT NULL DEFAULT 0,
  sponsor_name TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX posts_status_publish_at ON posts (status, publish_at);
CREATE INDEX posts_collection ON posts (collection_slug);

-- Every upload on the YouTube channel. A post can hold one long video and any number of Shorts.
CREATE TABLE videos (
  youtube_id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('video', 'short')),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  published_at TEXT NOT NULL,
  thumbnail_url TEXT,
  view_count INTEGER NOT NULL DEFAULT 0,
  duration_seconds INTEGER NOT NULL DEFAULT 0,
  -- JSON: [{ at: seconds, title }]
  chapters TEXT NOT NULL DEFAULT '[]',
  post_id TEXT REFERENCES posts(id) ON DELETE SET NULL,
  synced_at TEXT
);
CREATE INDEX videos_post ON videos (post_id);
CREATE INDEX videos_published ON videos (published_at);

CREATE TABLE products (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('wear', 'kitchen', 'pantry')),
  description TEXT NOT NULL DEFAULT '',
  price_kobo INTEGER,
  stock INTEGER,
  status TEXT NOT NULL DEFAULT 'on_sale' CHECK (status IN ('on_sale', 'coming_soon', 'hidden')),
  image_url TEXT,
  -- JSON array of option labels, e.g. ["Regular", "Long", "Kids"]
  options TEXT NOT NULL DEFAULT '[]',
  badge TEXT,
  featured INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE product_waitlist (
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (product_id, email)
);

CREATE TABLE orders (
  id TEXT PRIMARY KEY,
  number INTEGER NOT NULL UNIQUE,
  -- JSON: [{ productId, name, option, quantity, priceKobo }]
  items TEXT NOT NULL,
  total_kobo INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'to_ship' CHECK (status IN ('to_ship', 'shipped', 'delivered', 'cancelled')),
  customer_name TEXT,
  customer_email TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX orders_created ON orders (created_at);

-- Brand partnerships, from the first enquiry on the website to paid.
CREATE TABLE deals (
  id TEXT PRIMARY KEY,
  brand TEXT NOT NULL,
  product TEXT,
  contact_name TEXT,
  email TEXT,
  format TEXT NOT NULL,
  budget TEXT,
  publish_date TEXT,
  message TEXT NOT NULL DEFAULT '',
  stage TEXT NOT NULL DEFAULT 'enquiry' CHECK (stage IN ('enquiry', 'proposal', 'confirmed', 'live', 'paid', 'lost')),
  value_kobo INTEGER,
  film_date TEXT,
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX deals_stage ON deals (stage);

CREATE TABLE supporters (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT,
  tier TEXT NOT NULL CHECK (tier IN ('once', 'friend', 'family')),
  amount_kobo INTEGER NOT NULL,
  -- Name to thank in the video credits; NULL to stay anonymous
  credit_name TEXT,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE newsletter_subscribers (
  email TEXT PRIMARY KEY,
  source TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- Free-form site settings: channel stats from the YouTube sync, contact details, payment links.
CREATE TABLE settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
