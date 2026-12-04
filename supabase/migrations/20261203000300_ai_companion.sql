-- =============================================================================
-- myhealing — Phase 3: AI companion
--   conversations + messages, an AI request ledger (rate limits + a record of
--   which consented data each request used), saved insights, AI-generated
--   programmes, and pgvector embeddings of published content for grounding.
-- =============================================================================

create extension if not exists vector with schema extensions;

-- ---------------------------------------------------------------------------
-- Companion conversations
-- ---------------------------------------------------------------------------
create table public.ai_conversations (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  title      text not null default 'New conversation' check (char_length(title) between 1 and 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);

create index ai_conversations_user_idx on public.ai_conversations (user_id, updated_at desc);

create trigger ai_conversations_set_updated_at
  before update on public.ai_conversations
  for each row execute function public.set_updated_at();

create table public.ai_messages (
  id              uuid primary key default gen_random_uuid(),
  conversation_id uuid not null,
  user_id         uuid not null references auth.users (id) on delete cascade,
  role            text not null check (role in ('user', 'assistant')),
  content         text not null check (char_length(content) between 1 and 40000),
  -- Which consented data categories were shared for this reply (assistant rows).
  context_scopes  text[] not null default '{}',
  -- The member's message suggested they may be at risk; support was shown.
  flagged_support boolean not null default false,
  created_at      timestamptz not null default now(),
  foreign key (conversation_id, user_id) references public.ai_conversations (id, user_id) on delete cascade
);

create index ai_messages_conversation_idx on public.ai_messages (conversation_id, created_at);

-- ---------------------------------------------------------------------------
-- AI request ledger: one row per call to the model. Members can read their
-- own rows (transparency) but never write them directly.
-- ---------------------------------------------------------------------------
create table public.ai_requests (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users (id) on delete cascade,
  kind          text not null check (kind in ('chat', 'insight', 'recommendation', 'programme')),
  status        text not null default 'started' check (status in ('started', 'completed', 'failed', 'refused')),
  context_scopes text[] not null default '{}',
  model         text,
  input_tokens  integer,
  output_tokens integer,
  created_at    timestamptz not null default now(),
  completed_at  timestamptz
);

create index ai_requests_user_time_idx on public.ai_requests (user_id, created_at desc);

/**
 * Atomically check the member's rolling 24-hour allowance and record a new
 * request. Serialised per member so concurrent calls can't exceed the limit.
 */
create or replace function public.claim_ai_request(p_kind text, p_scopes text[], p_daily_limit integer)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  used integer;
  new_id uuid;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  if p_daily_limit is null or p_daily_limit < 1 or p_daily_limit > 1000 then
    raise exception 'invalid limit' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('ai_requests:' || uid::text, 0));
  select count(*) into used from public.ai_requests
    where user_id = uid and created_at > now() - interval '24 hours';
  if used >= p_daily_limit then
    raise exception 'daily AI limit reached' using errcode = 'P0001', hint = 'ai_rate_limited';
  end if;
  insert into public.ai_requests (user_id, kind, context_scopes)
    values (uid, p_kind, coalesce(p_scopes, '{}'))
    returning id into new_id;
  return new_id;
end;
$$;

/** Record the outcome of a request the caller owns. */
create or replace function public.complete_ai_request(
  p_id uuid, p_status text, p_model text, p_input_tokens integer, p_output_tokens integer
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_status not in ('completed', 'failed', 'refused') then
    raise exception 'invalid status' using errcode = '22023';
  end if;
  update public.ai_requests
     set status = p_status, model = p_model, input_tokens = p_input_tokens,
         output_tokens = p_output_tokens, completed_at = now()
   where id = p_id and user_id = (select auth.uid()) and status = 'started';
end;
$$;

revoke all on function public.claim_ai_request(text, text[], integer) from public, anon;
revoke all on function public.complete_ai_request(uuid, text, text, integer, integer) from public, anon;
grant execute on function public.claim_ai_request(text, text[], integer) to authenticated;
grant execute on function public.complete_ai_request(uuid, text, text, integer, integer) to authenticated;

-- ---------------------------------------------------------------------------
-- Saved insights (journal reflections)
-- ---------------------------------------------------------------------------
create table public.ai_insights (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade,
  kind         text not null check (kind in ('journal')),
  period_start date not null,
  period_end   date not null,
  content      jsonb not null,
  entry_count  integer not null check (entry_count >= 0),
  created_at   timestamptz not null default now(),
  check (period_end >= period_start)
);

create index ai_insights_user_idx on public.ai_insights (user_id, kind, created_at desc);

-- ---------------------------------------------------------------------------
-- Programmes (multi-day journeys, AI-generated or manual)
-- ---------------------------------------------------------------------------
create table public.programmes (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users (id) on delete cascade,
  title         text not null check (char_length(title) between 1 and 120),
  summary       text not null check (char_length(summary) between 1 and 600),
  focus         text check (char_length(focus) <= 200),
  duration_days smallint not null check (duration_days in (7, 14, 30)),
  status        text not null default 'draft' check (status in ('draft', 'active', 'completed', 'archived')),
  source        text not null default 'ai' check (source in ('ai', 'manual')),
  start_date    date,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (id, user_id),
  check (status = 'draft' or start_date is not null)
);

create index programmes_user_idx on public.programmes (user_id, status, created_at desc);

create trigger programmes_set_updated_at
  before update on public.programmes
  for each row execute function public.set_updated_at();

create table public.programme_days (
  id           uuid primary key default gen_random_uuid(),
  programme_id uuid not null,
  user_id      uuid not null references auth.users (id) on delete cascade,
  day_number   smallint not null check (day_number between 1 and 30),
  title        text not null check (char_length(title) between 1 and 120),
  guidance     text not null check (char_length(guidance) between 1 and 1200),
  activity_id  uuid references public.activities (id) on delete set null,
  unique (programme_id, day_number),
  foreign key (programme_id, user_id) references public.programmes (id, user_id) on delete cascade
);

-- Journey items can now come from a programme.
alter table public.journey_items drop constraint journey_items_source_check;
alter table public.journey_items add constraint journey_items_source_check
  check (source in ('generated', 'manual', 'programme'));
alter table public.journey_items add column programme_id uuid references public.programmes (id) on delete cascade;

-- ---------------------------------------------------------------------------
-- Embeddings of published editorial content (for grounding companion answers)
-- ---------------------------------------------------------------------------
create table public.content_embeddings (
  id           uuid primary key default gen_random_uuid(),
  content_type text not null check (content_type in ('activity')),
  content_id   uuid not null,
  chunk_index  smallint not null default 0,
  chunk        text not null,
  model        text not null,
  embedding    extensions.vector(1024) not null,
  updated_at   timestamptz not null default now(),
  unique (content_type, content_id, chunk_index)
);

create index content_embeddings_hnsw_idx on public.content_embeddings
  using hnsw (embedding extensions.vector_cosine_ops);

/** Nearest published content to a query embedding (invoker: RLS applies). */
create or replace function public.match_content(query_embedding extensions.vector(1024), match_count integer default 4)
returns table (content_type text, content_id uuid, chunk text, similarity double precision)
language sql
stable
security invoker
set search_path = ''
as $$
  select e.content_type, e.content_id, e.chunk, 1 - (e.embedding operator(extensions.<=>) query_embedding) as similarity
  from public.content_embeddings e
  join public.activities a on a.id = e.content_id and e.content_type = 'activity'
  where a.status = 'published'
  order by e.embedding operator(extensions.<=>) query_embedding
  limit least(greatest(match_count, 1), 8);
$$;

revoke all on function public.match_content(extensions.vector, integer) from public, anon;
grant execute on function public.match_content(extensions.vector, integer) to authenticated;

-- =============================================================================
-- Row Level Security
-- =============================================================================
alter table public.ai_conversations   enable row level security;
alter table public.ai_messages        enable row level security;
alter table public.ai_requests        enable row level security;
alter table public.ai_insights        enable row level security;
alter table public.programmes         enable row level security;
alter table public.programme_days     enable row level security;
alter table public.content_embeddings enable row level security;

revoke all on public.ai_conversations, public.ai_messages, public.ai_requests, public.ai_insights,
  public.programmes, public.programme_days, public.content_embeddings
  from anon, authenticated;

do $$
declare
  t text;
begin
  foreach t in array array['ai_conversations', 'ai_messages', 'ai_insights', 'programmes', 'programme_days']
  loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "%1$s: owner can read" on public.%1$I for select to authenticated using (user_id = (select auth.uid()))', t);
    execute format('create policy "%1$s: owner can insert" on public.%1$I for insert to authenticated with check (user_id = (select auth.uid()))', t);
    execute format('create policy "%1$s: owner can update" on public.%1$I for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('create policy "%1$s: owner can delete" on public.%1$I for delete to authenticated using (user_id = (select auth.uid()))', t);
  end loop;
end $$;

-- Messages are an append-only record: no edits.
revoke update on public.ai_messages from authenticated;

-- Programme days may only reference published activities.
create policy "programme_days: activity must be published" on public.programme_days
  as restrictive for insert to authenticated
  with check (activity_id is null or exists (
    select 1 from public.activities a where a.id = activity_id and a.status = 'published'));

-- Request ledger: owner read-only (writes go through the functions above).
grant select on public.ai_requests to authenticated;
create policy "ai_requests: owner can read" on public.ai_requests
  for select to authenticated using (user_id = (select auth.uid()));

-- Embeddings: readable by members only for published content; written by the service role.
grant select on public.content_embeddings to authenticated;
create policy "content_embeddings: members read published" on public.content_embeddings
  for select to authenticated using (
    content_type = 'activity' and exists (
      select 1 from public.activities a where a.id = content_id and a.status = 'published'));
