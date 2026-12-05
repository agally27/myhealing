-- RLS, allergen and allergy-guard tests for Phase 5 (nutrition).
begin;
create extension if not exists pgtap with schema extensions;

select plan(28);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a5', 'alice5@test.local'),
  ('00000000-0000-0000-0000-0000000000b5', 'bob5@test.local'),
  ('00000000-0000-0000-0000-0000000000e5', 'ed5@test.local');
insert into public.user_roles (user_id, role) values ('00000000-0000-0000-0000-0000000000e5', 'editor');
-- Alice is allergic to peanuts and (a custom allergy) kiwi.
update public.user_preferences set allergies = array['peanuts', 'kiwi']
  where user_id = '00000000-0000-0000-0000-0000000000a5';

insert into public.recipes (id, slug, title, summary, method, meal_types, suitable_for, allergens_reviewed, status, published_at) values
  ('50000000-0000-0000-0000-000000000001', 't5-satay', 'Satay noodles', 's', 'm', array['dinner'], '{}', true, 'published', now()),
  ('50000000-0000-0000-0000-000000000002', 't5-fruit', 'Fruit salad', 's', 'm', array['snack'], array['vegan'], true, 'published', now()),
  ('50000000-0000-0000-0000-000000000003', 't5-soup', 'Tomato soup', 's', 'm', array['lunch'], array['vegan'], true, 'published', now()),
  ('50000000-0000-0000-0000-000000000004', 't5-draft', 'Draft stew', 's', 'm', array['dinner'], '{}', false, 'draft', null);
insert into public.recipe_ingredients (recipe_id, name, allergens) values
  ('50000000-0000-0000-0000-000000000001', 'peanut butter', array['peanuts']),
  ('50000000-0000-0000-0000-000000000002', 'Kiwi fruit', '{}'),
  ('50000000-0000-0000-0000-000000000003', 'tomatoes', '{}'),
  ('50000000-0000-0000-0000-000000000004', 'beef', '{}');

create or replace function pg_temp.login_as(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
end $$;

-- Recipe integrity (as the table owner)
select is((select allergens from public.recipes where slug = 't5-satay'), array['peanuts'],
  'a recipe declares its ingredients'' allergens');
update public.recipes set allergens = '{}' where slug = 't5-satay';
select is((select allergens from public.recipes where slug = 't5-satay'), array['peanuts'],
  'an ingredient''s allergen cannot be removed from its recipe');
select throws_ok($$insert into public.recipe_ingredients (recipe_id, name, allergens)
  values ('50000000-0000-0000-0000-000000000003', 'cream', array['milk'])$$, '23514', null,
  'a vegan recipe cannot gain a milk ingredient');
select throws_ok($$insert into public.recipes (slug, title, summary, method, meal_types, suitable_for, allergens)
  values ('t5-bad', 'Bad', 's', 'm', array['lunch'], array['gluten-free'], array['gluten'])$$, '23514', null,
  'a gluten-free label cannot contradict a gluten allergen');
select throws_ok($$insert into public.recipes (slug, title, summary, method, meal_types, allergens)
  values ('t5-bad2', 'Bad', 's', 'm', array['lunch'], array['nuts'])$$, '23514', null,
  'only the 14 UK allergens can be declared');
select throws_ok($$update public.recipes set status = 'published', published_at = now() where slug = 't5-draft'$$,
  '23514', null, 'a recipe cannot be published before its allergens are reviewed');

-- Anonymous
set local role anon;
select throws_ok('select * from public.recipes', '42501', null, 'anon cannot read recipes');
select throws_ok('select * from public.food_diary_entries', '42501', null, 'anon cannot read diaries');
reset role;

-- Alice
select pg_temp.login_as('00000000-0000-0000-0000-0000000000a5');
select is((select count(*)::int from public.recipes where slug like 't5-%'), 3, 'members see published recipes only');
select is((select count(*)::int from public.recipe_ingredients i join public.recipes r on r.id = i.recipe_id
           where r.slug like 't5-%'), 3, 'members see ingredients of published recipes only');
select throws_ok($$insert into public.recipes (slug, title, summary, method, meal_types)
  values ('t5-x', 'x', 'x', 'x', array['lunch'])$$, '42501', null, 'members cannot add recipes');
update public.recipe_ingredients set allergens = '{}';
select is((select count(*)::int from public.recipe_ingredients where 'peanuts' = any (allergens)
           and recipe_id = '50000000-0000-0000-0000-000000000001'), 1, 'members cannot change ingredients');

insert into public.meal_plans (id, user_id, week_start)
  values ('51000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000a5', '2026-12-07');
select throws_ok($$insert into public.meal_plans (user_id, week_start)
  values ('00000000-0000-0000-0000-0000000000a5', '2026-12-08')$$, '23514', null, 'weeks start on a Monday');
select lives_ok($$insert into public.meal_plan_items (plan_id, user_id, plan_date, meal, recipe_id)
  values ('51000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000a5', '2026-12-07', 'lunch',
          '50000000-0000-0000-0000-000000000003')$$, 'a safe recipe can be planned');
select throws_ok($$insert into public.meal_plan_items (plan_id, user_id, plan_date, meal, recipe_id)
  values ('51000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000a5', '2026-12-07', 'dinner',
          '50000000-0000-0000-0000-000000000001')$$, '23514', 'meal_plan_allergy_conflict',
  'a recipe with a declared allergen the member has is refused');
select throws_ok($$insert into public.meal_plan_items (plan_id, user_id, plan_date, meal, recipe_id)
  values ('51000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000a5', '2026-12-08', 'snack',
          '50000000-0000-0000-0000-000000000002')$$, '23514', 'meal_plan_allergy_conflict',
  'a recipe naming a custom allergy in its ingredients is refused');
select throws_ok($$update public.meal_plan_items set recipe_id = '50000000-0000-0000-0000-000000000001'$$,
  '23514', 'meal_plan_allergy_conflict', 'swapping in a conflicting recipe is refused');
select throws_ok($$insert into public.meal_plan_items (plan_id, user_id, plan_date, meal, recipe_id)
  values ('51000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000a5', '2026-12-20', 'lunch',
          '50000000-0000-0000-0000-000000000003')$$, '23514', 'meal_plan_date_outside_week',
  'items must fall inside the plan''s week');
select throws_ok($$insert into public.meal_plan_items (plan_id, user_id, plan_date, meal, recipe_id)
  values ('51000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000a5', '2026-12-09', 'dinner',
          '50000000-0000-0000-0000-000000000004')$$, '42501', null, 'unpublished recipes cannot be planned');

insert into public.food_diary_entries (user_id, entry_date, meal, description, energy_after)
  values ('00000000-0000-0000-0000-0000000000a5', '2026-12-07', 'lunch', 'Soup and bread', 4);
insert into public.shopping_lists (id, user_id, title)
  values ('52000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000a5', 'This week');
insert into public.shopping_list_items (list_id, user_id, name) values
  ('52000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000a5', 'tomatoes');
insert into public.favourites (user_id, content_type, content_id)
  values ('00000000-0000-0000-0000-0000000000a5', 'recipe', '50000000-0000-0000-0000-000000000003');
select is((select count(*)::int from public.favourites where content_type = 'recipe'), 1, 'recipes can be saved');
reset role;

-- Bob sees none of Alice's data and can't write into it.
select pg_temp.login_as('00000000-0000-0000-0000-0000000000b5');
select is((select count(*)::int from public.food_diary_entries), 0, 'diaries are private');
select is((select count(*)::int from public.meal_plan_items), 0, 'meal plans are private');
select is((select count(*)::int from public.shopping_list_items), 0, 'shopping lists are private');
select throws_ok($$insert into public.shopping_list_items (list_id, user_id, name)
  values ('52000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000b5', 'x')$$, '23503', null,
  'a member cannot add to another member''s list');
-- Bob has no allergies, so the satay is fine for him.
insert into public.meal_plans (id, user_id, week_start)
  values ('51000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-0000000000b5', '2026-12-07');
select lives_ok($$insert into public.meal_plan_items (plan_id, user_id, plan_date, meal, recipe_id)
  values ('51000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-0000000000b5', '2026-12-07', 'dinner',
          '50000000-0000-0000-0000-000000000001')$$, 'members without that allergy can plan it');
reset role;

-- Editor
select pg_temp.login_as('00000000-0000-0000-0000-0000000000e5');
select is((select count(*)::int from public.recipes where slug like 't5-%'), 4, 'editors see drafts');
select lives_ok($$update public.recipes set allergens_reviewed = true, status = 'published', published_at = now()
  where slug = 't5-draft'$$, 'editors can publish a reviewed recipe');
reset role;

-- Account deletion removes everything personal.
delete from auth.users where id = '00000000-0000-0000-0000-0000000000a5';
select is((select count(*)::int from public.food_diary_entries) + (select count(*)::int from public.meal_plans
           where user_id = '00000000-0000-0000-0000-0000000000a5') + (select count(*)::int from public.shopping_lists
           where user_id = '00000000-0000-0000-0000-0000000000a5'), 0, 'account deletion removes nutrition data');

select * from finish();
rollback;
