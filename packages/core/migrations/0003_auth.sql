-- Sign-in for the studio dashboard: a code emailed to an @maggieshomecooking.com
-- address, then, for people who turn it on, a code from an authenticator app.

-- Everyone who has signed in. Super users are named in the dashboard's config, not here.
CREATE TABLE admin_users (
  email TEXT PRIMARY KEY,
  -- Base32 secret for the authenticator app; set while setting up, confirmed by totp_enabled_at.
  totp_secret TEXT,
  totp_enabled_at TEXT,
  -- The last 30-second step a code was accepted for, so a code can't be used twice.
  totp_last_step INTEGER,
  blocked_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  last_sign_in_at TEXT
);

-- Codes emailed at sign-in. Only a hash is kept; a code works once, for ten minutes.
CREATE TABLE admin_login_codes (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX admin_login_codes_email ON admin_login_codes (email, created_at);

-- Signed-in browsers. The cookie holds a random token; only its hash is kept.
-- A session waiting for the authenticator code has pending_totp = 1.
CREATE TABLE admin_sessions (
  token_hash TEXT PRIMARY KEY,
  email TEXT NOT NULL REFERENCES admin_users (email) ON DELETE CASCADE,
  pending_totp INTEGER NOT NULL DEFAULT 0,
  attempts INTEGER NOT NULL DEFAULT 0,
  user_agent TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  last_seen_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  expires_at TEXT NOT NULL
);
CREATE INDEX admin_sessions_email ON admin_sessions (email);
