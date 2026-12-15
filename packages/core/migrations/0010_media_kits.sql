-- Media kits: the words for a video's on-screen graphics (title, chapters, tips, speaker,
-- ingredients and so on), kept so they can be edited and exported again later. The pictures
-- and videos made from a kit are saved in the media library (R2), not here.
CREATE TABLE IF NOT EXISTS media_kits (
  id TEXT PRIMARY KEY,
  -- The YouTube video or Short the kit is for; null for a kit that isn't tied to one.
  youtube_id TEXT,
  name TEXT NOT NULL,
  -- JSON: the kit's fields, as the dashboard's media kit page writes them.
  data TEXT NOT NULL,
  created_by TEXT,
  updated_by TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE UNIQUE INDEX IF NOT EXISTS media_kits_youtube_id ON media_kits (youtube_id) WHERE youtube_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS media_kits_updated_at ON media_kits (updated_at);
