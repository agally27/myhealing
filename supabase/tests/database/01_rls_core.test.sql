-- Row Level Security tests for Phase 1 tables.
-- Run with: npm run test:db   (supabase test db)
begin;
create extension if not exists pgtap with schema extensions;

select plan(31);

-- ---------------------------------------------------------------------------
-- Fixtures: two members, one editor, one admin
-- ---------------------------------------------------------------------------
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'alice@test.local', '{"display_name":"Alice"}'),
  ('00000000-0000-0000-0000-00000000000b', 'bob@test.local',   '{"display_name":"Bob"}'),
  ('00000000-0000-0000-0000-00000000000e', 'ed@test.local',    '{}'),
  ('00000000-0000-0000-0000-00000000000f', 'admin@test.local', '{}');

insert into public.user_roles (user_id, role) values
  ('00000000-0000-0000-0000-00000000000e', 'editor'),
  ('00000000-0000-0000-0000-00000000000f', 'admin');

insert into public.daily_checkins (user_id, checkin_date, mood, energy, stress) values
  ('00000000-0000-0000-0000-00000000000a', '2026-12-01', 4, 3, 2);
insert into public.wellness_goals (id, user_id, title, category) values
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', 'Sleep better', 'sleep');

insert into public.audit_log (action) values ('test.fixture');

delete from public.affirmations;
insert into public.affirmations (id, body, status, published_at) values
  ('20000000-0000-0000-0000-000000000001', 'Published one', 'published', now()),
  ('20000000-0000-0000-0000-000000000002', 'Draft one', 'draft', null);

-- ---------------------------------------------------------------------------
-- Bootstrap trigger
-- ---------------------------------------------------------------------------
select is((select display_name from public.profiles where id = '00000000-0000-0000-0000-00000000000a'),
  'Alice', 'new user gets a profile with requested display name');
select is((select count(*)::int from public.user_preferences where user_id = '00000000-0000-0000-0000-00000000000a'),
  1, 'new user gets a preferences row');
select is((select allow_journal or allow_mood or allow_sleep or allow_goals or allow_activity or allow_preferences
           from public.ai_permissions where user_id = '00000000-0000-0000-0000-00000000000a'),
  false, 'AI permissions default to all OFF');

-- helper to impersonate
create or replace function pg_temp.login_as(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
end $$;

-- ---------------------------------------------------------------------------
-- Anonymous visitors see nothing
-- ---------------------------------------------------------------------------
set local role anon;
select throws_ok('select * from public.profiles', '42501', null, 'anon cannot read profiles');
select throws_ok('select * from public.daily_checkins', '42501', null, 'anon cannot read check-ins');
select throws_ok('select * from public.affirmations', '42501', null, 'anon cannot read affirmations');
reset role;

-- ---------------------------------------------------------------------------
-- Bob (member) cannot see or touch Alice's data
-- ---------------------------------------------------------------------------
select pg_temp.login_as('00000000-0000-0000-0000-00000000000b');

select is((select count(*)::int from public.profiles), 1, 'member sees only own profile');
select is((select count(*)::int from public.daily_checkins), 0, 'member cannot read another user''s check-ins');
select is((select count(*)::int from public.wellness_goals), 0, 'member cannot read another user''s goals');
select is((select count(*)::int from public.user_preferences), 1, 'member sees only own preferences');
select is((select count(*)::int from public.ai_permissions), 1, 'member sees only own AI permissions');

select throws_ok(
  $$insert into public.daily_checkins (user_id, checkin_date, mood, energy, stress)
    values ('00000000-0000-0000-0000-00000000000a', '2026-12-02', 1, 1, 5)$$,
  '42501', null, 'member cannot insert a check-in for another user');

update public.wellness_goals set title = 'hacked' where id = '10000000-0000-0000-0000-000000000001';
delete from public.wellness_goals where id = '10000000-0000-0000-0000-000000000001';
update public.profiles set display_name = 'hacked' where id = '00000000-0000-0000-0000-00000000000a';

select throws_ok(
  $$insert into public.user_roles (user_id, role) values ('00000000-0000-0000-0000-00000000000b', 'admin')$$,
  '42501', null, 'member cannot grant themselves admin');
select throws_ok(
  $$insert into public.profiles (id) values (gen_random_uuid())$$,
  '42501', null, 'member cannot create profiles directly');
select is((select count(*)::int from public.audit_log), 0, 'member sees no audit log rows');

-- affirmations: published only, no writes
select is((select count(*)::int from public.affirmations), 1, 'member sees only published affirmations');
select is((select count(*)::int from public.daily_affirmation('2026-12-03')), 1, 'daily_affirmation returns a published row');
select throws_ok(
  $$insert into public.affirmations (body) values ('nope')$$,
  '42501', null, 'member cannot create affirmations');

-- own data works
select lives_ok(
  $$insert into public.daily_checkins (user_id, checkin_date, mood, energy, stress)
    values ('00000000-0000-0000-0000-00000000000b', '2026-12-03', 3, 3, 3)$$,
  'member can insert own check-in');
select throws_ok(
  $$insert into public.daily_checkins (user_id, checkin_date, mood, energy, stress)
    values ('00000000-0000-0000-0000-00000000000b', '2026-12-03', 3, 3, 3)$$,
  '23505', null, 'only one check-in per day');
select throws_ok(
  $$insert into public.daily_checkins (user_id, checkin_date, mood, energy, stress)
    values ('00000000-0000-0000-0000-00000000000b', '2026-12-04', 9, 3, 3)$$,
  '23514', null, 'check-in scores are constrained to 1-5');
select lives_ok(
  $$update public.ai_permissions set allow_mood = true where user_id = '00000000-0000-0000-0000-00000000000b'$$,
  'member can update own AI permissions');
reset role;

-- Alice's data untouched by Bob's attempts
select is((select title from public.wellness_goals where id = '10000000-0000-0000-0000-000000000001'),
  'Sleep better', 'goal not modified or deleted by another member');
select is((select display_name from public.profiles where id = '00000000-0000-0000-0000-00000000000a'),
  'Alice', 'profile not modified by another member');

-- ---------------------------------------------------------------------------
-- Editor manages content but not private data
-- ---------------------------------------------------------------------------
select pg_temp.login_as('00000000-0000-0000-0000-00000000000e');
select is((select count(*)::int from public.affirmations), 2, 'editor sees drafts');
select lives_ok($$insert into public.affirmations (body) values ('Editor draft')$$, 'editor can create affirmations');
select is((select count(*)::int from public.daily_checkins), 0, 'editor cannot read members'' check-ins');
select is((select count(*)::int from public.profiles), 1, 'editor cannot read other profiles');
reset role;

-- ---------------------------------------------------------------------------
-- Admin
-- ---------------------------------------------------------------------------
select pg_temp.login_as('00000000-0000-0000-0000-00000000000f');
select is((select count(*)::int from public.profiles where id in (
    '00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b',
    '00000000-0000-0000-0000-00000000000e', '00000000-0000-0000-0000-00000000000f')),
  4, 'admin can read other members'' profiles');
select is((select count(*)::int from public.daily_checkins), 0, 'admin cannot read members'' private check-ins');
select is((select count(*)::int from public.wellness_goals), 0, 'admin cannot read members'' private goals');
reset role;

select * from finish();
rollback;
