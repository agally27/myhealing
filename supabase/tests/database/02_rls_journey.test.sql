-- Row Level Security tests for Phase 2 (personal journey) tables.
begin;
create extension if not exists pgtap with schema extensions;

select plan(38);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'alice2@test.local'),
  ('00000000-0000-0000-0000-0000000000b1', 'bob2@test.local'),
  ('00000000-0000-0000-0000-0000000000e1', 'ed2@test.local'),
  ('00000000-0000-0000-0000-0000000000f1', 'admin2@test.local');
insert into public.user_roles (user_id, role) values
  ('00000000-0000-0000-0000-0000000000e1', 'editor'),
  ('00000000-0000-0000-0000-0000000000f1', 'admin');

insert into public.activities (id, slug, title, summary, instructions, category, duration_minutes, status, published_at) values
  ('30000000-0000-0000-0000-000000000001', 'test-pub', 'Published', 's', 'i', 'breathing', 5, 'published', now()),
  ('30000000-0000-0000-0000-000000000002', 'test-draft', 'Draft', 's', 'i', 'yoga', 10, 'draft', null);

insert into public.journal_entries (id, user_id, entry_date, title, body, is_private) values
  ('40000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000a1', '2026-12-01', 'Alice secret', 'Walking by the river helped', true);
insert into public.journal_tags (id, user_id, name) values
  ('50000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000a1', 'calm');
insert into public.sleep_records (user_id, sleep_date, bed_time, wake_time, quality) values
  ('00000000-0000-0000-0000-0000000000a1', '2026-12-02', '23:00', '07:00', 4);
insert into public.hydration_records (user_id, record_date, glasses) values
  ('00000000-0000-0000-0000-0000000000a1', '2026-12-02', 6);
insert into public.journey_items (id, user_id, activity_id, scheduled_date) values
  ('60000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000a1', '30000000-0000-0000-0000-000000000001', '2026-12-03');

create or replace function pg_temp.login_as(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
end $$;

-- Generated / derived values
select is((select duration_minutes from public.sleep_records where user_id = '00000000-0000-0000-0000-0000000000a1'),
  480, 'sleep duration crosses midnight correctly');
select ok((select search_vector @@ websearch_to_tsquery('english', 'river') from public.journal_entries
           where id = '40000000-0000-0000-0000-000000000001'), 'journal search vector matches body words');

-- Anonymous
set local role anon;
select throws_ok('select * from public.journal_entries', '42501', null, 'anon cannot read journal');
select throws_ok('select * from public.activities', '42501', null, 'anon cannot read activities');
select throws_ok('select * from public.sleep_records', '42501', null, 'anon cannot read sleep');
reset role;

-- Bob cannot see or touch Alice's data
select pg_temp.login_as('00000000-0000-0000-0000-0000000000b1');
select is((select count(*)::int from public.journal_entries), 0, 'member cannot read another member''s journal');
select is((select count(*)::int from public.journal_tags), 0, 'member cannot read another member''s tags');
select is((select count(*)::int from public.sleep_records), 0, 'member cannot read another member''s sleep');
select is((select count(*)::int from public.hydration_records), 0, 'member cannot read another member''s hydration');
select is((select count(*)::int from public.journey_items), 0, 'member cannot read another member''s journey');
select is((select count(*)::int from public.activity_completions), 0, 'member cannot read another member''s completions');
select throws_ok(
  $$insert into public.journal_entries (user_id, entry_date, body) values ('00000000-0000-0000-0000-0000000000a1', '2026-12-03', 'x')$$,
  '42501', null, 'member cannot write a journal entry for someone else');
select throws_ok(
  $$select public.set_journal_entry_tags('40000000-0000-0000-0000-000000000001', array['hacked'])$$,
  'P0002', null, 'member cannot tag another member''s entry');
-- Bob's own entry cannot be linked to Alice's tag (composite FK)
insert into public.journal_entries (id, user_id, entry_date, body) values
  ('40000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-0000000000b1', '2026-12-03', 'Bob note');
select throws_ok(
  $$insert into public.journal_entry_tags (entry_id, tag_id, user_id) values
    ('40000000-0000-0000-0000-000000000002', '50000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000b1')$$,
  '23503', null, 'entry cannot be linked to another member''s tag');
select throws_ok(
  $$insert into public.journal_media (user_id, entry_id, storage_path, mime_type, size_bytes) values
    ('00000000-0000-0000-0000-0000000000b1', '40000000-0000-0000-0000-000000000002',
     '00000000-0000-0000-0000-0000000000a1/40000000-0000-0000-0000-000000000002/x.jpg', 'image/jpeg', 100)$$,
  '23514', null, 'media path must sit under the owner''s folder');
select throws_ok(
  $$insert into public.journal_media (user_id, entry_id, storage_path, mime_type, size_bytes) values
    ('00000000-0000-0000-0000-0000000000b1', '40000000-0000-0000-0000-000000000002',
     '00000000-0000-0000-0000-0000000000b1/40000000-0000-0000-0000-000000000002/x.gif', 'image/gif', 100)$$,
  '23514', null, 'only jpeg/png/webp media allowed');

update public.journal_entries set body = 'hacked' where id = '40000000-0000-0000-0000-000000000001';
delete from public.journal_entries where id = '40000000-0000-0000-0000-000000000001';
update public.journey_items set status = 'skipped' where id = '60000000-0000-0000-0000-000000000001';

-- Activities: published only
select is((select count(*)::int from public.activities where slug like 'test-%'), 1, 'member sees only published activities');
select throws_ok(
  $$insert into public.activities (slug, title, summary, instructions, category, duration_minutes) values ('x', 'x', 'x', 'x', 'yoga', 5)$$,
  '42501', null, 'member cannot create activities');
select throws_ok(
  $$insert into public.journey_items (user_id, activity_id, scheduled_date) values
    ('00000000-0000-0000-0000-0000000000b1', '30000000-0000-0000-0000-000000000002', '2026-12-03')$$,
  '42501', null, 'member cannot plan a draft activity');

-- Own data works
select lives_ok(
  $$select public.set_journal_entry_tags('40000000-0000-0000-0000-000000000002', array[' Calm ', 'calm', 'Gratitude'])$$,
  'member can tag own entry');
select is((select array_agg(t.name order by t.name) from public.journal_entry_tags et join public.journal_tags t on t.id = et.tag_id
           where et.entry_id = '40000000-0000-0000-0000-000000000002'),
  array['calm', 'gratitude'], 'tags are normalised and de-duplicated');
select throws_ok(
  $$select public.set_journal_entry_tags('40000000-0000-0000-0000-000000000002',
    array['a','b','c','d','e','f','g','h','i','j','k'])$$,
  '22023', null, 'at most 10 tags per entry');
select lives_ok(
  $$insert into public.journey_items (id, user_id, activity_id, scheduled_date) values
    ('60000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-0000000000b1', '30000000-0000-0000-0000-000000000001', '2026-12-03')$$,
  'member can plan a published activity');
select throws_ok(
  $$update public.journey_items set activity_id = '30000000-0000-0000-0000-000000000002' where id = '60000000-0000-0000-0000-000000000002'$$,
  '42501', null, 'journey item activity cannot be swapped');
update public.journey_items set status = 'completed', completed_at = now() where id = '60000000-0000-0000-0000-000000000002';
select is((select count(*)::int from public.activity_completions), 1, 'completing an item records a completion');
select throws_ok(
  $$insert into public.activity_completions (user_id, category, completed_on) values ('00000000-0000-0000-0000-0000000000b1', 'yoga', '2026-12-03')$$,
  '42501', null, 'member cannot write completions directly');
update public.journey_items set status = 'planned', completed_at = null where id = '60000000-0000-0000-0000-000000000002';
select is((select count(*)::int from public.activity_completions), 0, 'un-completing removes the completion');
select throws_ok(
  $$insert into public.sleep_records (user_id, sleep_date, bed_time, wake_time, quality) values
    ('00000000-0000-0000-0000-0000000000b1', '2026-12-03', '23:00', '07:00', 7)$$,
  '23514', null, 'sleep quality constrained to 1-5');
select throws_ok(
  $$insert into public.hydration_records (user_id, record_date, glasses) values ('00000000-0000-0000-0000-0000000000b1', '2026-12-03', 31)$$,
  '23514', null, 'hydration constrained to 0-30');

-- Storage: own folder only
select lives_ok(
  $$insert into storage.objects (bucket_id, name, owner_id) values
    ('journal-media', '00000000-0000-0000-0000-0000000000b1/40000000-0000-0000-0000-000000000002/a.jpg', '00000000-0000-0000-0000-0000000000b1')$$,
  'member can upload into own folder');
select throws_ok(
  $$insert into storage.objects (bucket_id, name, owner_id) values
    ('journal-media', '00000000-0000-0000-0000-0000000000a1/40000000-0000-0000-0000-000000000001/a.jpg', '00000000-0000-0000-0000-0000000000b1')$$,
  '42501', null, 'member cannot upload into another member''s folder');
reset role;

-- Alice's data untouched
select is((select body from public.journal_entries where id = '40000000-0000-0000-0000-000000000001'),
  'Walking by the river helped', 'journal entry not modified or deleted by another member');
select is((select status from public.journey_items where id = '60000000-0000-0000-0000-000000000001'),
  'planned', 'journey item not modified by another member');
insert into storage.objects (bucket_id, name, owner_id) values
  ('journal-media', '00000000-0000-0000-0000-0000000000a1/40000000-0000-0000-0000-000000000001/secret.jpg', '00000000-0000-0000-0000-0000000000a1');
select pg_temp.login_as('00000000-0000-0000-0000-0000000000b1');
select is((select count(*)::int from storage.objects where bucket_id = 'journal-media'
           and name like '00000000-0000-0000-0000-0000000000a1/%'), 0, 'member cannot list another member''s media');
reset role;

-- Editor and admin: content yes, private data no
select pg_temp.login_as('00000000-0000-0000-0000-0000000000e1');
select is((select count(*)::int from public.activities where slug like 'test-%'), 2, 'editor sees draft activities');
select is((select count(*)::int from public.journal_entries), 0, 'editor cannot read journals');
reset role;
select pg_temp.login_as('00000000-0000-0000-0000-0000000000f1');
select is((select count(*)::int from public.journal_entries), 0, 'admin cannot read journals');
select is((select count(*)::int from public.sleep_records), 0, 'admin cannot read sleep records');
reset role;

select * from finish();
rollback;
