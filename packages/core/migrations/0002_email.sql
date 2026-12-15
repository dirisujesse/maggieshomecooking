-- Email: unsubscribe links, back-in-stock notices and newsletter issues.

ALTER TABLE newsletter_subscribers ADD COLUMN unsubscribe_token TEXT;
ALTER TABLE newsletter_subscribers ADD COLUMN unsubscribed_at TEXT;
UPDATE newsletter_subscribers SET unsubscribe_token = lower(hex(randomblob(16))) WHERE unsubscribe_token IS NULL;
CREATE UNIQUE INDEX newsletter_subscribers_token ON newsletter_subscribers (unsubscribe_token);

-- Set once the "it's on sale" email has gone to this address.
ALTER TABLE product_waitlist ADD COLUMN notified_at TEXT;

-- One email sent to every subscriber. Sending runs in batches, in email order,
-- so `last_email` is where the next batch starts.
CREATE TABLE newsletter_issues (
  id TEXT PRIMARY KEY,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  link_url TEXT,
  link_label TEXT,
  status TEXT NOT NULL DEFAULT 'sending' CHECK (status IN ('sending', 'sent')),
  sent_count INTEGER NOT NULL DEFAULT 0,
  failed_count INTEGER NOT NULL DEFAULT 0,
  last_email TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  finished_at TEXT
);
