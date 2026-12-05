-- RLS and publishing-rule tests for Phase 6 (discovery).
begin;
create extension if not exists pgtap with schema extensions;

select plan(30);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a6', 'alice6@test.local'),
  ('00000000-0000-0000-0000-0000000000b6', 'bob6@test.local'),
  ('00000000-0000-0000-0000-0000000000e6', 'ed6@test.local');
insert into public.user_roles (user_id, role) values ('00000000-0000-0000-0000-0000000000e6', 'editor');

create or replace function pg_temp.login_as(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
end $$;

-- Fixtures (as the table owner)
insert into public.articles (id, slug, title, summary, body, topic, evidence_level) values
  ('60000000-0000-0000-0000-000000000001', 't6-claims', 'Claims', 's', 'b', 'sleep', 'moderate'),
  ('60000000-0000-0000-0000-000000000002', 't6-story', 'Story', 's', 'b', 'lived-experience', null),
  ('60000000-0000-0000-0000-000000000003', 't6-draft', 'Draft', 's', 'b', 'mind', 'strong');
insert into public.natural_therapies (id, slug, name, summary, overview, evidence_level, evidence_summary, safety) values
  ('61000000-0000-0000-0000-000000000001', 't6-therapy', 'Therapy', 's', 'o', 'emerging', 'e', 'safe');
insert into public.news_sources (id, name, kind, category, feed_url, enabled) values
  ('62000000-0000-0000-0000-000000000001', 't6 approved', 'rss', 'news', 'https://example.org/feed', true),
  ('62000000-0000-0000-0000-000000000002', 't6 proposed', 'rss', 'news', 'https://example.org/other', false);
insert into public.news_items (source_id, guid, title, url, published_at, kind, status) values
  ('62000000-0000-0000-0000-000000000001', 'g1', 'Published item', 'https://example.org/1', now(), 'news', 'published'),
  ('62000000-0000-0000-0000-000000000001', 'g2', 'Draft item', 'https://example.org/2', now(), 'news', 'draft');
insert into public.podcasts (id, provider, external_id, title, external_url, status, published_at) values
  ('63000000-0000-0000-0000-000000000001', 'apple', 't6-1', 'Live show', 'https://podcasts.apple.com/x', 'published', now()),
  ('63000000-0000-0000-0000-000000000002', 'apple', 't6-2', 'Draft show', 'https://podcasts.apple.com/y', 'draft', null);
insert into public.podcast_episodes (podcast_id, external_id, title, external_url) values
  ('63000000-0000-0000-0000-000000000001', 'e1', 'Live episode', 'https://podcasts.apple.com/x?i=1'),
  ('63000000-0000-0000-0000-000000000002', 'e2', 'Hidden episode', 'https://podcasts.apple.com/y?i=2');
insert into public.affirmations (id, body, status, published_at) values
  ('64000000-0000-0000-0000-000000000001', 'I am enough.', 'published', now()),
  ('64000000-0000-0000-0000-000000000002', 'Draft words.', 'draft', null);

-- Publishing rules
select throws_ok($$update public.articles set status = 'published', published_at = now() where slug = 't6-claims'$$,
  '23514', null, 'an article cannot be published without a named reviewer');
select throws_ok($$update public.articles set status = 'published', published_at = now(),
  reviewed_by = 'Dr Test', reviewed_at = current_date where slug = 't6-claims'$$,
  '23514', null, 'an article with an evidence level needs a reference before publishing');
insert into public.content_references (article_id, citation, url)
  values ('60000000-0000-0000-0000-000000000001', 'A source', 'https://example.org/source');
select lives_ok($$update public.articles set status = 'published', published_at = now(),
  reviewed_by = 'Dr Test', reviewed_at = current_date where slug = 't6-claims'$$,
  'a reviewed, referenced article can be published');
select lives_ok($$update public.articles set status = 'published', published_at = now(),
  reviewed_by = 'Editor', reviewed_at = current_date where slug = 't6-story'$$,
  'a lived-experience piece with no health claims needs no reference');
select throws_ok($$delete from public.content_references where article_id = '60000000-0000-0000-0000-000000000001'$$,
  '23514', null, 'a published article cannot lose its last reference');
select throws_ok($$update public.natural_therapies set status = 'published', published_at = now(),
  reviewed_by = 'Dr Test', reviewed_at = current_date where slug = 't6-therapy'$$,
  '23514', null, 'a therapy needs a reference before publishing');
insert into public.content_references (therapy_id, citation)
  values ('61000000-0000-0000-0000-000000000001', 'A guideline');
select lives_ok($$update public.natural_therapies set status = 'published', published_at = now(),
  reviewed_by = 'Dr Test', reviewed_at = current_date where slug = 't6-therapy'$$,
  'a reviewed, referenced therapy can be published');
select throws_ok($$insert into public.content_references (article_id, therapy_id, citation)
  values ('60000000-0000-0000-0000-000000000003', '61000000-0000-0000-0000-000000000001', 'x')$$,
  '23514', null, 'a reference belongs to exactly one item');
select throws_ok($$insert into public.content_references (article_id, citation, url)
  values ('60000000-0000-0000-0000-000000000003', 'x', 'javascript:alert(1)')$$,
  '23514', null, 'reference links must be https');
select throws_ok($$insert into public.news_items (source_id, guid, title, url, published_at, kind)
  values ('62000000-0000-0000-0000-000000000001', 'g3', 'x', 'https://example.org/3', now(), 'research')$$,
  '23514', null, 'a research item must say what kind of study it is');
select throws_ok($$insert into public.news_items (source_id, guid, title, url, published_at, kind)
  values ('62000000-0000-0000-0000-000000000001', 'g1', 'dupe', 'https://example.org/1', now(), 'news')$$,
  '23505', null, 'the same feed item cannot be stored twice');
select is((select enabled from public.news_sources where name = 'NIHR Evidence'), false,
  'proposed seed sources are not fetched until approved');

-- Anonymous
set local role anon;
select throws_ok('select * from public.articles', '42501', null, 'anon cannot read articles');
select throws_ok('select * from public.news_items', '42501', null, 'anon cannot read news');
select throws_ok('select * from public.user_affirmations', '42501', null, 'anon cannot read affirmations');
reset role;

-- Alice (member)
select pg_temp.login_as('00000000-0000-0000-0000-0000000000a6');
select is((select count(*)::int from public.articles where slug like 't6-%'), 2, 'members see published articles only');
select is((select count(*)::int from public.content_references where article_id in
  ('60000000-0000-0000-0000-000000000001', '60000000-0000-0000-0000-000000000003')), 1,
  'members see references of published articles only');
select is((select count(*)::int from public.news_items where guid like 'g%'
  and source_id = '62000000-0000-0000-0000-000000000001'), 1, 'members see published news only');
select is((select array_agg(name order by name) from public.news_sources where name like 't6%'),
  array['t6 approved'], 'members see approved sources only');
select is((select array_agg(title) from public.podcast_episodes where external_id in ('e1', 'e2')),
  array['Live episode'], 'members see episodes of published podcasts only');
select throws_ok($$insert into public.podcasts (provider, external_id, title, external_url)
  values ('apple', 'sneaky', 'Sneaky', 'https://podcasts.apple.com/z')$$, '42501', null,
  'members cannot add podcasts');
update public.articles set title = 'Hacked' where slug = 't6-claims';
select is((select title from public.articles where slug = 't6-claims'), 'Claims', 'members cannot edit articles');

insert into public.user_affirmations (user_id, affirmation_id)
  values ('00000000-0000-0000-0000-0000000000a6', '64000000-0000-0000-0000-000000000001');
insert into public.user_affirmations (user_id, body) values ('00000000-0000-0000-0000-0000000000a6', 'I can rest.');
select throws_ok($$insert into public.user_affirmations (user_id, affirmation_id)
  values ('00000000-0000-0000-0000-0000000000a6', '64000000-0000-0000-0000-000000000002')$$, '42501', null,
  'members cannot save an unpublished affirmation');
select throws_ok($$insert into public.user_affirmations (user_id, body)
  values ('00000000-0000-0000-0000-0000000000b6', 'Planted')$$, '42501', null,
  'members cannot write affirmations into another account');
select lives_ok($$insert into public.favourites (user_id, content_type, content_id)
  values ('00000000-0000-0000-0000-0000000000a6', 'article', '60000000-0000-0000-0000-000000000001')$$,
  'members can save articles');

-- Bob cannot see Alice's affirmations
select pg_temp.login_as('00000000-0000-0000-0000-0000000000b6');
select is((select count(*)::int from public.user_affirmations), 0, 'affirmations are private to their owner');

-- Editor
select pg_temp.login_as('00000000-0000-0000-0000-0000000000e6');
select is((select count(*)::int from public.podcasts where external_id like 't6-%'), 2, 'editors see draft podcasts');
select lives_ok($$update public.news_sources set enabled = true where name = 't6 proposed'$$,
  'editors can approve sources');
reset role;

-- Account deletion removes personal data
delete from auth.users where id = '00000000-0000-0000-0000-0000000000a6';
select is((select count(*)::int from public.user_affirmations
  where user_id = '00000000-0000-0000-0000-0000000000a6'), 0, 'account deletion removes saved affirmations');

-- Deleting a published article cascades its references
delete from public.articles where slug = 't6-claims';
select is((select count(*)::int from public.content_references
  where article_id = '60000000-0000-0000-0000-000000000001'), 0, 'deleting an article removes its references');

select * from finish();
rollback;
