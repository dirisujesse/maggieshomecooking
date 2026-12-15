-- Roles and invitations for the studio dashboard.
--
-- creator: posts, the YouTube queue, the media library and the media kit.
-- editor:  everything a creator can do, plus collections, the shop, the newsletter,
--          sponsorships and supporters.
-- admin:   everything, including the team and settings. Super users named in the
--          dashboard's config are always admins.
ALTER TABLE admin_users ADD COLUMN role TEXT NOT NULL DEFAULT 'creator'
  CHECK (role IN ('creator', 'editor', 'admin'));

-- Everyone who could sign in before roles existed could use the whole dashboard apart from
-- the team page, so they keep that as editors.
UPDATE admin_users SET role = 'editor';

-- An invited address can sign in even when it isn't on the studio's email domain.
ALTER TABLE admin_users ADD COLUMN invited_by TEXT;
ALTER TABLE admin_users ADD COLUMN invited_at TEXT;
