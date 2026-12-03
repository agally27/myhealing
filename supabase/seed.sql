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
