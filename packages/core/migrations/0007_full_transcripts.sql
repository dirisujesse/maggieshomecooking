-- Rewrites posts from their full transcripts. A post someone has edited since is left as it is.

-- Homemade zobo drink with pineapple, orange and ginger (7seVxF746z0), rewritten from the full transcript.
UPDATE posts SET
  summary = 'My zobo recipe: hibiscus leaves boiled with pineapple peel, cinnamon and ginger, mixed with fresh pineapple and orange juice and sweetened with date paste. No additives, no refined sugar.',
  body_html = '<p>This is my zobo juice recipe, and I hope you love it as much as we do. Zobo is made from the roselle species of hibiscus, and it’s one of Nigeria’s favourite drinks. Mine is boiled with pineapple peel, cinnamon and ginger, then mixed with freshly squeezed pineapple and orange juice.</p>
<p>Instead of sugar, I sweeten it with my homemade date paste, so it’s fruity, warming and naturally sweet, with no additives.</p>
<div data-type="video-chapters"></div>
<h2>Don’t throw away the pineapple peel</h2>
<p>The pineapple skin goes into the pot with the zobo leaves. It adds flavour, vitamin C and fibre, so wash your pineapple thoroughly before you peel it. The orange peel is different: I don’t use it because it’s quite acidic.</p>
<aside data-type="tip"><p>Peeling oranges is much easier if you cut them into four equal pieces first.</p></aside>
<h2>No juicer? No problem</h2>
<p>I use a slow juicer, but any juicer works. If you don’t have one, chop the fruit into small pieces, blend with a little water until smooth, then sieve and use the juice.</p>
<h2>Sweetening your zobo</h2>
<p>Stir the date paste into the warm zobo first and press it with a spatula until it dissolves, then add your fruit juice. Taste and add more if you need to. How much you need depends on how sweet your fruit is.</p>
<p><em>This recipe is for general information only and isn’t medical advice.</em></p>',
  tags = '["Zobo", "Hibiscus", "Drinks", "No refined sugar"]',
  recipe = '{"prepMinutes": null, "cookMinutes": null, "serves": null, "shoppingList": true, "ingredients": [{"amount": "500 g", "item": "dried hibiscus (zobo) leaves"}, {"amount": "2 medium", "item": "pineapples, washed thoroughly"}, {"amount": "3", "item": "oranges"}, {"amount": "3", "item": "cinnamon sticks"}, {"amount": "2 pieces", "item": "ginger (or ginger paste)"}, {"amount": "", "item": "date paste, to sweeten"}, {"amount": "", "item": "water"}], "steps": [{"text": "Peel the pineapples and keep the peel in a bowl. Cut the pineapple into pieces that fit your juicer or blender.", "at": 22}, {"text": "Cut the oranges into four and peel them. Don’t use the orange peel.", "at": 22}, {"text": "Put the pineapple peel, zobo leaves, cinnamon sticks and ginger in a clean pot. Add enough water to cover everything, cover the pot and cook for about 30 minutes, until it comes to a proper boil.", "at": 65}, {"text": "While the zobo cooks, juice the pineapple and oranges. No juicer? Blend the fruit with a little water and sieve it.", "at": 91}, {"text": "Take the pot off the heat. Scoop the pulp into a strainer and press it with a spoon to get all the juice out, then pour the rest of the pot through the strainer.", "at": 153}, {"text": "Stir in date paste, pressing it with a spatula until it dissolves. Add the pineapple and orange juice, stir well and taste. Chill and serve.", "at": 196}]}',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = (SELECT post_id FROM videos WHERE youtube_id = '7seVxF746z0') AND body_html = '<p>Zobo is one of my favourite homemade drinks, and this is how I make it. Dried hibiscus (zobo) leaves are simmered with ginger and cinnamon for warmth, then mixed with freshly squeezed pineapple and orange juice for natural sweetness.</p>
<p>Instead of sugar, I sweeten it with date paste, so there are no additives and no refined sugar, just fruit, spice and that deep ruby colour. Serve it chilled, over ice.</p>
<div data-type="video-chapters"></div>
<aside data-type="tip"><p>Add the date paste a little at a time and taste as you go. How much you need depends on how sweet your pineapples and oranges are.</p></aside>
<h2>Storing your zobo</h2>
<p>Keep it in clean, covered bottles in the fridge. Because there are no preservatives, it’s best enjoyed within a few days.</p>';

-- Easy air fryer muffins (dPjdBJnpwY0), rewritten from the full transcript.
UPDATE posts SET
  summary = 'Soft, fluffy muffins baked in the air fryer at 160°C, made with everyday ingredients. A quick, lightly sweet bake, no oven needed.',
  body_html = '<p>This was the second episode of my air fryer review series, where I put the bake setting of my Instant Vortex Plus to the test. Muffins felt like the perfect challenge, and I was so pleased with the result: soft, fluffy and well cooked inside, with a lovely texture.</p>
<p>You only need everyday ingredients, one bowl for the dry and one for the wet. They’re lightly sweet, so they’re just as good for breakfast as for a snack.</p>
<div data-type="video-chapters"></div>
<h2>12 or 15 minutes?</h2>
<p>I baked mine at 160°C for 15 minutes. They were perfect inside, but a little crunchy on the outside, so next time I’ll bake them for 12 minutes. Every air fryer is different, so check your first batch a few minutes early.</p>
<aside data-type="tip"><p>Don’t over-mix. Whisk the wet ingredients into the dry ones just until they combine. A few lumps in the batter are fine.</p></aside>
<h2>Make it your own</h2>
<p>The vanilla is optional, but I love it. You can also fold in raisins, chocolate chips or chopped nuts just before you fill the moulds.</p>',
  tags = '["Air fryer", "Baking", "Muffins"]',
  recipe = '{"prepMinutes": null, "cookMinutes": 12, "serves": null, "shoppingList": true, "ingredients": [{"amount": "2 cups", "item": "plain (all-purpose) flour"}, {"amount": "3 tsp", "item": "baking powder"}, {"amount": "1/2 tsp", "item": "salt"}, {"amount": "1/4 cup", "item": "sugar"}, {"amount": "1 large", "item": "egg"}, {"amount": "1/2 cup", "item": "vegetable oil"}, {"amount": "1 cup", "item": "UHT milk"}, {"amount": "1 tsp", "item": "vanilla extract (optional)"}], "steps": [{"text": "Sieve the flour into a bowl, a little at a time, then sieve in the baking powder. Add the salt and sugar and mix well.", "at": 14}, {"text": "Make a well in the centre of the dry ingredients.", "at": 14}, {"text": "In another bowl, whisk the egg, vegetable oil, milk and vanilla until just combined.", "at": 74}, {"text": "Pour half of the wet ingredients into the well and whisk, then add the rest. Mix only until combined. A few lumps are fine.", "at": 119}, {"text": "Preheat your air fryer on the bake setting at 160°C, set for 15 minutes.", "at": 138}, {"text": "Pour the batter into non-stick muffin moulds.", "at": 161}, {"text": "When the air fryer says to add food, put the moulds in gently and bake for 12–15 minutes, until risen and cooked through.", "at": 188}, {"text": "Leave them to cool for about 5 minutes before you dig in.", "at": 220}]}',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = (SELECT post_id FROM videos WHERE youtube_id = 'dPjdBJnpwY0') AND body_html = '<p>This was the second episode of my air fryer review series, where I put the bake setting of my Instant Vortex Plus to the test. Muffins felt like the perfect challenge, and the results were lovely: risen, fluffy and golden, with no oven in sight.</p>
<p>You only need seven everyday ingredients and one bowl for the dry and one for the wet. They’re lightly sweet, so they’re just as good for breakfast as for a snack, and they make a great base for whatever you like to add.</p>
<div data-type="video-chapters"></div>
<aside data-type="tip"><p>Mix the wet and dry ingredients only until you can’t see any more flour. Over-mixing makes muffins tough.</p></aside>
<h2>Make it your own</h2>
<p>Fold in a handful of raisins, chocolate chips or chopped nuts just before you fill the moulds. Every air fryer bakes a little differently, so check your first batch towards the end and test with a skewer.</p>';

-- Nigerian yam porridge (asaro) with sweet potato and ugu (WU5XuLlh8EE), rewritten from the full transcript.
UPDATE posts SET
  summary = 'My asaro: yam and sweet potato cooked in a rich palm oil pepper sauce with dry mackerel, crayfish, curry and thyme, finished with fresh ugu. A few tricks to up your porridge game.',
  body_html = '<p>If you’ve been looking to up your porridge game, this one is for you. Yam porridge, or asaro, is one of the most comforting meals in a Nigerian kitchen, and in this recipe I share a few tricks that make all the difference.</p>
<p>Yam is the star, and I add sweet potato to bring a little sweetness. The sauce is fresh peppers, tomatoes and onion, fried in palm oil with curry powder, then layered with crayfish, dry mackerel (panla), thyme and a little chilli. A handful of fresh pumpkin leaves (ugu) goes in at the end.</p>
<div data-type="video-chapters"></div>
<h2>My tricks for a great porridge</h2>
<ul>
<li><strong>Keep your yam in water.</strong> Drop each piece into a bowl of water as you peel it. If your yam has ever turned dark before you finished peeling, that’s why.</li>
<li><strong>Take the seeds out of the peppers.</strong> It reduces the heat, so the porridge is flavourful without being too spicy. Wear gloves if the seeds irritate your hands.</li>
<li><strong>Fry the pepper mix until it’s dry.</strong> It’s ready when there’s no water left and the oil floats on top.</li>
<li><strong>Coat the yam in the sauce first.</strong> Stir the yam and potato into the sauce and let them simmer for 5 minutes before adding water.</li>
<li><strong>Cook it low and slow.</strong> Once it’s boiling, turn the heat down so the water doesn’t dry up before the yam is soft.</li>
</ul>
<aside data-type="tip"><p>When the yam is soft, mash a little of it with your spoon. It thickens the porridge and makes it creamy.</p></aside>',
  tags = '["Yam", "Porridge", "Palm oil", "One pot"]',
  recipe = '{"prepMinutes": null, "cookMinutes": null, "serves": null, "shoppingList": true, "ingredients": [{"amount": "1 medium", "item": "yam"}, {"amount": "2", "item": "sweet potatoes"}, {"amount": "1 cup", "item": "palm oil"}, {"amount": "1 tsp", "item": "vegetable oil"}, {"amount": "5 medium", "item": "fresh tomatoes"}, {"amount": "100 g", "item": "fresh paprika (red bell pepper)"}, {"amount": "100 g", "item": "fresh chilli peppers"}, {"amount": "24 g", "item": "scotch bonnet peppers (atarodo)"}, {"amount": "2", "item": "onions"}, {"amount": "1/2 cup", "item": "ground crayfish"}, {"amount": "4", "item": "dry mackerel (panla)"}, {"amount": "1 handful", "item": "pumpkin leaves (ugu), washed"}, {"amount": "", "item": "curry powder"}, {"amount": "", "item": "dried thyme"}, {"amount": "", "item": "ground chilli pepper"}, {"amount": "", "item": "ground paprika"}, {"amount": "", "item": "seasoning cubes"}, {"amount": "", "item": "salt, to taste"}], "steps": [{"text": "Cut the yam into slices so it’s easier to peel, take off all the skin, then cut it into cubes. Peel and cube the sweet potatoes. Keep everything in a bowl of water so the yam stays white, then wash.", "at": 75}, {"text": "Cut one onion in half for the pepper mix, and chop the other to add later. Halve the fresh paprika and chilli peppers, take out the seeds and rinse them once.", "at": 183}, {"text": "Wash the pumpkin leaves and slice them.", "at": 287}, {"text": "Put the tomatoes, paprika, chilli, scotch bonnets and the halved onion in a food processor and pulse for about 10 seconds, until roughly chopped.", "at": 317}, {"text": "Heat the palm oil with the vegetable oil. Stir in a little curry powder, then add some of the chopped onion and the pepper mix. Fry until the mix is dry and the oil floats on top.", "at": 353}, {"text": "Add the crayfish and mackerel, and season with thyme, ground chilli and paprika. Stir and let it simmer, then add the seasoning cubes and a little salt.", "at": 353}, {"text": "Stir in the yam and sweet potatoes until coated, cover and simmer for 5 minutes.", "at": 430}, {"text": "Add water to cover the yam slightly, plus the rest of the chopped onion and a little more seasoning. Cover and cook for about 15 minutes, then check with a fork. If it isn’t soft yet, lower the heat and keep cooking.", "at": 430}, {"text": "When the yam is soft, mash a little of it to thicken the porridge. Stir in a handful of ugu and serve.", "at": 530}]}',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = (SELECT post_id FROM videos WHERE youtube_id = 'WU5XuLlh8EE') AND body_html = '<p>If you’ve been looking to up your porridge game, this one is for you. Yam porridge, or asaro, is one of the most comforting meals in a Nigerian kitchen, and this is my family recipe. I use a mix of yam and sweet potato, so it turns out creamy with a gentle sweetness, all cooked in a rich palm oil pepper sauce.</p>
<p>Smoky dry mackerel and ground crayfish give it its deep, savoury flavour, and fresh pumpkin leaves (ugu) go in at the end for colour and goodness. It all cooks in one pot, and it’s easy to follow even if you’re new to Nigerian cooking.</p>
<div data-type="video-chapters"></div>
<h2>Why sweet potato?</h2>
<p>Sweet potato cooks down softer than yam, so it helps thicken the porridge and balances the heat of the scotch bonnets with a little natural sweetness. If you only have yam, it still works. Just use a little more.</p>
<aside data-type="tip"><p>For a creamy porridge, mash a few pieces of the cooked yam and sweet potato against the side of the pot and stir them back in. They thicken the sauce beautifully.</p></aside>
<h2>Make it your own</h2>
<p>Adjust the scotch bonnets to suit your family. Leave them out for little ones, or add more if you like it fiery. Dry fish, smoked fish or a little stockfish work well in place of the mackerel.</p>';

-- Homemade samosa and spring roll wraps (a2KERkTrew0), rewritten from the full transcript.
UPDATE posts SET
  summary = 'Thin, smooth wraps for samosas and spring rolls, made from scratch with a brush and a pan. One batch makes about 12 wraps.',
  body_html = '<p>If you want to make samosas or spring rolls at home and don’t want to buy the wraps from the store, this is the simplest way to make them. All you need is a simple batter, a brush and a smooth pan, and before you know it you’ll have a stack of wraps.</p>
<p>One batch gives you about 12 wraps. They’re perfect for parties, birthdays or when you’re hosting a few friends and want spring rolls on the menu.</p>
<h2>The secret to smooth wraps</h2>
<p>After each wrap, take out any crumbs and rinse your pan, or wipe it with a paper towel. A clean, smooth pan gives you a smooth wrap every time. Don’t leave the empty pan on the heat for long before adding the batter.</p>
<aside data-type="tip"><p>Not sure if a wrap is ready? Touch it gently. If it feels dry, it’s done. A minute on low heat is usually enough.</p></aside>
<h2>Make them ahead</h2>
<p>You can make your wraps the night before an event. The next day, all that’s left is to fill and fold your rolls.</p>',
  tags = '["Samosa", "Spring rolls", "Small chops", "Snacks"]',
  recipe = '{"prepMinutes": null, "cookMinutes": null, "serves": null, "shoppingList": true, "ingredients": [{"amount": "250 g", "item": "plain (all-purpose) flour"}, {"amount": "2 tsp", "item": "sugar"}, {"amount": "1 tsp", "item": "baking powder"}, {"amount": "1/2 tsp", "item": "salt"}, {"amount": "1", "item": "egg"}, {"amount": "300 ml", "item": "water (about a cup), added gradually"}], "steps": [{"text": "Measure the flour into a bowl and mix in the sugar, baking powder and salt.", "at": null}, {"text": "Whisk the egg and add it to the dry ingredients, then add the water a little at a time, whisking, until you have a smooth batter.", "at": null}, {"text": "Set a smooth pan over a very low heat. Dip a brush in the batter and spread a thin layer around the pan.", "at": null}, {"text": "Leave it for a few seconds, up to a minute, until it feels dry to the touch, then gently lift the wrap out.", "at": null}, {"text": "Take out any crumbs and rinse or wipe the pan, then repeat with the rest of the batter.", "at": null}, {"text": "Stack the wraps, then trim the rough edges with a pizza cutter for neat wraps.", "at": null}]}',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = (SELECT post_id FROM videos WHERE youtube_id = 'a2KERkTrew0') AND body_html = '<p>Every great samosa or spring roll starts with a good wrap, and you don’t need to buy them. In this video I show you how to make the thin, delicate wraps from scratch, from mixing the batter to a stack of ready-to-fill sheets.</p>
<p>You only need flour, an egg, water and a few pantry staples. Use them straight away with your favourite fillings, or make a big batch and keep them for your next round of small chops.</p>
<h2>How to use them</h2>
<p>Fill, fold and seal the edges with a little flour-and-water paste, then fry until golden and crispy. They work for meat, chicken or vegetable fillings.</p>
<aside data-type="tip"><p>Keep the cooked wraps stacked under a clean, damp kitchen towel while you work, so they stay soft and easy to fold.</p></aside>';

-- Healthy homemade oat tortilla wraps (kpExK797qD4), rewritten from the full transcript.
UPDATE posts SET
  summary = 'Soft homemade tortilla wraps made with oats instead of flour. Just oats, water, olive oil and salt, and one batch makes six wraps.',
  body_html = '<p>This is a fresh take on the classic Mexican tortilla, made with oats you probably already have in your cupboard. I blend old-fashioned oats into a fine flour, cook it into a dough with boiling water, a little olive oil and salt, then roll it out and cook it in a pan.</p>
<p>One batch gives you six wraps, perfect for tacos, wraps and quick lunches.</p>
<div data-type="video-chapters"></div>
<h2>Which oats to use</h2>
<p>The type of oats matters. I get really fluffy wraps with old-fashioned oats. You can use shop-bought oat flour, but I prefer to blend my own so I know there are no preservatives.</p>
<p>Sieving the oat flour is optional. I do it for a really fine flour, but you can make the dough without it.</p>
<h2>Getting perfectly round wraps</h2>
<p>Once you’ve rolled the dough out, cut it into a circle. I use a pot cover, but a plate, a pizza cutter or anything round works.</p>
<aside data-type="tip"><p>Flour your board generously. I use cornflour, but oat flour or plain flour work too. Lift the dough every now and then as you roll and add more flour wherever it looks like it might stick.</p></aside>',
  tags = '["Oats", "Tortilla", "Wraps"]',
  recipe = '{"prepMinutes": null, "cookMinutes": null, "serves": null, "shoppingList": true, "ingredients": [{"amount": "3 cups", "item": "old-fashioned rolled oats"}, {"amount": "2 cups", "item": "water"}, {"amount": "1 tsp", "item": "salt"}, {"amount": "1 tbsp", "item": "olive oil"}, {"amount": "", "item": "cornflour (or any flour), for rolling"}, {"amount": "", "item": "a little oil, for the pan"}], "steps": [{"text": "Blend the oats for at least a minute, until you have a smooth flour.", "at": 62}, {"text": "Sieve the oat flour, a little at a time, for a really fine flour. This step is optional.", "at": 83}, {"text": "Bring the water to the boil, then add the salt and olive oil. Pour in the oat flour and mix well. Leave it on a low heat for a minute.", "at": 123}, {"text": "Transfer the dough to a bowl and knead it until it comes together. Cover and leave to cool for 5 minutes.", "at": 123}, {"text": "Flour your board, then knead the dough until smooth. Divide it into six portions.", "at": 178}, {"text": "Roll each portion out on a well-floured board, lifting the dough as you go and adding flour wherever it sticks, until thin and even.", "at": 254}, {"text": "Cut each one into a neat circle using a pot cover, a plate or anything round.", "at": 254}, {"text": "Lightly grease a pan, cook each wrap until crisp in spots, then flip and cook the other side.", "at": 315}]}',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = (SELECT post_id FROM videos WHERE youtube_id = 'kpExK797qD4') AND body_html = '<p>This is a fresh take on the classic Mexican tortilla, made with oats you probably already have in your cupboard. The oats are blended into a fine flour, mixed into a soft dough with a little olive oil and salt, then rolled out and cooked in a pan.</p>
<p>One batch gives you six wraps, perfect for tacos, wraps and quick lunches.</p>
<div data-type="video-chapters"></div>
<h2>Getting perfectly round wraps</h2>
<p>Once you’ve rolled the dough out, cut it into a circle. I use a pot cover, but a plate or anything round works. Keep the offcuts and roll them into another wrap.</p>
<aside data-type="tip"><p>Flour your board generously, and lift the dough every now and then as you roll. Add a little more flour wherever it looks like it might stick.</p></aside>';
