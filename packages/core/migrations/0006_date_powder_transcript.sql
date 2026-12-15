-- Rewrites posts from their full transcripts. A post someone has edited since is left as it is.

-- Homemade date powder (date sugar) with an air fryer (fig5YQxVe1Q), rewritten from the full transcript.
UPDATE posts SET
  summary = 'A natural, dry alternative to white and brown sugar: dates dried in the air fryer and blended into a fine powder. It takes patience, but it’s so worth it.',
  body_html = '<p>A while ago I shared how I make rich, healthy date paste, and the feedback was amazing. Lots of you are using it in your smoothies, your zobo and your overnight oats. And many of you asked: what if I want a dry sweetener, something I can sprinkle on my granola, my pap or my juice?</p>
<p>This is it. Today we’re turning date fruits into date powder, a perfect replacement for white and brown sugar. It’s simple, but I won’t lie to you: it takes a lot of patience. The drying took so long that at one point I almost gave up. I’m glad I didn’t, because the flavour is just lovely.</p>
<div data-type="video-chapters"></div>
<h2>Choosing your dates</h2>
<p>You can get dates at the supermarket or your local market. I usually buy mine at the market because it’s cheaper. The ones in this video were a gift from my brother-in-law. They weren’t Nigerian dates, and they were so clean inside that I didn’t need to wash them. The dates I used for my date paste needed rinsing twice, so if yours look dusty, rinse them and let them dry well before you start.</p>
<h2>Ways to dry your dates</h2>
<p>You can sun-dry them, use your oven, or do what I did and use the dehydrate setting on your air fryer. It was my first time dehydrating in my air fryer, and it worked, but it took about a week of drying to get there.</p>
<aside data-type="tip"><p>How do you know your dates are dry? The skin turns wrinkled, and they break into pieces easily in your hands. If they still bend, keep drying.</p></aside>
<h2>How to use date powder</h2>
<ul><li>Sprinkle it on your granola, pap or custard</li><li>Stir it into juices and smoothies</li><li>Use it in place of white or brown sugar</li></ul>
<p>Spoon it into a clean, airtight container. A funnel makes it easier.</p>',
  tags = '["Dates", "Natural sweetener", "Air fryer", "No refined sugar"]',
  recipe = '{"prepMinutes": null, "cookMinutes": null, "serves": null, "shoppingList": true, "ingredients": [{"amount": "400 g", "item": "dates"}], "steps": [{"text": "Cut through each date with a knife and take out the seed. Rinse the dates only if they need it, and dry them well.", "at": 50}, {"text": "Spread the dates out in your air fryer basket, cutting open any that are still closed so they dry faster.", "at": 148}, {"text": "Dry them on the air fryer’s dehydrate setting until they are completely dry. Be patient: it took me about a week. You can also sun-dry them or use your oven.", "at": 148}, {"text": "Check them: they’re ready when the skin is wrinkled and they break into pieces easily in your hands.", "at": 199}, {"text": "Put the dried dates in your blender, cover and blend into a fine powder.", "at": 265}, {"text": "Spoon the powder into a clean, airtight container.", "at": 316}]}',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = (SELECT post_id FROM videos WHERE youtube_id = 'fig5YQxVe1Q') AND body_html = '<p>A while ago I shared how I make rich, healthy date paste, and the feedback was amazing. Lots of you are using it in your smoothies, your zobo and your overnight oats. And many of you asked: what if I want a dry sweetener? This is it.</p>
<p>Date powder is simply dates, dried until completely crisp and then blended into a fine powder. Fair warning: this is a test of patience. It took me a full week to get my dates perfectly dry. But you end up with a natural sweetener you can use in place of brown or white sugar.</p>
<div data-type="video-chapters"></div>
<h2>How to use date powder</h2>
<ul><li>Sprinkle it into your custard or pap</li><li>Use it in place of sugar in your baking</li><li>Stir it into oats, yoghurt or smoothies</li></ul>
<aside data-type="tip"><p>The dates must be completely dry and cool before you blend them. Any moisture left and the powder will clump.</p></aside>
<p>Spoon it into an airtight container; a funnel makes it easier.</p>';
