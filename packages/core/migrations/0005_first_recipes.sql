-- Recipe posts for seven videos, written from their descriptions, chapters and transcripts,
-- published straight away. A post someone has already edited is left as it is.

-- The collections these posts belong to (kept if they already exist).
INSERT OR IGNORE INTO collections (slug, name, short_name, description, tone, theme, icon, featured, sort_order) VALUES ('healthy-swaps', 'Healthy swaps', 'Healthy swaps', 'Granola, homemade coconut milk, oat wraps and natural sweeteners.', 'green', 'pepper', 'leaf', 1, 1);
INSERT OR IGNORE INTO collections (slug, name, short_name, description, tone, theme, icon, featured, sort_order) VALUES ('nigerian-classics', 'Nigerian classics', 'Nigerian classics', 'Porridges, stews, pepper soups and more.', 'neutral', 'plain', 'pot', 1, 2);
INSERT OR IGNORE INTO collections (slug, name, short_name, description, tone, theme, icon, featured, sort_order) VALUES ('baking-pastry', 'Baking & pastry', 'Baking', 'Muffins, wraps and doughs, made from scratch.', 'neutral', 'plain', 'whisk', 1, 3);
INSERT OR IGNORE INTO collections (slug, name, short_name, description, tone, theme, icon, featured, sort_order) VALUES ('juices-smoothies', 'Juices & smoothies', 'Smoothies', 'Zobo, fresh juices and smoothies.', 'green', 'plain', 'cup', 1, 4);

-- Nigerian yam porridge (asaro) with sweet potato and ugu (WU5XuLlh8EE)
-- A video synced before drafts were made has no post yet: start one.
INSERT INTO posts (id, slug, title, cover_url, status, publish_at, created_at, updated_at)
  SELECT 'post_yt_WU5XuLlh8EE', CASE WHEN EXISTS (SELECT 1 FROM posts WHERE slug = 'yam-porridge-asaro') THEN 'yam-porridge-asaro-recipe' ELSE 'yam-porridge-asaro' END, 'Nigerian yam porridge (asaro) with sweet potato and ugu', v.thumbnail_url, 'draft', v.published_at, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  FROM videos v WHERE v.youtube_id = 'WU5XuLlh8EE' AND v.post_id IS NULL;
UPDATE videos SET post_id = 'post_yt_WU5XuLlh8EE' WHERE youtube_id = 'WU5XuLlh8EE' AND post_id IS NULL AND EXISTS (SELECT 1 FROM posts WHERE id = 'post_yt_WU5XuLlh8EE');
UPDATE posts SET
  title = 'Nigerian yam porridge (asaro) with sweet potato and ugu',
  slug = CASE WHEN slug = 'yam-porridge-asaro' OR NOT EXISTS (SELECT 1 FROM posts WHERE slug = 'yam-porridge-asaro') THEN 'yam-porridge-asaro' ELSE slug END,
  summary = 'My family’s asaro: yam and sweet potato simmered in a rich palm oil pepper sauce with dry mackerel, crayfish and fresh ugu. Creamy, savoury and comforting.',
  body_html = '<p>If you’ve been looking to up your porridge game, this one is for you. Yam porridge, or asaro, is one of the most comforting meals in a Nigerian kitchen, and this is my family recipe. I use a mix of yam and sweet potato, so it turns out creamy with a gentle sweetness, all cooked in a rich palm oil pepper sauce.</p>
<p>Smoky dry mackerel and ground crayfish give it its deep, savoury flavour, and fresh pumpkin leaves (ugu) go in at the end for colour and goodness. It all cooks in one pot, and it’s easy to follow even if you’re new to Nigerian cooking.</p>
<div data-type="video-chapters"></div>
<h2>Why sweet potato?</h2>
<p>Sweet potato cooks down softer than yam, so it helps thicken the porridge and balances the heat of the scotch bonnets with a little natural sweetness. If you only have yam, it still works. Just use a little more.</p>
<aside data-type="tip"><p>For a creamy porridge, mash a few pieces of the cooked yam and sweet potato against the side of the pot and stir them back in. They thicken the sauce beautifully.</p></aside>
<h2>Make it your own</h2>
<p>Adjust the scotch bonnets to suit your family. Leave them out for little ones, or add more if you like it fiery. Dry fish, smoked fish or a little stockfish work well in place of the mackerel.</p>',
  collection_slug = (SELECT slug FROM collections WHERE slug = 'nigerian-classics'),
  tags = '["Yam", "Porridge", "Palm oil", "One pot"]',
  recipe = '{"prepMinutes": null, "cookMinutes": null, "serves": null, "shoppingList": true, "ingredients": [{"amount": "1 medium", "item": "yam"}, {"amount": "2", "item": "sweet potatoes"}, {"amount": "1 cup", "item": "palm oil"}, {"amount": "1 tsp", "item": "vegetable oil"}, {"amount": "4", "item": "dry mackerel"}, {"amount": "5 medium", "item": "fresh tomatoes"}, {"amount": "100 g", "item": "red bell peppers (tatashe)"}, {"amount": "100 g", "item": "chilli peppers"}, {"amount": "24 g", "item": "scotch bonnets (atarodo)"}, {"amount": "1/2 cup", "item": "ground crayfish (a good handful)"}, {"amount": "1 bunch", "item": "pumpkin leaves (ugu)"}, {"amount": "1 large", "item": "onion"}, {"amount": "", "item": "seasoning cubes, to taste"}, {"amount": "", "item": "salt, to taste"}], "steps": [{"text": "Peel the yam and sweet potatoes, cut them into chunks and wash them well. Keep them in a bowl of water while you get everything else ready.", "at": 75}, {"text": "Wash the tomatoes, bell peppers, chilli peppers, scotch bonnets and onion, and cut them roughly. Clean the dry mackerel and break it into pieces.", "at": 183}, {"text": "Wash the pumpkin leaves (ugu) and slice them thinly.", "at": 287}, {"text": "Blend the tomatoes, peppers and scotch bonnets with part of the onion in a food processor. I like it a little coarse.", "at": 317}, {"text": "Heat the palm oil with the vegetable oil, then fry the rest of the onion until soft. Add the blended pepper mix and fry it, stirring, until it thickens and the oil rises to the top. Stir in the crayfish and seasoning.", "at": 353}, {"text": "Add the yam and sweet potato and the mackerel, then pour in just enough water to cover. Cook until the yam is soft.", "at": 430}, {"text": "Mash a few pieces of yam into the sauce to make it creamy, stir in the ugu, add salt to taste and let it simmer for a couple of minutes before serving.", "at": 430}]}',
  status = 'published',
  publish_at = COALESCE(publish_at, (SELECT published_at FROM videos WHERE youtube_id = 'WU5XuLlh8EE')),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = (SELECT post_id FROM videos WHERE youtube_id = 'WU5XuLlh8EE') AND updated_at = created_at;

-- Easy air fryer muffins (dPjdBJnpwY0)
-- A video synced before drafts were made has no post yet: start one.
INSERT INTO posts (id, slug, title, cover_url, status, publish_at, created_at, updated_at)
  SELECT 'post_yt_dPjdBJnpwY0', CASE WHEN EXISTS (SELECT 1 FROM posts WHERE slug = 'air-fryer-muffins') THEN 'air-fryer-muffins-recipe' ELSE 'air-fryer-muffins' END, 'Easy air fryer muffins', v.thumbnail_url, 'draft', v.published_at, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  FROM videos v WHERE v.youtube_id = 'dPjdBJnpwY0' AND v.post_id IS NULL;
UPDATE videos SET post_id = 'post_yt_dPjdBJnpwY0' WHERE youtube_id = 'dPjdBJnpwY0' AND post_id IS NULL AND EXISTS (SELECT 1 FROM posts WHERE id = 'post_yt_dPjdBJnpwY0');
UPDATE posts SET
  title = 'Easy air fryer muffins',
  slug = CASE WHEN slug = 'air-fryer-muffins' OR NOT EXISTS (SELECT 1 FROM posts WHERE slug = 'air-fryer-muffins') THEN 'air-fryer-muffins' ELSE slug END,
  summary = 'Quick, simple muffins baked in the air fryer with seven everyday ingredients. A lightly sweet, fluffy bake, no oven needed.',
  body_html = '<p>This was the second episode of my air fryer review series, where I put the bake setting of my Instant Vortex Plus to the test. Muffins felt like the perfect challenge, and the results were lovely: risen, fluffy and golden, with no oven in sight.</p>
<p>You only need seven everyday ingredients and one bowl for the dry and one for the wet. They’re lightly sweet, so they’re just as good for breakfast as for a snack, and they make a great base for whatever you like to add.</p>
<div data-type="video-chapters"></div>
<aside data-type="tip"><p>Mix the wet and dry ingredients only until you can’t see any more flour. Over-mixing makes muffins tough.</p></aside>
<h2>Make it your own</h2>
<p>Fold in a handful of raisins, chocolate chips or chopped nuts just before you fill the moulds. Every air fryer bakes a little differently, so check your first batch towards the end and test with a skewer.</p>',
  collection_slug = (SELECT slug FROM collections WHERE slug = 'baking-pastry'),
  tags = '["Air fryer", "Baking", "Muffins"]',
  recipe = '{"prepMinutes": null, "cookMinutes": null, "serves": null, "shoppingList": true, "ingredients": [{"amount": "2 cups", "item": "plain (all-purpose) flour"}, {"amount": "1 cup", "item": "UHT milk"}, {"amount": "1/2 cup", "item": "vegetable oil"}, {"amount": "1/4 cup", "item": "sugar"}, {"amount": "1/2 tsp", "item": "salt"}, {"amount": "3 tsp", "item": "baking powder"}, {"amount": "1 large", "item": "egg"}], "steps": [{"text": "In a large bowl, mix the flour, sugar, salt and baking powder.", "at": 14}, {"text": "In another bowl, whisk the milk, vegetable oil and egg together.", "at": 74}, {"text": "Pour the wet ingredients into the dry ones and mix gently, just until combined.", "at": 119}, {"text": "Preheat your air fryer on its bake setting.", "at": 138}, {"text": "Spoon the batter into cupcake moulds, filling each about two-thirds full.", "at": 161}, {"text": "Bake until the muffins have risen and are golden, and a skewer pushed into the middle comes out clean.", "at": 188}, {"text": "Let them cool for a few minutes before you dig in.", "at": 220}]}',
  status = 'published',
  publish_at = COALESCE(publish_at, (SELECT published_at FROM videos WHERE youtube_id = 'dPjdBJnpwY0')),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = (SELECT post_id FROM videos WHERE youtube_id = 'dPjdBJnpwY0') AND updated_at = created_at;

-- Homemade zobo drink with pineapple, orange and ginger (7seVxF746z0)
-- A video synced before drafts were made has no post yet: start one.
INSERT INTO posts (id, slug, title, cover_url, status, publish_at, created_at, updated_at)
  SELECT 'post_yt_7seVxF746z0', CASE WHEN EXISTS (SELECT 1 FROM posts WHERE slug = 'zobo-drink') THEN 'zobo-drink-recipe' ELSE 'zobo-drink' END, 'Homemade zobo drink with pineapple, orange and ginger', v.thumbnail_url, 'draft', v.published_at, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  FROM videos v WHERE v.youtube_id = '7seVxF746z0' AND v.post_id IS NULL;
UPDATE videos SET post_id = 'post_yt_7seVxF746z0' WHERE youtube_id = '7seVxF746z0' AND post_id IS NULL AND EXISTS (SELECT 1 FROM posts WHERE id = 'post_yt_7seVxF746z0');
UPDATE posts SET
  title = 'Homemade zobo drink with pineapple, orange and ginger',
  slug = CASE WHEN slug = 'zobo-drink' OR NOT EXISTS (SELECT 1 FROM posts WHERE slug = 'zobo-drink') THEN 'zobo-drink' ELSE slug END,
  summary = 'My favourite homemade zobo: hibiscus simmered with ginger and cinnamon, mixed with fresh pineapple and orange juice and sweetened with date paste. No additives, no refined sugar.',
  body_html = '<p>Zobo is one of my favourite homemade drinks, and this is how I make it. Dried hibiscus (zobo) leaves are simmered with ginger and cinnamon for warmth, then mixed with freshly squeezed pineapple and orange juice for natural sweetness.</p>
<p>Instead of sugar, I sweeten it with date paste, so there are no additives and no refined sugar, just fruit, spice and that deep ruby colour. Serve it chilled, over ice.</p>
<div data-type="video-chapters"></div>
<aside data-type="tip"><p>Add the date paste a little at a time and taste as you go. How much you need depends on how sweet your pineapples and oranges are.</p></aside>
<h2>Storing your zobo</h2>
<p>Keep it in clean, covered bottles in the fridge. Because there are no preservatives, it’s best enjoyed within a few days.</p>',
  collection_slug = (SELECT slug FROM collections WHERE slug = 'juices-smoothies'),
  tags = '["Zobo", "Hibiscus", "Drinks", "No refined sugar"]',
  recipe = '{"prepMinutes": null, "cookMinutes": null, "serves": null, "shoppingList": true, "ingredients": [{"amount": "500 g", "item": "dried hibiscus (zobo) leaves"}, {"amount": "3", "item": "cinnamon sticks"}, {"amount": "2 pieces", "item": "fresh ginger"}, {"amount": "2 medium", "item": "pineapples"}, {"amount": "3", "item": "oranges"}, {"amount": "", "item": "date paste, to sweeten (I used up to 2 litres)"}], "steps": [{"text": "Peel and chop the pineapples and oranges, and wash and slice the ginger.", "at": 22}, {"text": "Rinse the zobo leaves, then bring them to the boil in a large pot of water with the cinnamon sticks and ginger. Simmer to draw out the colour and flavour.", "at": 65}, {"text": "Juice the pineapples and oranges.", "at": 91}, {"text": "Strain the zobo through a fine sieve or cloth, pressing to get every drop out.", "at": 153}, {"text": "Mix the fruit juice into the zobo, then sweeten with date paste to taste. Chill well and serve.", "at": 196}]}',
  status = 'published',
  publish_at = COALESCE(publish_at, (SELECT published_at FROM videos WHERE youtube_id = '7seVxF746z0')),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = (SELECT post_id FROM videos WHERE youtube_id = '7seVxF746z0') AND updated_at = created_at;

-- Homemade samosa and spring roll wraps (a2KERkTrew0)
-- A video synced before drafts were made has no post yet: start one.
INSERT INTO posts (id, slug, title, cover_url, status, publish_at, created_at, updated_at)
  SELECT 'post_yt_a2KERkTrew0', CASE WHEN EXISTS (SELECT 1 FROM posts WHERE slug = 'samosa-spring-roll-wraps') THEN 'samosa-spring-roll-wraps-recipe' ELSE 'samosa-spring-roll-wraps' END, 'Homemade samosa and spring roll wraps', v.thumbnail_url, 'draft', v.published_at, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  FROM videos v WHERE v.youtube_id = 'a2KERkTrew0' AND v.post_id IS NULL;
UPDATE videos SET post_id = 'post_yt_a2KERkTrew0' WHERE youtube_id = 'a2KERkTrew0' AND post_id IS NULL AND EXISTS (SELECT 1 FROM posts WHERE id = 'post_yt_a2KERkTrew0');
UPDATE posts SET
  title = 'Homemade samosa and spring roll wraps',
  slug = CASE WHEN slug = 'samosa-spring-roll-wraps' OR NOT EXISTS (SELECT 1 FROM posts WHERE slug = 'samosa-spring-roll-wraps') THEN 'samosa-spring-roll-wraps' ELSE slug END,
  summary = 'Thin, flaky wraps for samosas and spring rolls, made from scratch with six simple ingredients. Make them for your favourite fillings or stock up for later.',
  body_html = '<p>Every great samosa or spring roll starts with a good wrap, and you don’t need to buy them. In this video I show you how to make the thin, delicate wraps from scratch, from mixing the batter to a stack of ready-to-fill sheets.</p>
<p>You only need flour, an egg, water and a few pantry staples. Use them straight away with your favourite fillings, or make a big batch and keep them for your next round of small chops.</p>
<h2>How to use them</h2>
<p>Fill, fold and seal the edges with a little flour-and-water paste, then fry until golden and crispy. They work for meat, chicken or vegetable fillings.</p>
<aside data-type="tip"><p>Keep the cooked wraps stacked under a clean, damp kitchen towel while you work, so they stay soft and easy to fold.</p></aside>',
  collection_slug = (SELECT slug FROM collections WHERE slug = 'baking-pastry'),
  tags = '["Samosa", "Spring rolls", "Small chops", "Snacks"]',
  recipe = '{"prepMinutes": null, "cookMinutes": null, "serves": null, "shoppingList": true, "ingredients": [{"amount": "250 g", "item": "plain (all-purpose) flour"}, {"amount": "1", "item": "egg"}, {"amount": "300 ml", "item": "water"}, {"amount": "1 tsp", "item": "baking powder"}, {"amount": "2 tsp", "item": "sugar"}, {"amount": "1/2 tsp", "item": "salt"}], "steps": [{"text": "Mix the flour, baking powder, sugar and salt in a bowl.", "at": null}, {"text": "Add the egg and water and whisk until you have a smooth, thin batter with no lumps.", "at": null}, {"text": "Heat a non-stick pan over a low heat. Spread a thin layer of batter over the pan.", "at": null}, {"text": "Cook until the wrap sets and the edges start to lift, then peel it off. Only one side needs cooking.", "at": null}, {"text": "Stack the wraps as you go and repeat with the rest of the batter.", "at": null}]}',
  status = 'published',
  publish_at = COALESCE(publish_at, (SELECT published_at FROM videos WHERE youtube_id = 'a2KERkTrew0')),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = (SELECT post_id FROM videos WHERE youtube_id = 'a2KERkTrew0') AND updated_at = created_at;

-- Healthy homemade oat tortilla wraps (kpExK797qD4)
-- A video synced before drafts were made has no post yet: start one.
INSERT INTO posts (id, slug, title, cover_url, status, publish_at, created_at, updated_at)
  SELECT 'post_yt_kpExK797qD4', CASE WHEN EXISTS (SELECT 1 FROM posts WHERE slug = 'oat-tortilla-wraps') THEN 'oat-tortilla-wraps-recipe' ELSE 'oat-tortilla-wraps' END, 'Healthy homemade oat tortilla wraps', v.thumbnail_url, 'draft', v.published_at, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  FROM videos v WHERE v.youtube_id = 'kpExK797qD4' AND v.post_id IS NULL;
UPDATE videos SET post_id = 'post_yt_kpExK797qD4' WHERE youtube_id = 'kpExK797qD4' AND post_id IS NULL AND EXISTS (SELECT 1 FROM posts WHERE id = 'post_yt_kpExK797qD4');
UPDATE posts SET
  title = 'Healthy homemade oat tortilla wraps',
  slug = CASE WHEN slug = 'oat-tortilla-wraps' OR NOT EXISTS (SELECT 1 FROM posts WHERE slug = 'oat-tortilla-wraps') THEN 'oat-tortilla-wraps' ELSE slug END,
  summary = 'Soft homemade tortilla wraps made with oats instead of flour. Just oats, olive oil, salt and water, and you get six wraps from one batch.',
  body_html = '<p>This is a fresh take on the classic Mexican tortilla, made with oats you probably already have in your cupboard. The oats are blended into a fine flour, mixed into a soft dough with a little olive oil and salt, then rolled out and cooked in a pan.</p>
<p>One batch gives you six wraps, perfect for tacos, wraps and quick lunches.</p>
<div data-type="video-chapters"></div>
<h2>Getting perfectly round wraps</h2>
<p>Once you’ve rolled the dough out, cut it into a circle. I use a pot cover, but a plate or anything round works. Keep the offcuts and roll them into another wrap.</p>
<aside data-type="tip"><p>Flour your board generously, and lift the dough every now and then as you roll. Add a little more flour wherever it looks like it might stick.</p></aside>',
  collection_slug = (SELECT slug FROM collections WHERE slug = 'healthy-swaps'),
  tags = '["Oats", "Tortilla", "Wraps"]',
  recipe = '{"prepMinutes": null, "cookMinutes": null, "serves": null, "shoppingList": true, "ingredients": [{"amount": "3 cups", "item": "old-fashioned rolled oats"}, {"amount": "1 tbsp", "item": "olive oil"}, {"amount": "1 tsp", "item": "salt"}, {"amount": "", "item": "warm water, as needed"}, {"amount": "", "item": "a little flour, for rolling"}, {"amount": "", "item": "a little oil, for the pan"}], "steps": [{"text": "Blend the oats into a fine flour.", "at": 62}, {"text": "Sieve the oat flour to remove any larger bits.", "at": 83}, {"text": "Mix in the salt and olive oil, then add water a little at a time until it comes together into a soft dough.", "at": 123}, {"text": "Knead the dough until smooth, then divide it into six equal portions.", "at": 178}, {"text": "Flour your board well and roll each portion out flat, lifting the dough as you go and adding flour wherever it sticks.", "at": 254}, {"text": "Cut each one into a neat circle using a pot cover, a plate or anything round.", "at": 254}, {"text": "Lightly grease a pan and cook each wrap until it is crisp in spots, then flip it and cook the other side.", "at": 315}]}',
  status = 'published',
  publish_at = COALESCE(publish_at, (SELECT published_at FROM videos WHERE youtube_id = 'kpExK797qD4')),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = (SELECT post_id FROM videos WHERE youtube_id = 'kpExK797qD4') AND updated_at = created_at;

-- Homemade date powder (date sugar) with an air fryer (fig5YQxVe1Q)
-- A video synced before drafts were made has no post yet: start one.
INSERT INTO posts (id, slug, title, cover_url, status, publish_at, created_at, updated_at)
  SELECT 'post_yt_fig5YQxVe1Q', CASE WHEN EXISTS (SELECT 1 FROM posts WHERE slug = 'date-powder') THEN 'date-powder-recipe' ELSE 'date-powder' END, 'Homemade date powder (date sugar) with an air fryer', v.thumbnail_url, 'draft', v.published_at, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  FROM videos v WHERE v.youtube_id = 'fig5YQxVe1Q' AND v.post_id IS NULL;
UPDATE videos SET post_id = 'post_yt_fig5YQxVe1Q' WHERE youtube_id = 'fig5YQxVe1Q' AND post_id IS NULL AND EXISTS (SELECT 1 FROM posts WHERE id = 'post_yt_fig5YQxVe1Q');
UPDATE posts SET
  title = 'Homemade date powder (date sugar) with an air fryer',
  slug = CASE WHEN slug = 'date-powder' OR NOT EXISTS (SELECT 1 FROM posts WHERE slug = 'date-powder') THEN 'date-powder' ELSE slug END,
  summary = 'A natural, dry alternative to refined sugar: dates dried in the air fryer and blended into a fine powder. It takes patience, but it’s worth it.',
  body_html = '<p>A while ago I shared how I make rich, healthy date paste, and the feedback was amazing. Lots of you are using it in your smoothies, your zobo and your overnight oats. And many of you asked: what if I want a dry sweetener? This is it.</p>
<p>Date powder is simply dates, dried until completely crisp and then blended into a fine powder. Fair warning: this is a test of patience. It took me a full week to get my dates perfectly dry. But you end up with a natural sweetener you can use in place of brown or white sugar.</p>
<div data-type="video-chapters"></div>
<h2>How to use date powder</h2>
<ul><li>Sprinkle it into your custard or pap</li><li>Use it in place of sugar in your baking</li><li>Stir it into oats, yoghurt or smoothies</li></ul>
<aside data-type="tip"><p>The dates must be completely dry and cool before you blend them. Any moisture left and the powder will clump.</p></aside>
<p>Spoon it into an airtight container; a funnel makes it easier.</p>',
  collection_slug = (SELECT slug FROM collections WHERE slug = 'healthy-swaps'),
  tags = '["Dates", "Natural sweetener", "Air fryer", "No refined sugar"]',
  recipe = '{"prepMinutes": null, "cookMinutes": null, "serves": null, "shoppingList": true, "ingredients": [{"amount": "400 g", "item": "dates"}], "steps": [{"text": "Cut the dates open and remove the seeds.", "at": 50}, {"text": "Spread the dates in your air fryer and dry them on a low dehydrate setting, in as many rounds as it takes, until they are completely dry and brittle. Mine took a full week.", "at": 148}, {"text": "Check them: they should snap rather than bend. If any are still soft, dry them for longer.", "at": 199}, {"text": "Let them cool, then blend into a fine powder.", "at": 265}, {"text": "Spoon the powder into a clean, airtight container.", "at": 316}]}',
  status = 'published',
  publish_at = COALESCE(publish_at, (SELECT published_at FROM videos WHERE youtube_id = 'fig5YQxVe1Q')),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = (SELECT post_id FROM videos WHERE youtube_id = 'fig5YQxVe1Q') AND updated_at = created_at;

-- Homemade coconut milk (Lkph8v_zAJg)
-- A video synced before drafts were made has no post yet: start one.
INSERT INTO posts (id, slug, title, cover_url, status, publish_at, created_at, updated_at)
  SELECT 'post_yt_Lkph8v_zAJg', CASE WHEN EXISTS (SELECT 1 FROM posts WHERE slug = 'homemade-coconut-milk') THEN 'homemade-coconut-milk-recipe' ELSE 'homemade-coconut-milk' END, 'Homemade coconut milk', v.thumbnail_url, 'draft', v.published_at, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  FROM videos v WHERE v.youtube_id = 'Lkph8v_zAJg' AND v.post_id IS NULL;
UPDATE videos SET post_id = 'post_yt_Lkph8v_zAJg' WHERE youtube_id = 'Lkph8v_zAJg' AND post_id IS NULL AND EXISTS (SELECT 1 FROM posts WHERE id = 'post_yt_Lkph8v_zAJg');
UPDATE posts SET
  title = 'Homemade coconut milk',
  slug = CASE WHEN slug = 'homemade-coconut-milk' OR NOT EXISTS (SELECT 1 FROM posts WHERE slug = 'homemade-coconut-milk') THEN 'homemade-coconut-milk' ELSE slug END,
  summary = 'Rich, creamy coconut milk made from fresh coconuts and water, with nothing else added. Perfect for coconut rice, creamy pasta and smoothies.',
  body_html = '<p>Homemade coconut milk is easier than you think, and you know exactly what’s in it: fresh coconut and water, with no additives or preservatives.</p>
<p>The first job is cracking the coconut. I use a hammer, but any tool works. I remember my go-to way as a child was to smash it against the floor when no one was looking, and my dad preferred a machete! All that matters is getting it into smaller pieces so you can take out the meat.</p>
<div data-type="video-chapters"></div>
<h2>The coconut to water ratio</h2>
<p>A one-to-one ratio, a cup of water for each cup of coconut, is the most common. I love mine thicker, so I use three cups of coconut to two cups of water. Experiment and find your favourite, but I’d advise against adding too much water.</p>
<aside data-type="tip"><p>Don’t peel off the thin brown skin on the coconut meat. It’s full of nutrients, so I blend it in.</p></aside>
<h2>How to use it</h2>
<p>I use mine in stir-fried rice, coconut rice and creamy pasta, and as a milk substitute in smoothies. It keeps for a few weeks in the freezer.</p>',
  collection_slug = (SELECT slug FROM collections WHERE slug = 'healthy-swaps'),
  tags = '["Coconut", "Dairy-free", "Blender"]',
  recipe = '{"prepMinutes": null, "cookMinutes": null, "serves": null, "shoppingList": true, "ingredients": [{"amount": "3 cups", "item": "fresh coconut meat (from about 3 coconuts)"}, {"amount": "2 cups", "item": "water"}], "steps": [{"text": "Crack the coconuts into smaller pieces with a hammer or any sturdy tool.", "at": 20}, {"text": "Carefully prise the coconut meat out of the shell with a paring knife. Take your time, as this can be dangerous.", "at": 52}, {"text": "Wash the coconut meat and dice it into small pieces, leaving the brown skin on.", "at": 70}, {"text": "Measure the coconut into your blender and add the water.", "at": 103}, {"text": "Blend until smooth.", "at": 147}, {"text": "Strain through a fine cloth or nut-milk bag, squeezing out every last drop.", "at": 167}, {"text": "Pour into a jug and use straight away, keep it in the fridge, or freeze it for a few weeks.", "at": 216}]}',
  status = 'published',
  publish_at = COALESCE(publish_at, (SELECT published_at FROM videos WHERE youtube_id = 'Lkph8v_zAJg')),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = (SELECT post_id FROM videos WHERE youtube_id = 'Lkph8v_zAJg') AND updated_at = created_at;

-- Publish the air fryer granola post (3M_4P4cOkmk) and file it under Healthy swaps.
UPDATE posts SET
  status = 'published',
  collection_slug = COALESCE(collection_slug, (SELECT slug FROM collections WHERE slug = 'healthy-swaps')),
  publish_at = COALESCE(publish_at, (SELECT published_at FROM videos WHERE youtube_id = '3M_4P4cOkmk')),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = (SELECT post_id FROM videos WHERE youtube_id = '3M_4P4cOkmk') AND status = 'draft';
