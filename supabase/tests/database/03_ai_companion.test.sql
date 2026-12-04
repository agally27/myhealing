-- Row Level Security and rate-limit tests for Phase 3 (AI companion) tables.
begin;
create extension if not exists pgtap with schema extensions;

select plan(30);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a3', 'alice3@test.local'),
  ('00000000-0000-0000-0000-0000000000b3', 'bob3@test.local'),
  ('00000000-0000-0000-0000-0000000000f3', 'admin3@test.local');
insert into public.user_roles (user_id, role) values ('00000000-0000-0000-0000-0000000000f3', 'admin');

insert into public.activities (id, slug, title, summary, instructions, category, duration_minutes, status, published_at) values
  ('31000000-0000-0000-0000-000000000001', 't3-pub', 'Published', 's', 'i', 'breathing', 5, 'published', now()),
  ('31000000-0000-0000-0000-000000000002', 't3-draft', 'Draft', 's', 'i', 'yoga', 10, 'draft', null);

insert into public.ai_conversations (id, user_id, title) values
  ('71000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000a3', 'Alice chat');
insert into public.ai_messages (conversation_id, user_id, role, content) values
  ('71000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000a3', 'user', 'I feel tired');
insert into public.ai_insights (user_id, kind, period_start, period_end, content, entry_count) values
  ('00000000-0000-0000-0000-0000000000a3', 'journal', '2026-11-20', '2026-12-03', '{}'::jsonb, 3);
insert into public.programmes (id, user_id, title, summary, duration_days) values
  ('72000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000a3', 'Sleep week', 'Better sleep', 7);
insert into public.content_embeddings (content_type, content_id, chunk, model, embedding) values
  ('activity', '31000000-0000-0000-0000-000000000001', 'published chunk', 'test', array_fill(0.1, array[1024])::extensions.vector),
  ('activity', '31000000-0000-0000-0000-000000000002', 'draft chunk', 'test', array_fill(0.1, array[1024])::extensions.vector);

create or replace function pg_temp.login_as(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
end $$;

-- Anonymous
set local role anon;
select throws_ok('select * from public.ai_messages', '42501', null, 'anon cannot read messages');
select throws_ok('select * from public.programmes', '42501', null, 'anon cannot read programmes');
select throws_ok($$select public.claim_ai_request('chat', '{}', 5)$$, '42501', null, 'anon cannot claim AI requests');
reset role;

-- Bob cannot see Alice's AI data
select pg_temp.login_as('00000000-0000-0000-0000-0000000000b3');
select is((select count(*)::int from public.ai_conversations), 0, 'member cannot read another member''s conversations');
select is((select count(*)::int from public.ai_messages), 0, 'member cannot read another member''s messages');
select is((select count(*)::int from public.ai_insights), 0, 'member cannot read another member''s insights');
select is((select count(*)::int from public.programmes), 0, 'member cannot read another member''s programmes');
select throws_ok(
  $$insert into public.ai_messages (conversation_id, user_id, role, content)
    values ('71000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000a3', 'user', 'x')$$,
  '42501', null, 'member cannot write into another member''s conversation');
select throws_ok(
  $$insert into public.ai_messages (conversation_id, user_id, role, content)
    values ('71000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000b3', 'user', 'x')$$,
  '23503', null, 'member cannot attach a message to someone else''s conversation');
select is((select count(*)::int from public.content_embeddings), 1, 'members see embeddings of published content only');
select is((select count(*)::int from public.match_content(array_fill(0.1, array[1024])::extensions.vector, 8)), 1,
  'match_content returns published content only');
select throws_ok($$insert into public.content_embeddings (content_type, content_id, chunk, model, embedding)
  values ('activity', '31000000-0000-0000-0000-000000000001', 'x', 'm', array_fill(0.1, array[1024])::extensions.vector)$$,
  '42501', null, 'members cannot write embeddings');
reset role;

-- Alice: own data, append-only messages, request ledger via functions only
select pg_temp.login_as('00000000-0000-0000-0000-0000000000a3');
select is((select count(*)::int from public.ai_messages), 1, 'member reads own messages');
select throws_ok($$update public.ai_messages set content = 'edited'$$, '42501', null, 'messages cannot be edited');
select lives_ok($$delete from public.ai_conversations where id = '71000000-0000-0000-0000-000000000001'$$,
  'member can delete own conversation');
select is((select count(*)::int from public.ai_messages), 0, 'deleting a conversation removes its messages');
select throws_ok($$insert into public.ai_requests (user_id, kind) values ('00000000-0000-0000-0000-0000000000a3', 'chat')$$,
  '42501', null, 'members cannot write the request ledger directly');
select throws_ok($$insert into public.programme_days (programme_id, user_id, day_number, title, guidance, activity_id)
  values ('72000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000a3', 1, 'Day', 'g', '31000000-0000-0000-0000-000000000002')$$,
  '42501', null, 'programme days cannot reference draft activities');
select lives_ok($$insert into public.programme_days (programme_id, user_id, day_number, title, guidance, activity_id)
  values ('72000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000a3', 1, 'Day', 'g', '31000000-0000-0000-0000-000000000001')$$,
  'programme days can reference published activities');
select throws_ok($$update public.programmes set status = 'active'$$, '23514', null, 'an active programme needs a start date');

-- Rate limiting
select isnt(public.claim_ai_request('chat', array['mood'], 2), null, 'first request is claimed');
select is((select context_scopes from public.ai_requests order by created_at desc limit 1), array['mood'],
  'claimed request records the data scopes used');
select isnt(public.claim_ai_request('insight', '{}', 2), null, 'second request is claimed');
select throws_ok($$select public.claim_ai_request('chat', '{}', 2)$$, 'P0001', 'daily AI limit reached',
  'third request within 24 hours is refused');
select throws_ok($$select public.claim_ai_request('chat', '{}', 0)$$, '22023', null, 'limit must be positive');
select lives_ok($$select public.complete_ai_request((select id from public.ai_requests limit 1), 'completed', 'm', 10, 20)$$,
  'member can complete own request');
select is((select count(*)::int from public.ai_requests where status = 'completed'), 1, 'request marked complete');
reset role;

-- Another member's request cannot be completed by Bob
select pg_temp.login_as('00000000-0000-0000-0000-0000000000b3');
select public.complete_ai_request((select id from public.ai_requests where user_id = '00000000-0000-0000-0000-0000000000a3' and status = 'started' limit 1), 'failed', null, null, null);
reset role;
select is((select count(*)::int from public.ai_requests where user_id = '00000000-0000-0000-0000-0000000000a3' and status = 'failed'), 0,
  'member cannot complete another member''s request');

-- Admin cannot read members' conversations
select pg_temp.login_as('00000000-0000-0000-0000-0000000000f3');
select is((select count(*)::int from public.ai_insights), 0, 'admin cannot read members'' insights');
select is((select count(*)::int from public.ai_requests), 0, 'admin cannot read members'' AI request log');
reset role;

select * from finish();
rollback;
