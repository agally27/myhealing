-- RLS and trigger tests for Phase 4 (studios).
begin;
create extension if not exists pgtap with schema extensions;

select plan(20);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a4', 'alice4@test.local'),
  ('00000000-0000-0000-0000-0000000000b4', 'bob4@test.local'),
  ('00000000-0000-0000-0000-0000000000e4', 'ed4@test.local');
insert into public.user_roles (user_id, role) values ('00000000-0000-0000-0000-0000000000e4', 'editor');

insert into public.audio_tracks (slug, title, description, studio, duration_seconds, storage_path, mime_type, status, published_at) values
  ('t4-published', 'Published', 'd', 'sleep', 600, 'sleep/published.mp3', 'audio/mpeg', 'published', now()),
  ('t4-draft', 'Draft', 'd', 'sound', 600, 'sound/draft.mp3', 'audio/mpeg', 'draft', null);
insert into storage.objects (bucket_id, name) values
  ('studio-audio', 'sleep/published.mp3'),
  ('studio-audio', 'sound/draft.mp3');

create or replace function pg_temp.login_as(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
end $$;

-- Anonymous
set local role anon;
select throws_ok('select * from public.practice_sessions', '42501', null, 'anon cannot read practice sessions');
select throws_ok('select * from public.audio_tracks', '42501', null, 'anon cannot read audio tracks');
reset role;

-- Alice practises
select pg_temp.login_as('00000000-0000-0000-0000-0000000000a4');
select lives_ok($$insert into public.practice_sessions (id, user_id, studio, practice, planned_seconds, completed_seconds, session_date)
  values ('80000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000a4', 'meditation', 'timer', 600, 590, '2026-12-05')$$,
  'member can record a practice session');
select is((select category || ':' || duration_minutes from public.activity_completions
           where practice_session_id = '80000000-0000-0000-0000-000000000001'),
  'meditation:10', 'a finished session counts as a completion, rounded to minutes');
insert into public.practice_sessions (user_id, studio, practice, completed_seconds, session_date)
  values ('00000000-0000-0000-0000-0000000000a4', 'breathing', 'box', 30, '2026-12-05');
select is((select count(*)::int from public.activity_completions where category = 'breathing'), 0,
  'under a minute is not counted');
insert into public.practice_sessions (user_id, studio, practice, completed_seconds, session_date)
  values ('00000000-0000-0000-0000-0000000000a4', 'sleep', 'wind-down', 900, '2026-12-05');
select is((select count(*)::int from public.activity_completions where category = 'relaxation'), 1,
  'sleep practice counts as relaxation');
select throws_ok($$update public.practice_sessions set completed_seconds = 6000$$, '42501', null,
  'practice sessions cannot be edited');
select throws_ok($$insert into public.practice_sessions (user_id, studio, practice, completed_seconds, session_date)
  values ('00000000-0000-0000-0000-0000000000a4', 'meditation', 'x', 999999, '2026-12-05')$$, '23514', null,
  'implausible durations are rejected');
select is((select count(*)::int from public.audio_tracks), 1, 'members see published tracks only');
select is((select count(*)::int from storage.objects where bucket_id = 'studio-audio' and name in ('sleep/published.mp3', 'sound/draft.mp3')), 1,
  'members can read only published audio files');
select throws_ok($$insert into public.audio_tracks (slug, title, description, studio, duration_seconds, storage_path, mime_type)
  values ('x', 'x', 'x', 'sound', 1, 'sound/x.mp3', 'audio/mpeg')$$, '42501', null, 'members cannot add audio tracks');
select throws_ok($$insert into storage.objects (bucket_id, name) values ('studio-audio', 'sound/upload.mp3')$$, '42501', null,
  'members cannot upload studio audio');
reset role;

-- Bob cannot see or write Alice's sessions
select pg_temp.login_as('00000000-0000-0000-0000-0000000000b4');
select is((select count(*)::int from public.practice_sessions), 0, 'member cannot read another member''s sessions');
select is((select count(*)::int from public.activity_completions), 0, 'member cannot read another member''s completions');
select throws_ok($$insert into public.practice_sessions (user_id, studio, practice, completed_seconds, session_date)
  values ('00000000-0000-0000-0000-0000000000a4', 'yoga', 'x', 600, '2026-12-05')$$, '42501', null,
  'member cannot record a session for someone else');
select lives_ok($$delete from public.practice_sessions$$, 'delete by another member runs');
reset role;
select is((select count(*)::int from public.practice_sessions where user_id = '00000000-0000-0000-0000-0000000000a4'), 3,
  'but removes none of Alice''s sessions');

-- Deleting a session removes its completion
select pg_temp.login_as('00000000-0000-0000-0000-0000000000a4');
delete from public.practice_sessions where id = '80000000-0000-0000-0000-000000000001';
select is((select count(*)::int from public.activity_completions where category = 'meditation'), 0,
  'deleting a session removes its completion');
reset role;

-- Editors manage drafts
select pg_temp.login_as('00000000-0000-0000-0000-0000000000e4');
select is((select count(*)::int from public.audio_tracks where slug like 't4-%'), 2, 'editors see draft tracks');
select is((select count(*)::int from storage.objects where bucket_id = 'studio-audio' and name in ('sleep/published.mp3', 'sound/draft.mp3')), 2, 'editors see all audio files');
reset role;

select * from finish();
rollback;
