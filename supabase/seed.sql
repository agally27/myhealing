-- Local development seed ONLY. `supabase db reset` runs this file;
-- `supabase db push` (hosted environments) never does.
--
-- Editorial policy: seed content is written by the development team and is
-- inserted as DRAFT. It must be reviewed and published by an editor before
-- members can see it.

insert into public.affirmations (body, category, status, review_note) values
  ('I can meet this moment with patience.', 'calm', 'draft', 'Seed draft — awaiting editorial review'),
  ('My breath is always here to come back to.', 'calm', 'draft', 'Seed draft — awaiting editorial review'),
  ('I am allowed to rest without earning it.', 'rest', 'draft', 'Seed draft — awaiting editorial review'),
  ('Small steps still move me forward.', 'growth', 'draft', 'Seed draft — awaiting editorial review'),
  ('I speak to myself the way I would speak to a friend.', 'self-compassion', 'draft', 'Seed draft — awaiting editorial review'),
  ('I notice what my body needs and I listen.', 'body', 'draft', 'Seed draft — awaiting editorial review'),
  ('There is something good in today, even if it is small.', 'gratitude', 'draft', 'Seed draft — awaiting editorial review'),
  ('I trust myself to learn as I go.', 'confidence', 'draft', 'Seed draft — awaiting editorial review'),
  ('I can hold difficult feelings without being defined by them.', 'self-compassion', 'draft', 'Seed draft — awaiting editorial review'),
  ('Healing is not a straight line, and that is okay.', 'growth', 'draft', 'Seed draft — awaiting editorial review'),
  ('I give myself permission to slow down.', 'rest', 'draft', 'Seed draft — awaiting editorial review'),
  ('I am grateful for the care I am giving myself right now.', 'gratitude', 'draft', 'Seed draft — awaiting editorial review');

-- Activity catalogue: practical, low-risk practices written by the development
-- team. DRAFT until an editor reviews and publishes them.
insert into public.activities (slug, title, summary, instructions, category, duration_minutes, energy_required, best_time, status, review_note) values
  ('box-breathing', 'Box breathing', 'Four equal counts to steady the breath and settle the mind.',
   E'Sit comfortably with your back supported.\nBreathe in through your nose for a count of four.\nHold gently for four.\nBreathe out slowly for four.\nPause for four.\nRepeat for a few minutes. If holding feels uncomfortable, shorten the holds or skip them.', 'breathing', 4, 'low', 'any', 'draft', 'Seed draft — awaiting editorial review'),
  ('extended-exhale', 'Longer out-breath', 'Make each exhale a little longer than the inhale to help your body slow down.',
   E'Breathe in through your nose for a count of four.\nBreathe out through softly pursed lips for a count of six.\nKeep the breath gentle, never forced.\nContinue for three to five minutes.', 'breathing', 5, 'low', 'evening', 'draft', 'Seed draft — awaiting editorial review'),
  ('belly-breathing', 'Belly breathing', 'Feel the breath move into your belly rather than your chest.',
   E'Lie down or sit back with one hand on your chest and one on your belly.\nBreathe in slowly so the hand on your belly rises while the chest stays fairly still.\nBreathe out and feel the belly soften.\nContinue for five minutes.', 'breathing', 5, 'low', 'any', 'draft', 'Seed draft — awaiting editorial review'),
  ('body-scan', 'Short body scan', 'A gentle tour of attention from your feet to the top of your head.',
   E'Settle into a comfortable position and close your eyes if that feels okay.\nBring attention to your feet. Notice any sensations without trying to change them.\nSlowly move your attention up through your legs, belly, chest, hands, arms, shoulders, neck and face.\nIf your mind wanders, gently come back to where you left off.', 'meditation', 10, 'low', 'evening', 'draft', 'Seed draft — awaiting editorial review'),
  ('mindful-minute', 'Three mindful minutes', 'Pause and simply notice your breath, sounds and body.',
   E'Set a gentle timer for three minutes.\nNotice five things you can hear.\nNotice the feeling of your breath at the nostrils or belly.\nWhen thoughts arrive, let them pass like clouds and return to the breath.', 'meditation', 3, 'low', 'any', 'draft', 'Seed draft — awaiting editorial review'),
  ('loving-kindness', 'Kindness meditation', 'Offer warm wishes to yourself and others.',
   E'Sit comfortably and take a few slow breaths.\nSilently repeat: "May I be safe. May I be well. May I be at ease."\nBring to mind someone you care about and offer them the same wishes.\nFinish by offering them to everyone, everywhere.', 'meditation', 8, 'low', 'any', 'draft', 'Seed draft — awaiting editorial review'),
  ('morning-stretch', 'Gentle morning stretch', 'Wake the body with slow, easy movements.',
   E'Stand tall and reach both arms overhead as you breathe in.\nAs you breathe out, soften your knees and fold forward as far as is comfortable.\nRoll up slowly.\nRoll your shoulders back five times, then forwards five times.\nMove within a comfortable range; stop if anything hurts.', 'movement', 7, 'low', 'morning', 'draft', 'Seed draft — awaiting editorial review'),
  ('neck-shoulder-release', 'Neck & shoulder release', 'Ease tension that builds up from sitting.',
   E'Sit or stand tall.\nSlowly tilt your right ear towards your right shoulder and breathe there for three breaths. Repeat on the left.\nDraw slow circles with your shoulders.\nInterlace your fingers and press your palms away from you, rounding your upper back.\nKeep every movement slow and pain-free.', 'movement', 5, 'low', 'midday', 'draft', 'Seed draft — awaiting editorial review'),
  ('brisk-walk', 'Brisk walk', 'A short walk at a pace that warms you up.',
   E'Head out for a walk at a pace where you can still talk but feel a little warmer.\nNotice your surroundings as you go.\nIf you are unwell or have been advised to limit exercise, choose a gentler option.', 'movement', 15, 'medium', 'midday', 'draft', 'Seed draft — awaiting editorial review'),
  ('beginner-yoga-flow', 'Beginner yoga flow', 'A short, slow sequence for every body.',
   E'Begin in a comfortable seated position and take five breaths.\nCome onto hands and knees and move gently between cat and cow for five breaths.\nRest back into child''s pose for five breaths.\nStep to standing and reach up, then fold forward with soft knees.\nFinish lying down for a minute of rest.\nSkip any pose that doesn''t feel right for your body.', 'yoga', 15, 'medium', 'morning', 'draft', 'Seed draft — awaiting editorial review'),
  ('legs-up-wall', 'Legs up the wall', 'A restful pose to wind down at the end of the day.',
   E'Sit sideways next to a wall, then swing your legs up as you lie back.\nRest your arms by your sides and breathe slowly.\nStay for up to five minutes.\nAvoid this pose if you have been advised against inversions.', 'yoga', 6, 'low', 'evening', 'draft', 'Seed draft — awaiting editorial review'),
  ('chair-yoga', 'Chair yoga', 'Gentle stretches you can do sitting down.',
   E'Sit towards the front of a sturdy chair, feet flat on the floor.\nReach up as you breathe in; as you breathe out, twist gently to the right with a hand on the back of the chair. Repeat to the left.\nSlowly round and arch your back.\nFinish with three slow breaths, hands resting in your lap.', 'yoga', 8, 'low', 'any', 'draft', 'Seed draft — awaiting editorial review'),
  ('three-good-things', 'Three good things', 'Write down three things that went well today.',
   E'Write down three things, big or small, that went well today.\nFor each one, add a line about why it happened or why it mattered to you.', 'journaling', 5, 'low', 'evening', 'draft', 'Seed draft — awaiting editorial review'),
  ('morning-intention', 'Morning intention', 'Choose how you''d like to feel today.',
   E'Before the day gets busy, write one sentence: "Today I would like to feel..."\nAdd one small thing you could do to support that feeling.', 'journaling', 3, 'low', 'morning', 'draft', 'Seed draft — awaiting editorial review'),
  ('feelings-check', 'Name your feelings', 'Put words to what you''re feeling, without judging it.',
   E'Write down what you''re feeling right now, using as many words as you need.\nNotice where you feel it in your body.\nAsk yourself: what might this feeling need from me?', 'journaling', 7, 'low', 'any', 'draft', 'Seed draft — awaiting editorial review'),
  ('glass-of-water', 'A glass of water', 'Pause for a glass of water and a moment to yourself.',
   E'Pour a glass of water.\nDrink it slowly, noticing the temperature and taste.\nUse it as a short pause before your next task.', 'hydration', 2, 'low', 'any', 'draft', 'Seed draft — awaiting editorial review'),
  ('colourful-plate', 'Add some colour', 'Add an extra vegetable or fruit to your next meal.',
   E'At your next meal, add one extra portion of vegetables or fruit you enjoy.\nNotice the colours on your plate.\nAlways keep to your own dietary needs and allergies.', 'nutrition', 10, 'low', 'midday', 'draft', 'Seed draft — awaiting editorial review'),
  ('mindful-meal', 'Mindful meal', 'Eat one meal without screens and at a slower pace.',
   E'Sit down for a meal without your phone or a screen.\nTake a moment to look at and smell your food.\nPut your cutlery down between bites and notice the flavours.', 'nutrition', 20, 'low', 'any', 'draft', 'Seed draft — awaiting editorial review'),
  ('outdoor-pause', 'Five minutes outside', 'Step outside and notice the natural world.',
   E'Step outside, even just to a doorway or window.\nNotice the sky, the air on your skin, and any plants, trees or birds.\nTake five slow breaths before going back in.', 'nature', 5, 'low', 'any', 'draft', 'Seed draft — awaiting editorial review'),
  ('nature-noticing-walk', 'Noticing walk', 'Walk slowly and look for small details in nature.',
   E'Take a slow walk somewhere with some greenery.\nLook for five small details you would normally miss: a leaf, a texture, a sound.\nLet your pace be unhurried.', 'nature', 15, 'medium', 'any', 'draft', 'Seed draft — awaiting editorial review'),
  ('progressive-relaxation', 'Tense and release', 'Relax the body by gently tensing and releasing muscle groups.',
   E'Lie down or sit comfortably.\nStarting with your feet, gently tense the muscles for five seconds, then release and notice the difference.\nMove up through your legs, hands, arms, shoulders and face.\nUse only gentle tension and skip any area that is painful.', 'relaxation', 10, 'low', 'evening', 'draft', 'Seed draft — awaiting editorial review'),
  ('screen-free-wind-down', 'Screen-free wind-down', 'Put screens away before bed and do something calming.',
   E'Thirty minutes before bed, put your phone in another room or out of reach.\nChoose something calming: reading, gentle stretching, a warm drink without caffeine, or quiet music.', 'relaxation', 30, 'low', 'evening', 'draft', 'Seed draft — awaiting editorial review'),
  ('values-reflection', 'What matters to me', 'Reflect on one value that''s important to you.',
   E'Write down one value that matters to you, such as kindness, curiosity or courage.\nNote a recent moment when you lived by it.\nNote one small way you could honour it this week.', 'growth', 10, 'low', 'any', 'draft', 'Seed draft — awaiting editorial review'),
  ('kind-letter', 'A kind note to yourself', 'Write to yourself as a caring friend would.',
   E'Think of something you''re finding hard at the moment.\nWrite a short note to yourself in the voice of a kind, supportive friend.\nRead it back slowly.', 'growth', 10, 'low', 'evening', 'draft', 'Seed draft — awaiting editorial review');

-- Recipes: simple, everyday recipes written by the development team. DRAFT,
-- with allergens_reviewed = false: an editor must check every allergen
-- declaration (and the labels on real products) before publishing.
insert into public.recipes (slug, title, summary, method, tips, servings, prep_minutes, cook_minutes, meal_types, suitable_for, status, review_note) values
  ('berry-overnight-oats', 'Berry overnight oats', 'Creamy oats soaked overnight, topped with berries. Ready when you wake up.',
   E'Stir the oats, chia seeds, milk and yoghurt together in a jar or bowl.\nCover and leave in the fridge overnight.\nIn the morning, stir, add a splash more milk if it''s thick, and top with berries and a drizzle of honey.',
   'Use a plant milk and yoghurt if you avoid dairy, and check oats are labelled gluten-free if you need them to be.',
   1, 5, 0, array['breakfast'], array['vegetarian'], 'draft', 'Seed draft — awaiting editorial and allergen review'),
  ('red-lentil-dal', 'Red lentil and spinach dal', 'A warming, gently spiced dal with spinach stirred through.',
   E'Heat the oil in a large pan and soften the onion for 8 minutes.\nAdd the garlic, ginger, cumin and turmeric and stir for a minute.\nAdd the lentils, tomatoes, coconut milk and 400 ml of water. Simmer for 20–25 minutes, stirring now and then, until the lentils are soft.\nStir in the spinach until it wilts, then add a squeeze of lemon and season to taste.',
   'Keeps in the fridge for 3 days and freezes well.',
   4, 10, 30, array['lunch', 'dinner'], array['vegetarian', 'vegan', 'gluten-free', 'dairy-free'], 'draft', 'Seed draft — awaiting editorial and allergen review'),
  ('baked-salmon-greens', 'Baked salmon with greens and new potatoes', 'Simple oven-baked salmon with lemon, dill, broccoli and potatoes.',
   E'Heat the oven to 200°C (180°C fan).\nBoil the potatoes for 15 minutes, until just tender.\nMeanwhile, put the salmon on a lined tray, drizzle with oil and lemon juice and bake for 12–15 minutes.\nSteam or boil the broccoli for 4 minutes.\nServe everything with the dill scattered over.',
   null, 2, 10, 20, array['dinner'], array['pescatarian', 'gluten-free', 'dairy-free'], 'draft', 'Seed draft — awaiting editorial and allergen review'),
  ('chickpea-herb-salad', 'Chickpea, tomato and herb salad', 'A bright, filling salad that keeps well for lunch.',
   E'Drain and rinse the chickpeas.\nHalve the tomatoes and dice the cucumber and red onion.\nChop the parsley.\nToss everything with the olive oil and lemon juice and season to taste.',
   null, 2, 10, 0, array['lunch'], array['vegetarian', 'vegan', 'gluten-free', 'dairy-free'], 'draft', 'Seed draft — awaiting editorial and allergen review'),
  ('hummus-veg-sticks', 'Hummus with vegetable sticks', 'Smooth homemade hummus with crunchy vegetables.',
   E'Drain the chickpeas, keeping a little of the liquid.\nBlend the chickpeas, tahini, lemon juice, garlic and olive oil until smooth, adding a splash of the liquid to loosen.\nCut the carrots and cucumber into sticks and serve alongside.',
   null, 4, 10, 0, array['snack'], array['vegetarian', 'vegan', 'gluten-free', 'dairy-free'], 'draft', 'Seed draft — awaiting editorial and allergen review'),
  ('veg-omelette', 'Pepper and spinach omelette', 'A quick omelette packed with vegetables.',
   E'Beat the eggs with a pinch of salt and pepper.\nMelt the butter in a non-stick pan and soften the pepper for 3 minutes.\nAdd the spinach until it wilts.\nPour in the eggs and cook gently, pulling the edges in, until almost set.\nScatter over the cheese, fold and serve.',
   null, 1, 5, 8, array['breakfast', 'lunch'], array['vegetarian', 'gluten-free'], 'draft', 'Seed draft — awaiting editorial and allergen review'),
  ('peanut-banana-toast', 'Peanut butter and banana toast', 'A quick, satisfying breakfast or snack.',
   E'Toast the bread.\nSpread with peanut butter.\nSlice the banana on top and add a sprinkle of cinnamon.',
   'Bread recipes vary: check the label for milk, soya, sesame and other allergens.',
   1, 3, 2, array['breakfast', 'snack'], array['vegetarian'], 'draft', 'Seed draft — awaiting editorial and allergen review'),
  ('chicken-traybake', 'Chicken and sweet potato traybake', 'Everything roasted together on one tray.',
   E'Heat the oven to 200°C (180°C fan).\nCut the sweet potatoes, peppers and onion into chunks.\nToss the vegetables and chicken with the oil, paprika and thyme on a large tray.\nRoast for 35–40 minutes, turning once, until the chicken is cooked through.',
   null, 4, 15, 40, array['dinner'], array['gluten-free', 'dairy-free'], 'draft', 'Seed draft — awaiting editorial and allergen review'),
  ('tofu-stir-fry', 'Tofu and vegetable stir-fry', 'Crispy tofu with vegetables in a ginger and garlic sauce.',
   E'Cook the rice following the packet.\nPat the tofu dry, cut into cubes and fry in half the oil until golden. Set aside.\nFry the broccoli and pepper in the rest of the oil for 4 minutes.\nAdd the garlic and ginger for a minute, then the tofu, soy sauce and sesame oil.\nServe over the rice.',
   'Use tamari labelled gluten-free if you need to avoid gluten.',
   2, 10, 15, array['dinner'], array['vegetarian', 'vegan', 'dairy-free'], 'draft', 'Seed draft — awaiting editorial and allergen review');

insert into public.recipe_ingredients (recipe_id, position, name, quantity, unit, note, aisle, allergens)
select r.id, i.position, i.name, i.quantity, i.unit, i.note, i.aisle, i.allergens
from (values
  ('berry-overnight-oats', 1, 'rolled oats', 50, 'g', null, 'dry-goods', array['gluten']),
  ('berry-overnight-oats', 2, 'chia seeds', 1, 'tbsp', null, 'dry-goods', array[]::text[]),
  ('berry-overnight-oats', 3, 'milk', 120, 'ml', null, 'dairy-eggs', array['milk']),
  ('berry-overnight-oats', 4, 'Greek yoghurt', 2, 'tbsp', null, 'dairy-eggs', array['milk']),
  ('berry-overnight-oats', 5, 'mixed berries', 1, 'handful', 'fresh or frozen', 'produce', array[]::text[]),
  ('berry-overnight-oats', 6, 'honey', 1, 'tsp', null, 'tins-jars', array[]::text[]),
  ('red-lentil-dal', 1, 'vegetable oil', 1, 'tbsp', null, 'tins-jars', array[]::text[]),
  ('red-lentil-dal', 2, 'onion', 1, 'piece', 'finely chopped', 'produce', array[]::text[]),
  ('red-lentil-dal', 3, 'garlic', 2, 'clove', 'crushed', 'produce', array[]::text[]),
  ('red-lentil-dal', 4, 'fresh ginger', 1, 'tbsp', 'grated', 'produce', array[]::text[]),
  ('red-lentil-dal', 5, 'ground cumin', 1, 'tsp', null, 'herbs-spices', array[]::text[]),
  ('red-lentil-dal', 6, 'ground turmeric', 1, 'tsp', null, 'herbs-spices', array[]::text[]),
  ('red-lentil-dal', 7, 'red lentils', 250, 'g', 'rinsed', 'dry-goods', array[]::text[]),
  ('red-lentil-dal', 8, 'chopped tomatoes', 1, 'tin', '400 g', 'tins-jars', array[]::text[]),
  ('red-lentil-dal', 9, 'coconut milk', 1, 'tin', '400 ml', 'tins-jars', array[]::text[]),
  ('red-lentil-dal', 10, 'spinach', 100, 'g', null, 'produce', array[]::text[]),
  ('red-lentil-dal', 11, 'lemon', 1, 'piece', null, 'produce', array[]::text[]),
  ('baked-salmon-greens', 1, 'salmon fillets', 2, 'piece', null, 'meat-fish', array['fish']),
  ('baked-salmon-greens', 2, 'new potatoes', 400, 'g', null, 'produce', array[]::text[]),
  ('baked-salmon-greens', 3, 'broccoli', 200, 'g', null, 'produce', array[]::text[]),
  ('baked-salmon-greens', 4, 'olive oil', 1, 'tbsp', null, 'tins-jars', array[]::text[]),
  ('baked-salmon-greens', 5, 'lemon', 1, 'piece', null, 'produce', array[]::text[]),
  ('baked-salmon-greens', 6, 'fresh dill', 1, 'handful', 'chopped', 'produce', array[]::text[]),
  ('chickpea-herb-salad', 1, 'chickpeas', 1, 'tin', '400 g', 'tins-jars', array[]::text[]),
  ('chickpea-herb-salad', 2, 'cherry tomatoes', 200, 'g', null, 'produce', array[]::text[]),
  ('chickpea-herb-salad', 3, 'cucumber', 0.5, 'piece', null, 'produce', array[]::text[]),
  ('chickpea-herb-salad', 4, 'red onion', 0.5, 'piece', null, 'produce', array[]::text[]),
  ('chickpea-herb-salad', 5, 'fresh parsley', 1, 'handful', null, 'produce', array[]::text[]),
  ('chickpea-herb-salad', 6, 'olive oil', 2, 'tbsp', null, 'tins-jars', array[]::text[]),
  ('chickpea-herb-salad', 7, 'lemon', 1, 'piece', 'juiced', 'produce', array[]::text[]),
  ('hummus-veg-sticks', 1, 'chickpeas', 1, 'tin', '400 g', 'tins-jars', array[]::text[]),
  ('hummus-veg-sticks', 2, 'tahini', 2, 'tbsp', null, 'tins-jars', array['sesame']),
  ('hummus-veg-sticks', 3, 'lemon', 1, 'piece', 'juiced', 'produce', array[]::text[]),
  ('hummus-veg-sticks', 4, 'garlic', 1, 'clove', null, 'produce', array[]::text[]),
  ('hummus-veg-sticks', 5, 'olive oil', 2, 'tbsp', null, 'tins-jars', array[]::text[]),
  ('hummus-veg-sticks', 6, 'carrots', 2, 'piece', null, 'produce', array[]::text[]),
  ('hummus-veg-sticks', 7, 'cucumber', 0.5, 'piece', null, 'produce', array[]::text[]),
  ('veg-omelette', 1, 'eggs', 2, 'piece', null, 'dairy-eggs', array['eggs']),
  ('veg-omelette', 2, 'butter', 1, 'tsp', null, 'dairy-eggs', array['milk']),
  ('veg-omelette', 3, 'red pepper', 0.5, 'piece', 'sliced', 'produce', array[]::text[]),
  ('veg-omelette', 4, 'spinach', 1, 'handful', null, 'produce', array[]::text[]),
  ('veg-omelette', 5, 'grated cheddar', 20, 'g', null, 'dairy-eggs', array['milk']),
  ('peanut-banana-toast', 1, 'wholemeal bread', 1, 'slice', null, 'bakery', array['gluten', 'soya']),
  ('peanut-banana-toast', 2, 'peanut butter', 1, 'tbsp', null, 'tins-jars', array['peanuts']),
  ('peanut-banana-toast', 3, 'banana', 1, 'piece', null, 'produce', array[]::text[]),
  ('peanut-banana-toast', 4, 'ground cinnamon', 1, 'pinch', null, 'herbs-spices', array[]::text[]),
  ('chicken-traybake', 1, 'chicken thighs', 8, 'piece', 'boneless, skinless', 'meat-fish', array[]::text[]),
  ('chicken-traybake', 2, 'sweet potatoes', 2, 'piece', null, 'produce', array[]::text[]),
  ('chicken-traybake', 3, 'peppers', 2, 'piece', null, 'produce', array[]::text[]),
  ('chicken-traybake', 4, 'red onion', 1, 'piece', null, 'produce', array[]::text[]),
  ('chicken-traybake', 5, 'olive oil', 2, 'tbsp', null, 'tins-jars', array[]::text[]),
  ('chicken-traybake', 6, 'smoked paprika', 2, 'tsp', null, 'herbs-spices', array[]::text[]),
  ('chicken-traybake', 7, 'dried thyme', 1, 'tsp', null, 'herbs-spices', array[]::text[]),
  ('tofu-stir-fry', 1, 'firm tofu', 280, 'g', null, 'dairy-eggs', array['soya']),
  ('tofu-stir-fry', 2, 'brown rice', 150, 'g', null, 'dry-goods', array[]::text[]),
  ('tofu-stir-fry', 3, 'vegetable oil', 2, 'tbsp', null, 'tins-jars', array[]::text[]),
  ('tofu-stir-fry', 4, 'broccoli', 200, 'g', null, 'produce', array[]::text[]),
  ('tofu-stir-fry', 5, 'red pepper', 1, 'piece', null, 'produce', array[]::text[]),
  ('tofu-stir-fry', 6, 'garlic', 2, 'clove', null, 'produce', array[]::text[]),
  ('tofu-stir-fry', 7, 'fresh ginger', 1, 'tbsp', 'grated', 'produce', array[]::text[]),
  ('tofu-stir-fry', 8, 'soy sauce', 2, 'tbsp', null, 'tins-jars', array['soya', 'gluten']),
  ('tofu-stir-fry', 9, 'sesame oil', 1, 'tsp', null, 'tins-jars', array['sesame'])
) as i(slug, position, name, quantity, unit, note, aisle, allergens)
join public.recipes r on r.slug = i.slug;

-- ---------------------------------------------------------------------------
-- Phase 6: Discovery seed (DRAFT, for editorial and clinical review)
-- Every claim and reference below must be checked by a qualified reviewer
-- before publishing. Publishing needs reviewed_by and reviewed_at to be set.
-- ---------------------------------------------------------------------------
insert into public.natural_therapies
  (slug, name, summary, overview, evidence_level, evidence_summary, what_to_expect, safety, practitioner_advice, review_note)
values
  ('acupuncture', 'Acupuncture',
   'Fine needles placed at points on the body. Most studied for some kinds of long-term pain.',
   $$Acupuncture comes from traditional Chinese medicine. A practitioner places very fine, single-use needles at particular points on the body, usually for a few minutes to half an hour.

In the UK it is offered by some NHS physiotherapists and GPs, as well as privately.$$,
   'moderate',
   $$The research is mixed and depends on what it is used for.

- NICE guidance on chronic primary pain says a single short course of acupuncture can be considered in some settings.
- NICE guidance on low back pain and sciatica recommends against acupuncture for managing low back pain.
- For many other conditions there is not enough good-quality research to say whether it helps.$$,
   $$A first session usually starts with questions about your health. Most people feel little or no pain from the needles; some feel a tingling or dull ache.$$,
   $$- Make sure single-use, sterile needles are used.
- Tell the practitioner if you have a bleeding disorder, take blood thinners, are pregnant or have a pacemaker.
- Mild bruising, soreness or dizziness can happen. Serious problems are rare when it is done by a trained practitioner.
- Acupuncture should not replace treatment from your GP. Do not stop prescribed treatment without talking to them.$$,
   $$Choose a practitioner on a register accredited by the Professional Standards Authority, or ask your GP or physiotherapist whether it is available locally.$$,
   'Seed draft: verify every claim and reference with a qualified reviewer before publishing.'),
  ('massage-therapy', 'Massage therapy',
   'Hands-on pressure and movement of the muscles and soft tissue. Many people find it relaxing.',
   $$Massage therapy covers many styles, from gentle Swedish massage to deeper sports massage. Sessions usually last 30 to 60 minutes.$$,
   'emerging',
   $$Many people find massage relaxing in the short term. For specific health problems the research is limited.

- NICE guidance on low back pain says manual therapy, which includes massage, can be considered only as part of a treatment plan that includes exercise.
- Studies on stress, anxiety and sleep are often small or short.$$,
   $$You can usually say how much pressure feels comfortable, and ask the therapist to stop at any time.$$,
   $$- Avoid massage over wounds, burns, recent fractures, areas of infection or blood clots.
- Tell the therapist if you are pregnant, have osteoporosis, cancer or a bleeding disorder, or take blood thinners.
- Some soreness the next day is common.$$,
   $$Choose a therapist on a register accredited by the Professional Standards Authority.$$,
   'Seed draft: verify every claim and reference with a qualified reviewer before publishing.'),
  ('st-johns-wort', 'St John’s wort',
   'A herbal remedy studied for low mood. It interacts dangerously with many common medicines.',
   $$St John’s wort is a plant sold as tablets, capsules and teas. In the UK some products carry the Traditional Herbal Registration (THR) mark, which shows quality and safety standards for traditional use, not proof that it works.$$,
   'moderate',
   $$Some studies suggest it may help mild to moderate depression in some people, but products vary in strength and the research has limits.

Because of its serious interactions with other medicines, talk to your GP or pharmacist before taking it.$$,
   null,
   $$- It can interact in dangerous ways with many medicines, including antidepressants, the contraceptive pill, blood thinners such as warfarin, and some heart, HIV and transplant medicines. It can stop some of them working.
- Do not take it with prescribed antidepressants.
- Do not take it if you are pregnant or breastfeeding, unless a doctor advises it.
- If you feel very low or have thoughts of harming yourself, contact your GP, call NHS 111, or call Samaritans on 116 123.$$,
   $$Speak to your GP or a pharmacist first. If you buy it, look for the THR mark.$$,
   'Seed draft: verify every claim and reference with a qualified reviewer before publishing.'),
  ('aromatherapy', 'Aromatherapy',
   'Using plant essential oils by breathing them in or in diluted massage oils.',
   $$Aromatherapy uses essential oils, such as lavender, through diffusers, inhalation or diluted massage oils.$$,
   'emerging',
   $$Some small studies suggest certain scents may help people feel calmer for a short time. Overall the research is limited and of mixed quality.$$,
   $$Many people use it at home as part of a wind-down routine.$$,
   $$- Never swallow essential oils.
- Always dilute oils before putting them on the skin; they can cause irritation or allergic reactions.
- Keep oils away from children and pets, and take care during pregnancy and with asthma.$$,
   $$If you see an aromatherapist, choose one on a register accredited by the Professional Standards Authority.$$,
   'Seed draft: verify every claim and reference with a qualified reviewer before publishing.');

insert into public.content_references (therapy_id, position, citation, url)
select t.id, r.position, r.citation, r.url
from (values
  ('acupuncture', 1, 'NICE guideline NG193: Chronic pain (primary and secondary) in over 16s', 'https://www.nice.org.uk/guidance/ng193'),
  ('acupuncture', 2, 'NICE guideline NG59: Low back pain and sciatica in over 16s', 'https://www.nice.org.uk/guidance/ng59'),
  ('acupuncture', 3, 'NCCIH: Acupuncture — effectiveness and safety', 'https://www.nccih.nih.gov/health/acupuncture-effectiveness-and-safety'),
  ('massage-therapy', 1, 'NCCIH: Massage therapy — what you need to know', 'https://www.nccih.nih.gov/health/massage-therapy-what-you-need-to-know'),
  ('massage-therapy', 2, 'NICE guideline NG59: Low back pain and sciatica in over 16s', 'https://www.nice.org.uk/guidance/ng59'),
  ('st-johns-wort', 1, 'NCCIH: St. John’s wort', 'https://www.nccih.nih.gov/health/st-johns-wort'),
  ('st-johns-wort', 2, 'NHS: Herbal medicines and complementary therapies', 'https://www.nhs.uk/tests-and-treatments/herbal-medicines-and-complementary-therapies/'),
  ('aromatherapy', 1, 'NCCIH: Aromatherapy', 'https://www.nccih.nih.gov/health/aromatherapy'),
  ('aromatherapy', 2, 'NHS: Herbal medicines and complementary therapies', 'https://www.nhs.uk/tests-and-treatments/herbal-medicines-and-complementary-therapies/')
) as r(slug, position, citation, url)
join public.natural_therapies t on t.slug = r.slug;

insert into public.articles (slug, title, summary, body, topic, evidence_level, author_name, review_note)
values
  ('wind-down-for-better-sleep', 'Winding down for better sleep',
   'Simple, well-established habits that help many people fall asleep more easily.',
   $$Most of us have nights when sleep won’t come. A regular wind-down routine won’t fix everything, but it gives your body and mind clear signals that the day is ending.

## Keep regular hours

Going to bed and getting up at roughly the same times, even at weekends, helps set your body clock.

## Create a restful space

- Keep your bedroom dark, quiet and cool.
- Put screens away for a while before bed.

## Watch caffeine and alcohol

Caffeine can stay in your system for hours. Alcohol may help you drop off but often disturbs sleep later in the night.

## Wind down

Try a warm bath, gentle stretching, reading or a breathing exercise. If you can’t sleep, get up and do something calm until you feel sleepy.

## When to get help

If poor sleep goes on for weeks or affects your daily life, speak to your GP.$$,
   'sleep', 'moderate', 'myhealing editorial team',
   'Seed draft: verify every claim and reference with a qualified reviewer before publishing.'),
  ('how-we-describe-evidence', 'How we describe the evidence',
   'What “strong”, “moderate”, “emerging” and “traditional” mean when you see them on myhealing.',
   $$Health research varies a lot in quality. To help you weigh things up, we label articles, therapies and research news with how strong the evidence is.

## Strong

Several good-quality studies, usually brought together in systematic reviews, point the same way.

## Moderate

Some good-quality studies suggest a benefit, but results are mixed or limited to certain groups.

## Emerging

Early, small or short studies. Promising perhaps, but not enough to be confident.

## Traditional use

A long history of use, but little research testing whether it works.

## Insufficient

There isn’t enough research to say, or good studies have not found a benefit.

## Reading research news

A single study rarely settles a question. Preprints have not yet been checked by other scientists. We always link to the original source so you can read more.$$,
   'research-explained', null, 'myhealing editorial team',
   'Seed draft: check wording with a qualified reviewer before publishing.');

insert into public.content_references (article_id, position, citation, url)
select a.id, r.position, r.citation, r.url
from (values
  ('wind-down-for-better-sleep', 1, 'NHS Every Mind Matters: Fall asleep faster and sleep better', 'https://www.nhs.uk/every-mind-matters/mental-wellbeing-tips/how-to-fall-asleep-faster-and-sleep-better/'),
  ('how-we-describe-evidence', 1, 'NCCIH: Know the science', 'https://www.nccih.nih.gov/health/know-science')
) as r(slug, position, citation, url)
join public.articles a on a.slug = r.slug;

-- Proposed news and research sources. NOTHING is fetched until an editor
-- approves a source (enabled = true).
insert into public.news_sources (name, kind, category, feed_url, query, homepage, review_note)
values
  ('NIHR Evidence', 'rss', 'research', 'https://evidence.nihr.ac.uk/feed/', null,
   'https://evidence.nihr.ac.uk/', 'Proposed source: needs editorial approval before it is enabled. Note: on 2026-12-05 the newest item in this feed was from July 2025; check it is still updated.'),
  ('Department of Health and Social Care', 'rss', 'news',
   'https://www.gov.uk/government/organisations/department-of-health-and-social-care.atom', null,
   'https://www.gov.uk/government/organisations/department-of-health-and-social-care',
   'Proposed source: needs editorial approval before it is enabled.'),
  ('ScienceDaily: Mind & Brain', 'rss', 'news', 'https://www.sciencedaily.com/rss/mind_brain.xml', null,
   'https://www.sciencedaily.com/news/mind_brain/', 'Proposed source: needs editorial approval before it is enabled.'),
  ('Europe PMC: mind-body research', 'europepmc', 'research', null,
   '(mindfulness OR yoga OR meditation OR "breathing exercises") AND (PUB_TYPE:"Systematic Review" OR PUB_TYPE:"Randomized Controlled Trial" OR PUB_TYPE:"Meta-Analysis")',
   'https://europepmc.org/', 'Proposed source: needs editorial approval before it is enabled.');

-- -----------------------------------------------------------------------------
-- Phase 7: draft challenges (written by the development team; an editor must
-- review and publish them). Self-paced: missing a day never resets anything.
-- -----------------------------------------------------------------------------
insert into public.challenges (id, slug, title, summary, description, theme, duration_days, status, review_note) values
  ('a7000000-0000-0000-0000-000000000001', 'seven-days-outside', 'Seven days outside',
   'A small daily nudge to spend time in green or blue space, wherever you live.',
   E'Each day has one small invitation to spend time outdoors: a park, a garden, a tree-lined street or somewhere near water all count.\n\nA large study of people in England found those who spent about two hours a week in nature, in one go or spread out, were more likely to report good health and wellbeing. This challenge is a gentle way to build towards that. Go at your own pace: if you miss a day, just pick up where you left off.',
   'nature', 7, 'draft', 'Seed draft — awaiting editorial review'),
  ('a7000000-0000-0000-0000-000000000002', 'phone-free-evenings', 'Phone-free evenings',
   'Five evenings of putting your phone down an hour before bed.',
   E'Each evening, put your phone somewhere out of reach for the last hour before bed, and try one of the suggestions instead.\n\nThis isn''t about giving up your phone. It''s a chance to notice how evenings feel with a bit more space. If an evening doesn''t work out, that''s fine: try again the next night.',
   'digital-detox', 5, 'draft', 'Seed draft — awaiting editorial review');

insert into public.challenge_days (challenge_id, day_number, title, prompt) values
  ('a7000000-0000-0000-0000-000000000001', 1, 'Find your nearest green space',
   'Look at a map for the closest park, green, churchyard, towpath or tree-lined street. Spend ten minutes there today, or simply walk past it slowly.'),
  ('a7000000-0000-0000-0000-000000000001', 2, 'Five small things',
   'Spend at least ten minutes outside and notice five small details: a leaf, a bird call, the texture of bark, the smell after rain, the colour of the sky.'),
  ('a7000000-0000-0000-0000-000000000001', 3, 'Near water',
   'If you can, find some water today: a river, canal, pond, fountain or the sea. Sit or walk beside it for a while and listen.'),
  ('a7000000-0000-0000-0000-000000000001', 4, 'A walk without headphones',
   'Take a short walk with your headphones out and your phone in your pocket. Let your attention wander to what you can hear.'),
  ('a7000000-0000-0000-0000-000000000001', 5, 'Sit with a tree',
   'Find a tree you like the look of. Sit or stand near it for five minutes and watch how it moves in the air.'),
  ('a7000000-0000-0000-0000-000000000001', 6, 'Bring nature in',
   'If getting out is hard today, open a window, tend a plant or watch the sky for a few minutes. It all counts.'),
  ('a7000000-0000-0000-0000-000000000001', 7, 'A longer visit',
   'Plan a longer visit somewhere green or by water, even 30 minutes. Afterwards, jot down how you felt before and after.'),
  ('a7000000-0000-0000-0000-000000000002', 1, 'Choose a phone spot',
   'Pick a place for your phone to live in the evening, away from where you relax and sleep. Set an alarm clock or a non-phone alarm if you need one.'),
  ('a7000000-0000-0000-0000-000000000002', 2, 'Something for your hands',
   'Try something tactile in your phone-free hour: a book, cooking, a puzzle, drawing, stretching or tidying one small space.'),
  ('a7000000-0000-0000-0000-000000000002', 3, 'Notice the pull',
   'When you feel the urge to check your phone, pause and notice it. What were you hoping to find? You don''t have to act on it.'),
  ('a7000000-0000-0000-0000-000000000002', 4, 'Connect offline',
   'Spend part of your phone-free hour with someone, in person or on a landline call, or write a short note to someone you care about.'),
  ('a7000000-0000-0000-0000-000000000002', 5, 'Look back',
   'Before bed, write a few lines about the week. Which evening felt best? Is there one habit you would like to keep?');
