-- =============================================================================
-- myhealing — Phase 5: Nutrition
--   an editorial recipe library with declared allergens, a mindful food
--   diary, weekly meal plans and shopping lists.
--
-- Allergy safety is layered:
--   1. Each ingredient declares its allergens (UK's 14). A recipe's allergens
--      always include every ingredient's allergens (trigger), and diet labels
--      can't contradict them (checks).
--   2. A recipe can only be published after an editor confirms its allergens.
--   3. A member's meal plan refuses any recipe that conflicts with their
--      allergies, declared or custom (trigger), whatever the app sends.
--   4. The app also scans ingredient names for allergen keywords and fails
--      closed (src/features/nutrition/allergy.ts).
-- =============================================================================

create or replace function public.uk_allergens()
returns text[]
language sql
immutable
set search_path = ''
as $$
  select array['celery', 'gluten', 'crustaceans', 'eggs', 'fish', 'lupin', 'milk', 'molluscs',
               'mustard', 'tree-nuts', 'peanuts', 'sesame', 'soya', 'sulphites']::text[];
$$;

-- ---------------------------------------------------------------------------
-- Recipes (editorial)
-- ---------------------------------------------------------------------------
create table public.recipes (
  id                 uuid primary key default gen_random_uuid(),
  slug               text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title              text not null check (char_length(title) between 1 and 120),
  summary            text not null check (char_length(summary) between 1 and 280),
  -- One step per line.
  method             text not null check (char_length(method) between 1 and 6000),
  tips               text check (char_length(tips) <= 1000),
  servings           smallint not null default 2 check (servings between 1 and 12),
  prep_minutes       smallint not null default 0 check (prep_minutes between 0 and 480),
  cook_minutes       smallint not null default 0 check (cook_minutes between 0 and 1440),
  meal_types         text[] not null check (
                       cardinality(meal_types) between 1 and 4
                       and meal_types <@ array['breakfast', 'lunch', 'dinner', 'snack']::text[]),
  suitable_for       text[] not null default '{}' check (
                       suitable_for <@ array['vegetarian', 'vegan', 'pescatarian', 'gluten-free', 'dairy-free',
                                             'low-fodmap', 'halal', 'kosher']::text[]),
  allergens          text[] not null default '{}',
  -- An editor has checked the allergen declarations against every ingredient.
  allergens_reviewed boolean not null default false,
  credit             text check (char_length(credit) <= 200),
  status             public.content_status not null default 'draft',
  published_at       timestamptz,
  review_note        text,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  constraint recipes_published_has_date check (status <> 'published' or published_at is not null),
  constraint recipes_published_allergens_reviewed check (status <> 'published' or allergens_reviewed),
  constraint recipes_allergens_known check (allergens <@ public.uk_allergens()),
  -- Diet labels must not contradict the allergens.
  constraint recipes_vegan_consistent check (
    not ('vegan' = any (suitable_for)) or not (allergens && array['milk', 'eggs', 'fish', 'crustaceans', 'molluscs'])),
  constraint recipes_vegetarian_consistent check (
    not ('vegetarian' = any (suitable_for)) or not (allergens && array['fish', 'crustaceans', 'molluscs'])),
  constraint recipes_gluten_free_consistent check (
    not ('gluten-free' = any (suitable_for)) or not ('gluten' = any (allergens))),
  constraint recipes_dairy_free_consistent check (
    not ('dairy-free' = any (suitable_for)) or not ('milk' = any (allergens)))
);

create index recipes_status_idx on public.recipes (status);

create trigger recipes_set_updated_at
  before update on public.recipes
  for each row execute function public.set_updated_at();

create table public.recipe_ingredients (
  id         uuid primary key default gen_random_uuid(),
  recipe_id  uuid not null references public.recipes (id) on delete cascade,
  position   smallint not null default 0 check (position between 0 and 100),
  name       text not null check (char_length(name) between 1 and 120),
  quantity   numeric(8, 2) check (quantity > 0),
  unit       text check (unit in ('g', 'kg', 'ml', 'l', 'tsp', 'tbsp', 'cup', 'pinch', 'clove', 'tin',
                                  'handful', 'slice', 'piece', 'bunch')),
  note       text check (char_length(note) <= 120),
  aisle      text not null default 'other' check (aisle in (
               'produce', 'bakery', 'dairy-eggs', 'meat-fish', 'tins-jars', 'dry-goods', 'herbs-spices',
               'frozen', 'other')),
  allergens  text[] not null default '{}' check (allergens <@ public.uk_allergens()),
  created_at timestamptz not null default now()
);

create index recipe_ingredients_recipe_idx on public.recipe_ingredients (recipe_id, position);

-- A recipe always declares every allergen its ingredients declare.
create or replace function public.recipe_include_ingredient_allergens()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.allergens := array(
    select distinct a from unnest(
      new.allergens || coalesce((
        select array_agg(x) from public.recipe_ingredients i, unnest(i.allergens) x where i.recipe_id = new.id
      ), '{}')
    ) a order by a);
  return new;
end;
$$;

create trigger recipes_include_ingredient_allergens
  before insert or update on public.recipes
  for each row execute function public.recipe_include_ingredient_allergens();

create or replace function public.ingredient_allergens_to_recipe()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Touching the recipe re-runs its allergen roll-up (and its diet checks).
  -- Allergens are never removed automatically: an editor reviews removals.
  update public.recipes set allergens = allergens where id = new.recipe_id;
  return null;
end;
$$;

create trigger recipe_ingredients_roll_up_allergens
  after insert or update on public.recipe_ingredients
  for each row execute function public.ingredient_allergens_to_recipe();

-- ---------------------------------------------------------------------------
-- Food diary: a mindful log (no calorie counting)
-- ---------------------------------------------------------------------------
create table public.food_diary_entries (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users (id) on delete cascade,
  entry_date     date not null,
  meal           text not null check (meal in ('breakfast', 'lunch', 'dinner', 'snack', 'drink')),
  description    text not null check (char_length(description) between 1 and 500),
  recipe_id      uuid references public.recipes (id) on delete set null,
  hunger_before  smallint check (hunger_before between 1 and 5),
  energy_after   smallint check (energy_after between 1 and 5),
  comfort_after  smallint check (comfort_after between 1 and 5),
  notes          text check (char_length(notes) <= 1000),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index food_diary_entries_user_date_idx on public.food_diary_entries (user_id, entry_date desc);

create trigger food_diary_entries_set_updated_at
  before update on public.food_diary_entries
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Meal plans: one per member per week (Monday start)
-- ---------------------------------------------------------------------------
create table public.meal_plans (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  week_start  date not null check (extract(isodow from week_start) = 1),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (user_id, week_start),
  unique (id, user_id)
);

create trigger meal_plans_set_updated_at
  before update on public.meal_plans
  for each row execute function public.set_updated_at();

create table public.meal_plan_items (
  id         uuid primary key default gen_random_uuid(),
  plan_id    uuid not null,
  user_id    uuid not null,
  plan_date  date not null,
  meal       text not null check (meal in ('breakfast', 'lunch', 'dinner', 'snack')),
  recipe_id  uuid not null references public.recipes (id) on delete cascade,
  servings   smallint not null default 2 check (servings between 1 and 12),
  source     text not null default 'manual' check (source in ('manual', 'auto', 'ai')),
  created_at timestamptz not null default now(),
  unique (plan_id, plan_date, meal),
  foreign key (plan_id, user_id) references public.meal_plans (id, user_id) on delete cascade
);

create index meal_plan_items_user_idx on public.meal_plan_items (user_id, plan_date);

-- Refuse a planned recipe that conflicts with the member's allergies, and keep
-- each item inside its plan's week. Runs whatever the client sends.
create or replace function public.guard_meal_plan_item()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  member_allergies text[];
  week date;
begin
  select week_start into week from public.meal_plans where id = new.plan_id and user_id = new.user_id;
  if week is null or new.plan_date < week or new.plan_date > week + 6 then
    raise exception 'meal_plan_date_outside_week' using errcode = 'check_violation';
  end if;

  select coalesce(p.allergies, '{}') into member_allergies
    from public.user_preferences p where p.user_id = new.user_id;
  member_allergies := coalesce(member_allergies, '{}');
  if cardinality(member_allergies) = 0 then
    return new;
  end if;

  if exists (
    select 1 from public.recipes r
    where r.id = new.recipe_id and (
      -- A declared allergen…
      r.allergens && member_allergies
      -- …or a custom allergy named in the title or an ingredient.
      or exists (
        select 1 from unnest(member_allergies) a
        where not (a = any (public.uk_allergens()))
          and (strpos(lower(r.title), lower(a)) > 0
               or exists (select 1 from public.recipe_ingredients i
                          where i.recipe_id = r.id and strpos(lower(i.name), lower(a)) > 0)))
    )
  ) then
    raise exception 'meal_plan_allergy_conflict' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger meal_plan_items_guard
  before insert or update on public.meal_plan_items
  for each row execute function public.guard_meal_plan_item();

-- ---------------------------------------------------------------------------
-- Shopping lists
-- ---------------------------------------------------------------------------
create table public.shopping_lists (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users (id) on delete cascade,
  title         text not null check (char_length(title) between 1 and 80),
  meal_plan_id  uuid references public.meal_plans (id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (id, user_id)
);

create index shopping_lists_user_idx on public.shopping_lists (user_id, created_at desc);

create trigger shopping_lists_set_updated_at
  before update on public.shopping_lists
  for each row execute function public.set_updated_at();

create table public.shopping_list_items (
  id         uuid primary key default gen_random_uuid(),
  list_id    uuid not null,
  user_id    uuid not null,
  name       text not null check (char_length(name) between 1 and 120),
  quantity   numeric(10, 2) check (quantity > 0),
  unit       text check (char_length(unit) <= 20),
  aisle      text not null default 'other' check (aisle in (
               'produce', 'bakery', 'dairy-eggs', 'meat-fish', 'tins-jars', 'dry-goods', 'herbs-spices',
               'frozen', 'other')),
  checked    boolean not null default false,
  position   smallint not null default 0 check (position between 0 and 500),
  created_at timestamptz not null default now(),
  foreign key (list_id, user_id) references public.shopping_lists (id, user_id) on delete cascade
);

create index shopping_list_items_list_idx on public.shopping_list_items (list_id, aisle, position);

-- Saved recipes use the existing favourites table; AI meal plans use the request log.
alter table public.favourites drop constraint favourites_content_type_check;
alter table public.favourites add constraint favourites_content_type_check
  check (content_type in ('activity', 'recipe'));

alter table public.ai_requests drop constraint ai_requests_kind_check;
alter table public.ai_requests add constraint ai_requests_kind_check
  check (kind in ('chat', 'insight', 'recommendation', 'programme', 'meal_plan'));

-- =============================================================================
-- Row Level Security
-- =============================================================================
alter table public.recipes             enable row level security;
alter table public.recipe_ingredients  enable row level security;
alter table public.food_diary_entries  enable row level security;
alter table public.meal_plans          enable row level security;
alter table public.meal_plan_items     enable row level security;
alter table public.shopping_lists      enable row level security;
alter table public.shopping_list_items enable row level security;

revoke all on public.recipes, public.recipe_ingredients, public.food_diary_entries, public.meal_plans,
  public.meal_plan_items, public.shopping_lists, public.shopping_list_items
  from anon, authenticated;
revoke all on function public.guard_meal_plan_item() from public, anon, authenticated;
revoke all on function public.ingredient_allergens_to_recipe() from public, anon, authenticated;

-- Owner-only CRUD for personal tables.
do $$
declare
  t text;
begin
  foreach t in array array['food_diary_entries', 'meal_plans', 'meal_plan_items', 'shopping_lists',
                           'shopping_list_items']
  loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "%1$s: owner can read" on public.%1$I for select to authenticated using (user_id = (select auth.uid()))', t);
    execute format('create policy "%1$s: owner can insert" on public.%1$I for insert to authenticated with check (user_id = (select auth.uid()))', t);
    execute format('create policy "%1$s: owner can update" on public.%1$I for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('create policy "%1$s: owner can delete" on public.%1$I for delete to authenticated using (user_id = (select auth.uid()))', t);
  end loop;
end $$;

-- Plans and diary entries may only reference recipes the member can see.
create policy "meal_plan_items: recipe must be published" on public.meal_plan_items
  as restrictive for insert to authenticated
  with check (exists (select 1 from public.recipes r where r.id = recipe_id and r.status = 'published'));
create policy "meal_plan_items: recipe must stay published" on public.meal_plan_items
  as restrictive for update to authenticated
  with check (exists (select 1 from public.recipes r where r.id = recipe_id and r.status = 'published'));
create policy "food_diary_entries: recipe must be published" on public.food_diary_entries
  as restrictive for insert to authenticated
  with check (recipe_id is null or exists (
    select 1 from public.recipes r where r.id = recipe_id and r.status = 'published'));

-- Recipes: members read published; editors manage.
grant select, insert, update, delete on public.recipes, public.recipe_ingredients to authenticated;
create policy "recipes: members read published" on public.recipes
  for select to authenticated using (status = 'published' or public.has_role('editor'));
create policy "recipes: editors insert" on public.recipes
  for insert to authenticated with check (public.has_role('editor'));
create policy "recipes: editors update" on public.recipes
  for update to authenticated using (public.has_role('editor')) with check (public.has_role('editor'));
create policy "recipes: editors delete" on public.recipes
  for delete to authenticated using (public.has_role('editor'));

create policy "recipe_ingredients: members read published" on public.recipe_ingredients
  for select to authenticated using (
    public.has_role('editor')
    or exists (select 1 from public.recipes r where r.id = recipe_id and r.status = 'published'));
create policy "recipe_ingredients: editors insert" on public.recipe_ingredients
  for insert to authenticated with check (public.has_role('editor'));
create policy "recipe_ingredients: editors update" on public.recipe_ingredients
  for update to authenticated using (public.has_role('editor')) with check (public.has_role('editor'));
create policy "recipe_ingredients: editors delete" on public.recipe_ingredients
  for delete to authenticated using (public.has_role('editor'));
