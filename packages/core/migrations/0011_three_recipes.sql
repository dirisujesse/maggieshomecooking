-- Recipe posts for three videos, written from their descriptions and chapters, published
-- straight away, with their Shorts attached. A post someone has already edited is left as it is.

-- Catfish and yam pepper soup (lGuts0idxiQ)
-- A video synced before drafts were made has no post yet: start one.
INSERT INTO posts (id, slug, title, cover_url, status, publish_at, created_at, updated_at)
  SELECT 'post_yt_lGuts0idxiQ', CASE WHEN EXISTS (SELECT 1 FROM posts WHERE slug = 'catfish-yam-pepper-soup') THEN 'catfish-yam-pepper-soup-recipe' ELSE 'catfish-yam-pepper-soup' END, 'Catfish and yam pepper soup', v.thumbnail_url, 'draft', v.published_at, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  FROM videos v WHERE v.youtube_id = 'lGuts0idxiQ' AND v.post_id IS NULL;
UPDATE videos SET post_id = 'post_yt_lGuts0idxiQ' WHERE youtube_id = 'lGuts0idxiQ' AND post_id IS NULL AND EXISTS (SELECT 1 FROM posts WHERE id = 'post_yt_lGuts0idxiQ');
UPDATE posts SET
  title = 'Catfish and yam pepper soup',
  slug = CASE WHEN slug = 'catfish-yam-pepper-soup' OR NOT EXISTS (SELECT 1 FROM posts WHERE slug = 'catfish-yam-pepper-soup') THEN 'catfish-yam-pepper-soup' ELSE slug END,
  summary = 'My healing pepper soup: fresh and smoked catfish simmered with yam, ginger, garlic, crayfish and homemade pepper soup spice, finished with scent leaves.',
  body_html = '<p>We’re back, and this time as a family of four! After stepping away from the kitchen for a little while, I’m so happy to share that we welcomed our precious baby into the world.</p>
<p>Through those tender first weeks after birth, one dish grounded and nourished me more than any other: catfish and yam pepper soup. In West African tradition, pepper soup is more than comfort food. It’s what we cook for a new mother.</p>
<p>My version uses two kinds of catfish: smoky dried catfish for depth and tender fresh catfish steaks. They simmer with sweet yam, warming ginger and garlic, and aromatic pepper soup spice.</p>
<div data-type="video-chapters"></div>
<h2>Two kinds of catfish</h2>
<p>The smoked catfish goes in first and gives the broth its deep, smoky flavour. The fresh catfish goes in later, so the steaks stay whole and tender.</p>
<h2>Make your own spice blend</h2>
<p>I use my homemade pepper soup spice. Here’s <a href="/blog/pepper-soup-spice">how I make my pepper soup spice from scratch</a>. A good shop-bought blend works too.</p>
<aside data-type="tip"><p>Scent leaves (efirin or nchanwu) go in right at the end, so they keep their fresh, peppery aroma.</p></aside>
<p><em>This recipe is for general information only and isn’t medical advice.</em></p>',
  collection_slug = (SELECT slug FROM collections WHERE slug = 'nigerian-classics'),
  tags = '["Pepper soup", "Catfish", "Yam", "Postpartum"]',
  recipe = '{"prepMinutes": null, "cookMinutes": null, "serves": null, "shoppingList": true, "ingredients": [{"amount": "1 medium", "item": "fresh catfish, cleaned and cut into steaks"}, {"amount": "1", "item": "smoked or dried catfish, deboned, cleaned and broken into chunks"}, {"amount": "1 small", "item": "yam, peeled and cubed"}, {"amount": "1 tbsp", "item": "fresh ginger, minced"}, {"amount": "3 cloves", "item": "garlic, minced"}, {"amount": "", "item": "scotch bonnet, chilli pepper and onion, roughly chopped and blended"}, {"amount": "1½ tsp", "item": "smoked paprika"}, {"amount": "3 tbsp", "item": "ground crayfish"}, {"amount": "2 tbsp", "item": "pepper soup spice mix"}, {"amount": "½ tsp", "item": "Italian herbs"}, {"amount": "½ tsp", "item": "basil"}, {"amount": "", "item": "seasoning cubes"}, {"amount": "", "item": "salt, to taste"}, {"amount": "", "item": "freshly chopped onion, to finish"}, {"amount": "", "item": "fresh scent leaves (efirin or nchanwu)"}, {"amount": "", "item": "clean water"}], "steps": [{"text": "Peel and cube the yam, and get the rest of your ingredients ready.", "at": 34}, {"text": "Put the yam in a pot with clean water and start cooking it.", "at": 101}, {"text": "Build the broth with the ginger, garlic, the blended scotch bonnet, chilli and onion, smoked paprika, ground crayfish and seasoning cubes.", "at": 128}, {"text": "Add the smoked catfish for a deep, smoky flavour.", "at": 158}, {"text": "Gently slide in the fresh catfish steaks and stir in the pepper soup spice.", "at": 180}, {"text": "Finish with the Italian herbs, basil, freshly chopped onion and scent leaves. Taste, add salt if it needs it, and serve hot.", "at": 232}]}',
  status = 'published',
  publish_at = COALESCE(publish_at, (SELECT published_at FROM videos WHERE youtube_id = 'lGuts0idxiQ')),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = (SELECT post_id FROM videos WHERE youtube_id = 'lGuts0idxiQ') AND updated_at = created_at;
UPDATE videos SET post_id = (SELECT post_id FROM videos WHERE youtube_id = 'lGuts0idxiQ') WHERE youtube_id = 'wZvpvjE4yz8' AND kind = 'short' AND post_id IS NULL;

-- Homemade pepper soup spice blend (8VS2XkN82Wo)
-- A video synced before drafts were made has no post yet: start one.
INSERT INTO posts (id, slug, title, cover_url, status, publish_at, created_at, updated_at)
  SELECT 'post_yt_8VS2XkN82Wo', CASE WHEN EXISTS (SELECT 1 FROM posts WHERE slug = 'pepper-soup-spice') THEN 'pepper-soup-spice-recipe' ELSE 'pepper-soup-spice' END, 'Homemade pepper soup spice blend', v.thumbnail_url, 'draft', v.published_at, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  FROM videos v WHERE v.youtube_id = '8VS2XkN82Wo' AND v.post_id IS NULL;
UPDATE videos SET post_id = 'post_yt_8VS2XkN82Wo' WHERE youtube_id = '8VS2XkN82Wo' AND post_id IS NULL AND EXISTS (SELECT 1 FROM posts WHERE id = 'post_yt_8VS2XkN82Wo');
UPDATE posts SET
  title = 'Homemade pepper soup spice blend',
  slug = CASE WHEN slug = 'pepper-soup-spice' OR NOT EXISTS (SELECT 1 FROM posts WHERE slug = 'pepper-soup-spice') THEN 'pepper-soup-spice' ELSE slug END,
  summary = 'My traditional pepper soup spice, made from scratch: uda, ehuru, uziza, omilo and more, gently toasted and ground. It keeps for up to six months.',
  body_html = '<p>This is episode 2 of my postpartum healing and recovery series. In my last video I made <a href="/blog/catfish-yam-pepper-soup">catfish and yam pepper soup</a> and promised to share the spice blend I use in it. Here it is: my exact traditional blend, made from scratch.</p>
<p>Whether you’re a new mum in early recovery, getting ready to care for a loved one during omugwo, or just want the richest pepper soup on your table, a homemade blend is worth it. Shop-bought packets can’t compete.</p>
<div data-type="video-chapters"></div>
<h2>What goes in</h2>
<p>Uda (negro pepper), ehuru (African nutmeg), omilo seeds, uziza seeds, dried ginger, dried garlic, cloves, fennel, fenugreek and coriander. In our tradition, food for a new mother is chosen with care, and spices like fennel and fenugreek have long been used by breastfeeding mums.</p>
<aside data-type="tip"><p>Take the seeds out of the uda pods before you toast them. They’re bitter.</p></aside>
<h2>Let it cool before you grind</h2>
<p>Don’t skip this. Let the toasted spices cool completely before they go into the grinder. A dry spice mill or a powerful blender with a stainless steel jar works best, and a fine sieve gives you a smoother powder if you want one.</p>
<h2>Storing it</h2>
<p>Keep the blend in an airtight container. It stays fresh for up to six months.</p>
<p><em>This recipe is for general information only and isn’t medical advice.</em></p>',
  collection_slug = (SELECT slug FROM collections WHERE slug = 'nigerian-classics'),
  tags = '["Pepper soup", "Spice blend", "From scratch", "Postpartum"]',
  recipe = '{"prepMinutes": null, "cookMinutes": null, "serves": null, "shoppingList": true, "ingredients": [{"amount": "½ cup", "item": "uda pods (negro pepper), bitter seeds removed"}, {"amount": "6–8", "item": "ehuru (calabash or African nutmeg), lightly toasted and shelled"}, {"amount": "½ cup", "item": "omilo seeds"}, {"amount": "½ cup", "item": "uziza seeds (West African black pepper)"}, {"amount": "1 cup", "item": "dried ginger flakes or pieces"}, {"amount": "1 cup", "item": "dried garlic flakes"}, {"amount": "½ cup", "item": "dried cloves (kanafuru)"}, {"amount": "1 cup", "item": "fennel seeds"}, {"amount": "1 cup", "item": "fenugreek seeds"}, {"amount": "1 cup", "item": "coriander seeds"}, {"amount": "2 medium pods", "item": "uyayak (aidan fruit or prekese), optional, added whole when cooking"}], "steps": [{"text": "Get your spices ready. Break open the uda pods and take out the bitter seeds.", "at": 17}, {"text": "Toast the spices gently in a dry pan on low heat. Toast the ehuru lightly, then shell it, and toast the fenugreek lightly too.", "at": 108}, {"text": "Let everything cool completely before grinding.", "at": 432}, {"text": "Grind the spices in a dry spice mill or a high-powered blender with a stainless steel jar. Sieve it if you want a finer powder.", "at": 443}, {"text": "Store the blend in an airtight container. It keeps for up to six months. Uyayak isn’t ground: add a whole pod to the pot when you cook.", "at": 600}]}',
  status = 'published',
  publish_at = COALESCE(publish_at, (SELECT published_at FROM videos WHERE youtube_id = '8VS2XkN82Wo')),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = (SELECT post_id FROM videos WHERE youtube_id = '8VS2XkN82Wo') AND updated_at = created_at;
UPDATE videos SET post_id = (SELECT post_id FROM videos WHERE youtube_id = '8VS2XkN82Wo') WHERE youtube_id = 'fMqzw2t5kqI' AND kind = 'short' AND post_id IS NULL;

-- Crispy smashed potatoes with Greek yogurt garlic aioli (W8TbSAlsfmg)
-- A video synced before drafts were made has no post yet: start one.
INSERT INTO posts (id, slug, title, cover_url, status, publish_at, created_at, updated_at)
  SELECT 'post_yt_W8TbSAlsfmg', CASE WHEN EXISTS (SELECT 1 FROM posts WHERE slug = 'crispy-smashed-potatoes-yogurt-aioli') THEN 'crispy-smashed-potatoes-yogurt-aioli-recipe' ELSE 'crispy-smashed-potatoes-yogurt-aioli' END, 'Crispy smashed potatoes with Greek yogurt garlic aioli', v.thumbnail_url, 'draft', v.published_at, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  FROM videos v WHERE v.youtube_id = 'W8TbSAlsfmg' AND v.post_id IS NULL;
UPDATE videos SET post_id = 'post_yt_W8TbSAlsfmg' WHERE youtube_id = 'W8TbSAlsfmg' AND post_id IS NULL AND EXISTS (SELECT 1 FROM posts WHERE id = 'post_yt_W8TbSAlsfmg');
UPDATE posts SET
  title = 'Crispy smashed potatoes with Greek yogurt garlic aioli',
  slug = CASE WHEN slug = 'crispy-smashed-potatoes-yogurt-aioli' OR NOT EXISTS (SELECT 1 FROM posts WHERE slug = 'crispy-smashed-potatoes-yogurt-aioli') THEN 'crispy-smashed-potatoes-yogurt-aioli' ELSE slug END,
  summary = 'Baby potatoes boiled, smashed and baked until crispy outside and fluffy inside, with a light garlic herb aioli made with Greek yogurt instead of mayonnaise.',
  body_html = '<p>These crispy smashed potatoes have the best of both worlds: a crunchy, golden skin and a soft, fluffy inside. I use baby Irish potatoes and a simple blend of herbs and spices.</p>
<p>To go with them, I make a creamy garlic herb aioli with Greek yogurt instead of mayonnaise. It’s lighter, fresh with lemon and parsley, and just as good for dipping.</p>
<div data-type="video-chapters"></div>
<h2>The no-mayo aioli</h2>
<p>Greek yogurt gives the aioli its creaminess, while garlic, parsley and lemon juice give it its flavour. I add the salt at the very end, so I can taste as I go.</p>
<h2>Make it your own</h2>
<p>Add more chilli to the potatoes or the aioli if you like a kick, or leave it out for little ones. Butter gives a richer flavour; olive oil works just as well.</p>
<aside data-type="tip"><p>Flip the potatoes partway through baking and add a little extra seasoning, so both sides crisp up.</p></aside>
<p>The oven setting and baking times are in the video.</p>',
  collection_slug = (SELECT slug FROM collections WHERE slug = 'healthy-swaps'),
  tags = '["Potatoes", "Greek yogurt", "Side dish", "Oven baked"]',
  recipe = '{"prepMinutes": null, "cookMinutes": null, "serves": null, "shoppingList": true, "ingredients": [{"amount": "", "item": "baby Irish potatoes"}, {"amount": "", "item": "butter or olive oil"}, {"amount": "", "item": "Italian herbs"}, {"amount": "", "item": "garlic powder"}, {"amount": "", "item": "black pepper"}, {"amount": "", "item": "ground chilli pepper, to taste"}, {"amount": "", "item": "fresh rosemary"}, {"amount": "", "item": "salt"}, {"amount": "", "item": "Greek yogurt, for the aioli"}, {"amount": "2 cloves", "item": "garlic, for the aioli"}, {"amount": "", "item": "fresh parsley, for the aioli"}, {"amount": "1 tsp", "item": "lemon juice, for the aioli"}, {"amount": "", "item": "chilli and black pepper, for the aioli"}], "steps": [{"text": "Wash the baby potatoes and boil them until tender.", "at": 35}, {"text": "While they cook, make the aioli: mix the Greek yogurt with the garlic, parsley, lemon juice, chilli and black pepper. Add salt at the end, to taste.", "at": 116}, {"text": "Check the potatoes are done, drain them and preheat the oven.", "at": 212}, {"text": "Prepare a baking tray with butter or olive oil and spread out the potatoes.", "at": 251}, {"text": "Smash each potato flat.", "at": 277}, {"text": "Season with butter or olive oil, Italian herbs, garlic powder, black pepper, chilli, rosemary and salt.", "at": 306}, {"text": "Bake until golden.", "at": 392}, {"text": "Flip the potatoes, add a little extra seasoning and bake until crispy on both sides.", "at": 424}, {"text": "Serve hot with the aioli for dipping.", "at": 508}]}',
  status = 'published',
  publish_at = COALESCE(publish_at, (SELECT published_at FROM videos WHERE youtube_id = 'W8TbSAlsfmg')),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = (SELECT post_id FROM videos WHERE youtube_id = 'W8TbSAlsfmg') AND updated_at = created_at;
UPDATE videos SET post_id = (SELECT post_id FROM videos WHERE youtube_id = 'W8TbSAlsfmg') WHERE youtube_id = '2NEpdiNdm-U' AND kind = 'short' AND post_id IS NULL;
UPDATE videos SET post_id = (SELECT post_id FROM videos WHERE youtube_id = 'W8TbSAlsfmg') WHERE youtube_id = '8ur6bczBZtc' AND kind = 'short' AND post_id IS NULL;
