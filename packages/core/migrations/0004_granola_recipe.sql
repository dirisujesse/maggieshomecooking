-- Writes the recipe post for "Crunchy Air Fryer Granola in 25 Minutes (No Oven!)" (3M_4P4cOkmk).
-- It fills the draft the YouTube sync made for that video, and only while nobody has edited it.
-- The post stays a draft: review it in the dashboard, then publish it.
UPDATE posts SET
  title = 'Crunchy air fryer granola in 25 minutes (no oven)',
  slug = CASE WHEN EXISTS (SELECT 1 FROM posts WHERE slug = 'air-fryer-granola') THEN slug ELSE 'air-fryer-granola' END,
  summary = 'Big, crunchy granola clusters made in the air fryer in 25 minutes. Packed with oats, nuts, seeds and fresh coconut, it’s a healthy breakfast or snack for the whole family, and a favourite for breastfeeding mums.',
  body_html = '<p>If you’re a new mum, a breastfeeding mum, or just someone looking for a snack that’s deeply nourishing and actually tasty, this one is for you. It’s my go-to granola: crunchy, golden, full of big clusters, and made in the air fryer in 25 minutes, so there’s no need to heat up the oven.</p>
<p>It’s packed with oats, almonds, cashews, fresh coconut and a handful of seeds. That means healthy fats and slow-release energy to carry you through the long nights and busy days, and lots of ingredients traditionally used to support breastfeeding. Make a batch at the weekend and you’ll have breakfast and snacks sorted for the week.</p>
<div data-type="video-chapters"></div>
<h2>Why this granola works for breastfeeding mums</h2>
<p>Oats, flaxseed and sesame seeds are all traditionally eaten by nursing mums, and the nuts, seeds and coconut bring healthy fats. The maple syrup and raisins add just enough sweetness, and because it keeps well, it’s an easy one-handed snack to reach for during feeds.</p>
<h2>How to get big granola clusters</h2>
<p>Two things make all the difference. First, press the mixture down firmly in the basket before it goes in, so it bakes as one sheet. Second, be patient: let it cool for 30 minutes to an hour before you break it up. Granola is still soft when it comes out of the air fryer and crisps up as it cools.</p>
<aside data-type="tip"><p>Stir the raisins in after baking, once the granola has cooled and you’ve broken it into clusters.</p></aside>
<h2>No air fryer?</h2>
<p>Bake it in the oven at the same temperature, 150°C (300°F), for about 25 minutes on a lined tray. Spread it out and press it down the same way, and keep an eye on it towards the end.</p>
<h2>How to enjoy it</h2>
<ul><li>Over a bowl of Greek yoghurt with some fresh fruit</li><li>Sprinkled on your morning oats</li><li>Straight from the jar as a snack between meals</li></ul>
<p>Keep it in an airtight container so it stays crunchy.</p>
<p><em>This recipe is for general information only and isn’t medical advice. Talk to your doctor or a lactation consultant about your milk supply.</em></p>',
  collection_slug = (SELECT slug FROM collections WHERE slug = 'healthy-swaps'),
  tags = '["Air fryer", "Granola", "Breastfeeding", "Snacks"]',
  recipe = '{"prepMinutes": 15, "cookMinutes": 25, "serves": null, "shoppingList": true, "ingredients": [{"amount": "3 cups", "item": "rolled oats"}, {"amount": "1 cup", "item": "almonds, chopped"}, {"amount": "1 cup", "item": "cashew nuts, chopped"}, {"amount": "1/2 cup", "item": "fresh coconut, shredded"}, {"amount": "1/2 cup", "item": "pumpkin seeds"}, {"amount": "1/2 cup", "item": "sunflower seeds"}, {"amount": "2 tsp", "item": "sesame seeds"}, {"amount": "4 tsp", "item": "flaxseed"}, {"amount": "1 tsp", "item": "salt"}, {"amount": "1/2 tsp", "item": "ground cinnamon"}, {"amount": "1/2 cup", "item": "cooking butter"}, {"amount": "1/2 cup", "item": "coconut oil"}, {"amount": "1/2 cup", "item": "maple syrup (or honey, or any sweetener)"}, {"amount": "1 1/2 tsp", "item": "vanilla extract"}, {"amount": "1 cup", "item": "raisins, added after baking"}], "steps": [{"text": "Roughly chop the almonds and cashews. A few pulses in a food processor is quickest. Tip them into a large bowl.", "at": 86}, {"text": "Shred the fresh coconut in the food processor using the shredding blade, then add it to the bowl.", "at": 118}, {"text": "Add the oats, pumpkin seeds, sunflower seeds, sesame seeds, flaxseed, salt and cinnamon. Stir until everything is well combined.", "at": 146}, {"text": "For the binder, put the coconut oil, butter and maple syrup in a small pan over a low heat. Stir until everything has melted together, then take it off the heat and stir in the vanilla.", "at": 204}, {"text": "Pour the warm binder over the dry ingredients and mix thoroughly, until every oat is coated.", "at": 239}, {"text": "Line the air fryer basket with baking paper. Spoon in the mixture and press it down firmly with a spatula. Work in two batches if your basket is small.", "at": 271}, {"text": "Bake at 150°C (300°F) for 25 minutes, until golden. No air fryer? Bake in the oven at the same temperature.", "at": 303}, {"text": "Leave the granola to cool for 30 minutes to an hour. This is what gives you big, crunchy clusters.", "at": 352}, {"text": "Break it into clusters, stir in the raisins and store in an airtight container.", "at": 365}]}',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = (SELECT post_id FROM videos WHERE youtube_id = '3M_4P4cOkmk') AND status = 'draft' AND updated_at = created_at;

-- The granola Shorts belong with the recipe.
UPDATE videos SET post_id = (SELECT post_id FROM videos WHERE youtube_id = '3M_4P4cOkmk')
WHERE youtube_id IN ('fkmgxyiJCq0', '0iFCvFWQpUw', 'GP4GmdypLlI', 'JQYUMwqM198', 'Lb_skv1dmI4') AND post_id IS NULL AND (SELECT post_id FROM videos WHERE youtube_id = '3M_4P4cOkmk') IS NOT NULL;
