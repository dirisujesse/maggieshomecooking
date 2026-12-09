-- Sample content for local development, taken from the design canvas and the public YouTube channel.
-- Run with `pnpm db:seed:local` after `pnpm db:migrate:local`.
-- In production, videos arrive through "Sync YouTube" in the admin studio and everything else is
-- written in the studio. Values the design left as placeholders (prices, times, servings) stay empty.

INSERT INTO collections (slug, name, short_name, description, tone, theme, icon, featured, sort_order, starts_on, ends_on) VALUES
  ('postpartum-kitchen', 'Postpartum kitchen', 'Postpartum', 'Healing soups, lactation snacks and easy one-pot meals for new mums.', 'tomato', 'tomato', 'bowl', 1, 1, NULL, NULL),
  ('christmas-kitchen', 'Christmas kitchen', 'Christmas', 'A festive recipe a day, 21 December – 1 January.', 'tomato', 'cocoa', 'star', 1, 2, '2026-12-21', '2027-01-01'),
  ('healthy-swaps', 'Healthy swaps', 'Healthy swaps', 'Air fryer granola, yoghurt aioli, juices and smoothies.', 'green', 'pepper', 'leaf', 1, 3, NULL, NULL),
  ('nigerian-classics', 'Nigerian classics', 'Nigerian classics', 'Stews, pepper soups, moi moi, beans porridge and more.', 'neutral', 'plain', 'pot', 1, 4, NULL, NULL),
  ('baking-pastry', 'Baking & pastry', 'Baking', 'Meat pies, buns, cakes and doughs, made from scratch.', 'neutral', 'plain', 'whisk', 0, 5, NULL, NULL),
  ('juices-smoothies', 'Juices & smoothies', 'Smoothies', 'Fresh juices, smoothies and infused water.', 'green', 'plain', 'cup', 0, 6, NULL, NULL),
  ('notes-from-home', 'Notes from home', 'Notes', 'Stories and updates from Maggie.', 'neutral', 'plain', 'notes', 0, 7, NULL, NULL);

INSERT INTO posts (id, slug, title, summary, body_html, cover_url, cover_label, collection_slug, status, publish_at, tags, recipe, featured, created_at, updated_at) VALUES
  ('post_catfish', 'catfish-yam-pepper-soup', 'Catfish & yam pepper soup for postpartum healing',
   'The light, peppery soup that welcomed me back to the kitchen — warming, nourishing and ready in under an hour.',
   '<p>After ten months away, I wanted my first video back to be the bowl I leaned on most after our baby arrived. Pepper soup is what Nigerian mothers are handed in the weeks after birth — light on the stomach, full of warming spice, and easy to eat one-handed.</p><p>Catfish cooks quickly and stays tender, and the yam turns the broth silky without making it heavy. Make the spice blend once and you’ll have it for weeks.</p><div data-type="video-chapters"></div><aside data-type="tip"><p>Rinse the catfish in hot water to remove the slime before cooking — it keeps the broth clear.</p></aside>',
   '/media/seed/catfish-yam-pepper-soup.jpg', NULL, 'postpartum-kitchen', 'published', '2026-11-14T10:00:00.000Z',
   '["soups","catfish","postpartum"]',
   '{"prepMinutes":null,"cookMinutes":null,"serves":null,"shoppingList":true,"ingredients":[{"amount":"1 kg","item":"Fresh catfish, cut into steaks"},{"amount":"½ tuber","item":"Yam, peeled and cubed"},{"amount":"2 tbsp","item":"Homemade pepper soup spice"},{"amount":"2","item":"Scotch bonnet peppers"},{"amount":"1","item":"Onion, chopped"},{"amount":"","item":"Scent leaves (efirin), to finish"},{"amount":"","item":"Crayfish, seasoning and salt to taste"}],"steps":[{"text":"Rinse the catfish in hot water, then set aside with a pinch of salt.","at":null},{"text":"Boil the yam with the onion, peppers and spice blend until just tender.","at":null},{"text":"Lay in the catfish, cover and simmer gently without stirring so the fish holds together.","at":null},{"text":"Season to taste, add the scent leaves and serve hot.","at":null}]}',
   0, '2026-11-14T10:00:00.000Z', '2026-11-14T10:00:00.000Z'),
  ('post_spice', 'pepper-soup-spice', 'How to make pepper soup spice from scratch',
   'The blend I use for my postpartum recovery soups — toasted, ground and stored at home.',
   '<p>Every spice, toasted and ground at home, with a printable recipe card.</p><div data-type="video-chapters"></div>',
   '/media/seed/pepper-soup-spice.jpg', NULL, 'postpartum-kitchen', 'published', '2026-11-28T10:00:00.000Z',
   '["Spice blends","postpartum"]', NULL, 1, '2026-11-28T10:00:00.000Z', '2026-11-28T10:00:00.000Z'),
  ('post_granola', 'air-fryer-granola', 'Crunchy air fryer granola in 25 minutes',
   'Big crunchy clusters in 25 minutes, plus a lactation-friendly version.',
   '<p>Big crunchy clusters in 25 minutes, no oven needed — plus a lactation-friendly version for breastfeeding mums.</p>',
   '/media/seed/air-fryer-granola.jpg', NULL, 'healthy-swaps', 'published', '2026-12-06T10:00:00.000Z',
   '["Air fryer","granola"]', NULL, 0, '2026-12-06T10:00:00.000Z', '2026-12-06T10:00:00.000Z'),
  ('post_potatoes', 'crispy-smashed-potatoes', 'Crispy smashed potatoes with Greek yoghurt aioli',
   'Crispy, fluffy potatoes with a garlic herb dip made from Greek yoghurt.',
   '<p>Crispy, fluffy potatoes with a garlic herb aioli made from Greek yoghurt — a lighter swap for the usual mayonnaise dip.</p><div data-type="video-chapters"></div>',
   '/media/seed/smashed-potatoes.jpg', NULL, 'healthy-swaps', 'published', '2025-11-28T10:00:00.000Z',
   '["Sides","potatoes"]', NULL, 0, '2025-11-28T10:00:00.000Z', '2025-11-28T10:00:00.000Z'),
  ('post_notes_back', 'coming-back-to-the-kitchen', 'Coming back to the kitchen after baby',
   'Why I took ten months off, and what’s cooking next.',
   '<p>Why I took ten months off, and what’s cooking next.</p>',
   NULL, 'Notes from home', 'notes-from-home', 'published', '2026-12-02T10:00:00.000Z',
   '["family"]', NULL, 0, '2026-12-02T10:00:00.000Z', '2026-12-02T10:00:00.000Z'),
  ('post_christmas', 'christmas-kitchen-12-days', 'Christmas kitchen: 12 days of festive recipes',
   'A festive recipe a day, 21 December – 1 January.', '', NULL, 'Xmas', 'christmas-kitchen', 'draft', NULL,
   '["christmas"]', NULL, 0, '2026-12-08T10:00:00.000Z', '2026-12-08T10:00:00.000Z'),
  ('post_stew', 'ultimate-chicken-stew', 'Ultimate chicken stew recipe',
   'Nigerian chicken stew, from the base prep to the final simmer.', '', '/media/seed/short-ultimate-chicken-stew.jpg', NULL,
   'nigerian-classics', 'draft', NULL, '["stew","chicken"]', NULL, 0, '2025-11-22T10:00:00.000Z', '2025-11-22T10:00:00.000Z');

INSERT INTO videos (youtube_id, kind, title, description, published_at, thumbnail_url, view_count, duration_seconds, chapters, post_id, synced_at) VALUES
  ('8VS2XkN82Wo', 'video', 'Catfish & Yam Peppersoup Recipe | Ultimate Postpartum Healing & Baby Update', '', '2026-11-14T10:00:00.000Z', '/media/seed/catfish-yam-pepper-soup.jpg', 220, 268,
   '[{"at":0,"title":"A baby update"},{"at":null,"title":"Cleaning the catfish"},{"at":null,"title":"Cooking the yam"},{"at":null,"title":"Seasoning and serving"}]', 'post_catfish', '2026-12-09T13:20:00.000Z'),
  ('wZvpvjE4yz8', 'short', 'Catfish and Yam Pepper Soup (Best Postpartum Healing Recipe)', '', '2026-11-16T10:00:00.000Z', '/media/seed/short-catfish-pepper-soup.jpg', 1221, 58, '[]', 'post_catfish', '2026-12-09T13:20:00.000Z'),
  ('3M_4P4cOkmk', 'video', 'How To Make Pepper-soup Spice From Scratch (Postpartum Recovery Blend)', '', '2026-11-28T10:00:00.000Z', '/media/seed/pepper-soup-spice.jpg', 44, 670, '[]', 'post_spice', '2026-12-09T13:20:00.000Z'),
  ('fMqzw2t5kqI', 'short', 'Best Peppersoup Spice', '', '2026-11-29T10:00:00.000Z', '/media/seed/pepper-soup-spice.jpg', 1193, 55, '[]', 'post_spice', '2026-12-09T13:20:00.000Z'),
  ('GP4GmdypLlI', 'short', 'Air Fryer Granola in 60 Seconds', '', '2026-12-06T10:00:00.000Z', '/media/seed/short-lactation-granola.jpg', 96, 60, '[]', 'post_granola', '2026-12-09T13:20:00.000Z'),
  ('JQYUMwqM198', 'short', 'Lactation Granola Every Breastfeeding Mom Needs', '', '2026-12-06T12:00:00.000Z', '/media/seed/short-lactation-granola.jpg', 66, 52, '[]', NULL, '2026-12-09T13:20:00.000Z'),
  ('Lb_skv1dmI4', 'short', 'How to Get BIG Granola Clusters (Easy Tip)', '', '2026-12-06T13:00:00.000Z', '/media/seed/short-granola-clusters.jpg', 22, 40, '[]', NULL, '2026-12-09T13:20:00.000Z'),
  ('fkmgxyiJCq0', 'short', 'Shredding Fresh Coconut in a Food Processor', '', '2026-12-06T14:00:00.000Z', '/media/seed/short-shredding-coconut.jpg', 77, 35, '[]', NULL, '2026-12-09T13:20:00.000Z'),
  ('lGuts0idxiQ', 'video', 'Crispy Smashed Potatoes with Garlic Herb Aioli Recipe [Healthy Greek Yogurt Dip]', '', '2025-11-28T10:00:00.000Z', '/media/seed/smashed-potatoes.jpg', 164, 581, '[]', 'post_potatoes', '2026-12-09T13:20:00.000Z'),
  ('2NEpdiNdm-U', 'short', 'Crispy Smashed Potatoes', '', '2025-11-29T10:00:00.000Z', '/media/seed/short-smashed-potatoes.jpg', 2145, 58, '[]', 'post_potatoes', '2026-12-09T13:20:00.000Z'),
  ('8ur6bczBZtc', 'short', 'Greek Yogurt Aioli', '', '2025-11-30T10:00:00.000Z', '/media/seed/smashed-potatoes.jpg', 1000, 45, '[]', 'post_potatoes', '2026-12-09T13:20:00.000Z'),
  ('YOt8RNgNpno', 'short', 'Chicken Stew Base Prep', '', '2025-11-22T10:00:00.000Z', '/media/seed/short-chicken-stew-base.jpg', 1408, 50, '[]', 'post_stew', '2026-12-09T13:20:00.000Z'),
  ('lA9E6Vw7GG8', 'short', 'Ultimate Chicken Stew Recipe', '', '2025-11-23T10:00:00.000Z', '/media/seed/short-ultimate-chicken-stew.jpg', 1756, 59, '[]', 'post_stew', '2026-12-09T13:20:00.000Z');

INSERT INTO products (id, slug, name, category, description, price_kobo, stock, status, image_url, options, badge, featured, sort_order) VALUES
  ('prod_apron', 'signature-polka-dot-apron', 'Signature polka-dot apron', 'wear', 'Black and white polka dots with the Maggie’s mark on the chest.', NULL, NULL, 'on_sale', NULL, '["Regular","Long","Kids"]', 'As seen in every video', 1, 1),
  ('prod_mug', 'seasoned-with-love-mug', '“Seasoned with love” mug', 'kitchen', '', NULL, NULL, 'on_sale', NULL, '[]', NULL, 0, 2),
  ('prod_tote', 'market-tote', 'Market tote', 'wear', '', NULL, NULL, 'on_sale', NULL, '[]', NULL, 0, 3),
  ('prod_tee', 'fork-and-smile-tee', 'Fork & smile tee', 'wear', '', NULL, NULL, 'on_sale', NULL, '["S","M","L","XL"]', NULL, 0, 4),
  ('prod_towels', 'tea-towel-set', 'Tea towel set', 'kitchen', '', NULL, NULL, 'on_sale', NULL, '[]', NULL, 0, 5),
  ('prod_cards', 'printed-recipe-card-set', 'Printed recipe card set', 'kitchen', '', NULL, NULL, 'on_sale', NULL, '[]', NULL, 0, 6),
  ('prod_spice', 'pepper-soup-spice-blend', 'Pepper soup spice blend', 'pantry', 'Maggie’s pepper soup spice, bottled.', NULL, NULL, 'coming_soon', NULL, '[]', NULL, 0, 7);

INSERT INTO settings (key, value) VALUES
  ('owner_name', 'Maggie'),
  ('channel_url', 'https://www.youtube.com/@maggiesHomeCooking'),
  ('facebook_url', ''),
  ('substack_url', 'https://substack.com/@magdalenedirisu'),
  ('channel_video_count', '223'),
  ('channel_subscriber_count', ''),
  ('channel_view_count', ''),
  ('partnerships_email', ''),
  ('reply_days', ''),
  ('media_kit_url', ''),
  ('support_once_url', ''),
  ('support_friend_url', ''),
  ('support_family_url', ''),
  ('support_once_amount_kobo', ''),
  ('support_friend_amount_kobo', ''),
  ('support_family_amount_kobo', ''),
  ('rate_sponsored_recipe_kobo', ''),
  ('rate_product_integration_kobo', ''),
  ('rate_shorts_bundle_kobo', ''),
  ('budget_ranges', ''),
  ('delivery_note', ''),
  ('payment_provider', ''),
  ('contact_email', ''),
  ('hero_sticker', 'I’m back!');
