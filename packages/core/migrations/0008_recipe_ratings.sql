-- Star ratings left by visitors on recipe pages.
--
-- One row per visitor per post: rating again changes the stars instead of
-- adding a vote. `voter` is a random id kept in a cookie on the visitor's
-- browser, never an account or an email. `ip_key` is a hash of the visitor's
-- IP address, the post and the day, so many votes from one connection on one
-- day can be capped without keeping IP addresses or linking a visitor across
-- days or posts.
CREATE TABLE IF NOT EXISTS ratings (
  post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  voter TEXT NOT NULL,
  stars INTEGER NOT NULL CHECK (stars BETWEEN 1 AND 5),
  ip_key TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (post_id, voter)
);

CREATE INDEX IF NOT EXISTS ratings_ip_key ON ratings (ip_key);
