-- Phase 7: challenges, nature and detox logs, and admin functions.
-- The exit criterion: ordinary members are denied every admin capability.
begin;
create extension if not exists pgtap with schema extensions;

select plan(49);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a7', 'alice7@test.local'),
  ('00000000-0000-0000-0000-0000000000b7', 'bob7@test.local'),
  ('00000000-0000-0000-0000-0000000000e7', 'ed7@test.local'),
  ('00000000-0000-0000-0000-0000000000d7', 'admin7@test.local');
insert into public.user_roles (user_id, role) values
  ('00000000-0000-0000-0000-0000000000e7', 'editor'),
  ('00000000-0000-0000-0000-0000000000d7', 'admin');

create or replace function pg_temp.login_as(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
end $$;

-- Fixtures
insert into public.challenges (id, slug, title, summary, description, theme, duration_days) values
  ('70000000-0000-0000-0000-000000000001', 't7-live', 'Live', 's', 'd', 'nature', 3),
  ('70000000-0000-0000-0000-000000000002', 't7-draft', 'Draft', 's', 'd', 'digital-detox', 3);

-- ---------------------------------------------------------------------------
-- Publishing rules
-- ---------------------------------------------------------------------------
select throws_ok($$update public.challenges set status = 'published', published_at = now() where slug = 't7-live'$$,
  '23514', null, 'a challenge cannot be published without its days');
insert into public.challenge_days (challenge_id, day_number, title, prompt) values
  ('70000000-0000-0000-0000-000000000001', 1, 'One', 'p'),
  ('70000000-0000-0000-0000-000000000001', 2, 'Two', 'p');
select throws_ok($$update public.challenges set status = 'published', published_at = now() where slug = 't7-live'$$,
  '23514', null, 'a challenge cannot be published with a day missing');
select throws_ok($$insert into public.challenge_days (challenge_id, day_number, title, prompt)
  values ('70000000-0000-0000-0000-000000000001', 4, 'Four', 'p')$$,
  '23514', null, 'a day cannot be beyond the challenge length');
insert into public.challenge_days (challenge_id, day_number, title, prompt)
  values ('70000000-0000-0000-0000-000000000001', 3, 'Three', 'p');
select lives_ok($$update public.challenges set status = 'published', published_at = now() where slug = 't7-live'$$,
  'a challenge with every day can be published');
select throws_ok($$delete from public.challenge_days where challenge_id = '70000000-0000-0000-0000-000000000001'
  and day_number = 2$$, '23514', null, 'a published challenge cannot lose a day');
select throws_ok($$update public.challenges set duration_days = 5 where slug = 't7-live'$$,
  '23514', null, 'a published challenge cannot be lengthened without its new days');

-- ---------------------------------------------------------------------------
-- Anonymous
-- ---------------------------------------------------------------------------
set local role anon;
select throws_ok('select * from public.challenges', '42501', null, 'anon cannot read challenges');
select throws_ok('select * from public.nature_sessions', '42501', null, 'anon cannot read nature logs');
select throws_ok($$select * from public.admin_list_members()$$, '42501', null, 'anon cannot list members');
reset role;

-- ---------------------------------------------------------------------------
-- Alice, an ordinary member
-- ---------------------------------------------------------------------------
select pg_temp.login_as('00000000-0000-0000-0000-0000000000a7');
select is((select array_agg(slug) from public.challenges where slug like 't7-%'), array['t7-live'],
  'members see published challenges only');
select is((select count(*)::int from public.challenge_days
  where challenge_id = '70000000-0000-0000-0000-000000000002'), 0, 'members cannot see draft challenge days');

-- Exit criterion: every admin capability is denied to an ordinary member.
select throws_ok($$select * from public.admin_list_members()$$, '42501', null,
  'members cannot list members');
select throws_ok($$select public.admin_set_role('00000000-0000-0000-0000-0000000000a7', 'admin', true)$$,
  '42501', null, 'members cannot make themselves admin');
select throws_ok($$select public.admin_set_role('00000000-0000-0000-0000-0000000000e7', 'editor', false)$$,
  '42501', null, 'members cannot remove someone else''s role');
select throws_ok($$insert into public.user_roles (user_id, role) values ('00000000-0000-0000-0000-0000000000a7', 'admin')$$,
  '42501', null, 'members cannot write roles directly');
select is((select count(*)::int from public.audit_log), 0, 'members cannot read the audit log');
select throws_ok($$insert into public.challenges (slug, title, summary, description, theme, duration_days)
  values ('t7-sneaky', 'x', 's', 'd', 'nature', 3)$$, '42501', null, 'members cannot create challenges');
update public.challenges set title = 'Hacked' where slug = 't7-live';
select is((select title from public.challenges where slug = 't7-live'), 'Live', 'members cannot edit challenges');
select throws_ok($$insert into public.activities (slug, title, summary, instructions, category, duration_minutes)
  values ('t7-sneaky', 'x', 's', 'i', 'nature', 5)$$, '42501', null, 'members cannot create activities');
select throws_ok($$insert into public.articles (slug, title, summary, body, topic)
  values ('t7-sneaky', 'x', 's', 'b', 'sleep')$$, '42501', null, 'members cannot create articles');
select throws_ok($$insert into public.news_sources (name, kind, category, feed_url)
  values ('t7 sneaky', 'rss', 'news', 'https://example.org/f')$$, '42501', null, 'members cannot add news sources');
select throws_ok($$insert into storage.objects (bucket_id, name) values ('studio-audio', 'sleep/sneaky.mp3')$$,
  '42501', null, 'members cannot upload studio audio');
select throws_ok($$select public.replace_challenge_days('70000000-0000-0000-0000-000000000002', '[]')$$,
  '42501', null, 'members cannot use the editor helpers');
select throws_ok($$select public.replace_content_references(null, '61000000-0000-0000-0000-000000000099', '[]')$$,
  '42501', null, 'members cannot replace references');

-- Joining and checking in
select throws_ok($$insert into public.challenge_enrolments (user_id, challenge_id, started_on)
  values ('00000000-0000-0000-0000-0000000000a7', '70000000-0000-0000-0000-000000000002', current_date)$$,
  '42501', null, 'members cannot join a draft challenge');
insert into public.challenge_enrolments (id, user_id, challenge_id, started_on)
  values ('71000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000a7',
          '70000000-0000-0000-0000-000000000001', current_date);
select throws_ok($$insert into public.challenge_enrolments (user_id, challenge_id, started_on)
  values ('00000000-0000-0000-0000-0000000000a7', '70000000-0000-0000-0000-000000000001', current_date)$$,
  '23505', null, 'only one active run of a challenge at a time');
select throws_ok($$insert into public.challenge_checkins (enrolment_id, user_id, day_number, done_on)
  values ('71000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000a7', 4, current_date)$$,
  '23514', null, 'check-ins must fit the challenge');
insert into public.challenge_checkins (enrolment_id, user_id, day_number, done_on) values
  ('71000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000a7', 1, current_date),
  ('71000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000a7', 3, current_date);
select is((select status from public.challenge_enrolments where id = '71000000-0000-0000-0000-000000000001'),
  'active', 'days can be done in any order; a gap resets nothing');
select throws_ok($$update public.challenge_enrolments set completed_at = now()
  where id = '71000000-0000-0000-0000-000000000001'$$, '42501', null, 'members cannot set a completion date');
select throws_ok($$update public.challenge_enrolments set status = 'completed'
  where id = '71000000-0000-0000-0000-000000000001'$$, '42501', null,
  'members cannot mark a challenge complete themselves');
insert into public.challenge_checkins (enrolment_id, user_id, day_number, done_on)
  values ('71000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000a7', 2, current_date);
select is((select status from public.challenge_enrolments where id = '71000000-0000-0000-0000-000000000001'),
  'completed', 'doing every day completes the challenge');
delete from public.challenge_checkins where enrolment_id = '71000000-0000-0000-0000-000000000001' and day_number = 2;
select is((select status from public.challenge_enrolments where id = '71000000-0000-0000-0000-000000000001'),
  'active', 'undoing a day re-opens it');

-- Nature and detox logs count towards progress
insert into public.nature_sessions (id, user_id, occurred_on, minutes, setting)
  values ('72000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000a7', current_date, 30, 'park');
insert into public.detox_sessions (user_id, occurred_on, minutes, kind)
  values ('00000000-0000-0000-0000-0000000000a7', current_date, 120, 'phone-free');
select is((select array_agg(category || ':' || duration_minutes order by category) from public.activity_completions
  where user_id = '00000000-0000-0000-0000-0000000000a7'), array['nature:30', 'relaxation:120'],
  'nature and detox time count towards progress');

-- Bob cannot see or touch Alice's data
select pg_temp.login_as('00000000-0000-0000-0000-0000000000b7');
select is((select count(*)::int from public.challenge_enrolments), 0, 'enrolments are private');
select is((select count(*)::int from public.nature_sessions), 0, 'nature logs are private');
select throws_ok($$insert into public.challenge_checkins (enrolment_id, user_id, day_number, done_on)
  values ('71000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000b7', 2, current_date)$$,
  '23503', null, 'members cannot check in to someone else''s challenge');

-- ---------------------------------------------------------------------------
-- Editor: manages content but is not an admin
-- ---------------------------------------------------------------------------
select pg_temp.login_as('00000000-0000-0000-0000-0000000000e7');
select is((select count(*)::int from public.challenges where slug like 't7-%'), 2, 'editors see draft challenges');
select lives_ok($$select public.replace_challenge_days('70000000-0000-0000-0000-000000000002',
  '[{"day_number":1,"title":"A","prompt":"p"},{"day_number":2,"title":"B","prompt":"p"},{"day_number":3,"title":"C","prompt":"p"}]')$$,
  'editors can write all of a challenge''s days at once');
select lives_ok($$update public.challenges set status = 'published', published_at = now() where slug = 't7-draft'$$,
  'and then publish it');
select throws_ok($$select public.replace_challenge_days('70000000-0000-0000-0000-000000000002',
  '[{"day_number":1,"title":"A","prompt":"p"}]')$$, '23514', null,
  'replacing days cannot leave a published challenge incomplete');
select is((select count(*)::int from public.challenge_days where challenge_id = '70000000-0000-0000-0000-000000000002'),
  3, 'a refused replacement changes nothing');
select lives_ok($$select public.replace_challenge_days('70000000-0000-0000-0000-000000000002',
  '[{"day_number":1,"title":"A2","prompt":"p"},{"day_number":2,"title":"B","prompt":"p"},{"day_number":3,"title":"C","prompt":"p"}]')$$,
  'editing a published challenge''s days in place works');
select throws_ok($$select * from public.admin_list_members()$$, '42501', null, 'editors cannot list members');
select throws_ok($$select public.admin_set_role('00000000-0000-0000-0000-0000000000e7', 'admin', true)$$,
  '42501', null, 'editors cannot promote themselves');

-- ---------------------------------------------------------------------------
-- Admin
-- ---------------------------------------------------------------------------
select pg_temp.login_as('00000000-0000-0000-0000-0000000000d7');
select is((select array_agg(email order by email) from public.admin_list_members('7@test.local')),
  array['admin7@test.local', 'alice7@test.local', 'bob7@test.local', 'ed7@test.local'],
  'admins can search members');
select lives_ok($$select public.admin_set_role('00000000-0000-0000-0000-0000000000b7', 'editor', true)$$,
  'admins can grant a role');
select is((select roles from public.admin_list_members('bob7@')), array['editor']::public.app_role[],
  'the grant shows in the directory');
select throws_ok($$select public.admin_set_role('00000000-0000-0000-0000-0000000000d7', 'admin', false)$$,
  '23514', null, 'admins cannot remove their own admin role');
reset role;
select is((select count(*)::int from public.audit_log where action = 'admin.role_granted'
  and entity_id = '00000000-0000-0000-0000-0000000000b7'), 1, 'role changes are audited');

select * from finish();
rollback;
