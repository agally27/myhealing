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
