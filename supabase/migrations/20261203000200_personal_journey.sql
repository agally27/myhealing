-- =============================================================================
-- myhealing — Phase 2: personal journey
--   journal (entries, tags, media + private storage bucket), sleep records,
--   hydration, activity catalogue, daily journey items, activity completions,
--   favourites. All personal data is owner-only under RLS.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Journal
-- ---------------------------------------------------------------------------
create table public.journal_entries (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade,
  entry_date   date not null,
  entry_type   text not null default 'free' check (entry_type in (
                 'free', 'daily', 'gratitude', 'morning', 'evening', 'emotional', 'growth')),
  title        text check (char_length(title) <= 160),
  body         text not null check (char_length(body) between 1 and 20000),
  mood         smallint check (mood between 1 and 5),
  is_favourite boolean not null default false,
  -- Private entries are never shared with the AI companion or insights,
  -- even when the member has granted journal access.
  is_private   boolean not null default false,
  search_vector tsvector generated always as (
    setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('english', body), 'B')
  ) stored,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (id, user_id)
);

create index journal_entries_user_date_idx on public.journal_entries (user_id, entry_date desc, created_at desc);
create index journal_entries_search_idx on public.journal_entries using gin (search_vector);
create index journal_entries_user_fav_idx on public.journal_entries (user_id) where is_favourite;

create trigger journal_entries_set_updated_at
  before update on public.journal_entries
  for each row execute function public.set_updated_at();

create table public.journal_tags (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 40 and name = lower(btrim(name))),
  created_at timestamptz not null default now(),
  unique (user_id, name),
  unique (id, user_id)
);

-- Composite FKs guarantee an entry can only be tagged with its owner's tags.
create table public.journal_entry_tags (
  entry_id uuid not null,
  tag_id   uuid not null,
  user_id  uuid not null references auth.users (id) on delete cascade,
  primary key (entry_id, tag_id),
  foreign key (entry_id, user_id) references public.journal_entries (id, user_id) on delete cascade,
  foreign key (tag_id, user_id) references public.journal_tags (id, user_id) on delete cascade
);

create index journal_entry_tags_tag_idx on public.journal_entry_tags (tag_id);

create table public.journal_media (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade,
  entry_id     uuid not null,
  storage_path text not null unique check (storage_path like user_id::text || '/' || entry_id::text || '/%'),
  mime_type    text not null check (mime_type in ('image/jpeg', 'image/png', 'image/webp')),
  size_bytes   integer not null check (size_bytes between 1 and 5242880),
  created_at   timestamptz not null default now(),
  foreign key (entry_id, user_id) references public.journal_entries (id, user_id) on delete cascade
);

create index journal_media_entry_idx on public.journal_media (entry_id);

-- Replace an entry's tags atomically (creates missing tags for the caller).
create or replace function public.set_journal_entry_tags(p_entry_id uuid, p_tags text[])
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  clean text[];
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  if not exists (select 1 from public.journal_entries where id = p_entry_id and user_id = uid) then
    raise exception 'entry not found' using errcode = 'P0002';
  end if;

  select coalesce(array_agg(distinct t), '{}') into clean
  from (
    select lower(btrim(x)) as t from unnest(coalesce(p_tags, '{}')) as x
  ) s
  where char_length(t) between 1 and 40;

  if cardinality(clean) > 10 then
    raise exception 'too many tags' using errcode = '22023';
  end if;

  insert into public.journal_tags (user_id, name)
  select uid, t from unnest(clean) as t
  on conflict (user_id, name) do nothing;

  delete from public.journal_entry_tags where entry_id = p_entry_id and user_id = uid;

  insert into public.journal_entry_tags (entry_id, tag_id, user_id)
  select p_entry_id, jt.id, uid from public.journal_tags jt
  where jt.user_id = uid and jt.name = any (clean);
end;
$$;

revoke all on function public.set_journal_entry_tags(uuid, text[]) from public, anon;
grant execute on function public.set_journal_entry_tags(uuid, text[]) to authenticated;

-- ---------------------------------------------------------------------------
-- Sleep records — one per night, keyed by the date the member woke up
-- ---------------------------------------------------------------------------
create table public.sleep_records (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users (id) on delete cascade,
  sleep_date       date not null,
  bed_time         time not null,
  wake_time        time not null,
  -- Wall-clock duration; a bedtime later than wake time crosses midnight.
  duration_minutes integer generated always as (
    case when wake_time > bed_time
      then (extract(epoch from (wake_time - bed_time)) / 60)::integer
      else (extract(epoch from (wake_time - bed_time + interval '24 hours')) / 60)::integer
    end
  ) stored,
  quality          smallint not null check (quality between 1 and 5),
  notes            text check (char_length(notes) <= 500),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (user_id, sleep_date),
  check (bed_time <> wake_time)
);

create index sleep_records_user_date_idx on public.sleep_records (user_id, sleep_date desc);

create trigger sleep_records_set_updated_at
  before update on public.sleep_records
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Hydration — glasses of water per local day
-- ---------------------------------------------------------------------------
create table public.hydration_records (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  record_date date not null,
  glasses     smallint not null default 0 check (glasses between 0 and 30),
  updated_at  timestamptz not null default now(),
  unique (user_id, record_date)
);

create trigger hydration_records_set_updated_at
  before update on public.hydration_records
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Activity catalogue (editorial content)
-- ---------------------------------------------------------------------------
create table public.activities (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title            text not null check (char_length(title) between 1 and 120),
  summary          text not null check (char_length(summary) between 1 and 280),
  instructions     text not null check (char_length(instructions) between 1 and 4000),
  category         text not null check (category in (
                     'breathing', 'meditation', 'yoga', 'movement', 'journaling', 'nutrition',
                     'hydration', 'nature', 'relaxation', 'growth')),
  duration_minutes smallint not null check (duration_minutes between 1 and 120),
  energy_required  text not null default 'low' check (energy_required in ('low', 'medium', 'high')),
  best_time        text not null default 'any' check (best_time in ('morning', 'midday', 'evening', 'any')),
  status           public.content_status not null default 'draft',
  published_at     timestamptz,
  review_note      text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint activities_published_has_date check (status <> 'published' or published_at is not null)
);

create index activities_status_category_idx on public.activities (status, category);

create trigger activities_set_updated_at
  before update on public.activities
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Daily journey items (a member's plan for a given local day)
-- ---------------------------------------------------------------------------
create table public.journey_items (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users (id) on delete cascade,
  activity_id     uuid not null references public.activities (id) on delete cascade,
  scheduled_date  date not null,
  position        smallint not null default 0 check (position between 0 and 50),
  status          text not null default 'planned' check (status in ('planned', 'completed', 'skipped')),
  source          text not null default 'generated' check (source in ('generated', 'manual')),
  reason          text check (char_length(reason) <= 200),
  rescheduled_from date,
  completed_at    timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (user_id, activity_id, scheduled_date),
  constraint journey_items_completed_consistency check ((status = 'completed') = (completed_at is not null))
);

create index journey_items_user_date_idx on public.journey_items (user_id, scheduled_date, position);

create trigger journey_items_set_updated_at
  before update on public.journey_items
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Activity completions — the single source of truth for "what I did"
-- (journey items today; studios in later phases write here directly)
-- ---------------------------------------------------------------------------
create table public.activity_completions (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users (id) on delete cascade,
  activity_id      uuid references public.activities (id) on delete set null,
  journey_item_id  uuid unique references public.journey_items (id) on delete cascade,
  category         text not null,
  duration_minutes smallint check (duration_minutes between 1 and 600),
  completed_on     date not null,
  completed_at     timestamptz not null default now()
);

create index activity_completions_user_date_idx on public.activity_completions (user_id, completed_on desc);

-- Keep completions in step with journey item status.
create or replace function public.sync_journey_completion()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'completed' and (tg_op = 'INSERT' or old.status <> 'completed') then
    insert into public.activity_completions
      (user_id, activity_id, journey_item_id, category, duration_minutes, completed_on, completed_at)
    select new.user_id, a.id, new.id, a.category, a.duration_minutes, new.scheduled_date, new.completed_at
    from public.activities a where a.id = new.activity_id
    on conflict (journey_item_id) do nothing;
  elsif tg_op = 'UPDATE' and old.status = 'completed' and new.status <> 'completed' then
    delete from public.activity_completions where journey_item_id = new.id;
  end if;
  return new;
end;
$$;

create trigger journey_items_sync_completion
  after insert or update of status on public.journey_items
  for each row execute function public.sync_journey_completion();

-- ---------------------------------------------------------------------------
-- Favourites (saved content of any type)
-- ---------------------------------------------------------------------------
create table public.favourites (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade,
  content_type text not null check (content_type in ('activity')),
  content_id   uuid not null,
  created_at   timestamptz not null default now(),
  unique (user_id, content_type, content_id)
);

-- =============================================================================
-- Row Level Security
-- =============================================================================
alter table public.journal_entries      enable row level security;
alter table public.journal_tags         enable row level security;
alter table public.journal_entry_tags   enable row level security;
alter table public.journal_media        enable row level security;
alter table public.sleep_records        enable row level security;
alter table public.hydration_records    enable row level security;
alter table public.activities           enable row level security;
alter table public.journey_items        enable row level security;
alter table public.activity_completions enable row level security;
alter table public.favourites           enable row level security;

revoke all on public.journal_entries, public.journal_tags, public.journal_entry_tags,
  public.journal_media, public.sleep_records, public.hydration_records, public.activities,
  public.journey_items, public.activity_completions, public.favourites
  from anon, authenticated;

-- Owner-only CRUD for personal tables (one policy per command for clarity).
do $$
declare
  t text;
begin
  foreach t in array array['journal_entries', 'journal_tags', 'journal_entry_tags', 'journal_media',
                           'sleep_records', 'hydration_records', 'journey_items', 'favourites']
  loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "%1$s: owner can read" on public.%1$I for select to authenticated using (user_id = (select auth.uid()))', t);
    execute format('create policy "%1$s: owner can insert" on public.%1$I for insert to authenticated with check (user_id = (select auth.uid()))', t);
    execute format('create policy "%1$s: owner can update" on public.%1$I for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('create policy "%1$s: owner can delete" on public.%1$I for delete to authenticated using (user_id = (select auth.uid()))', t);
  end loop;
end $$;

-- search_vector is a generated column, so Postgres rejects any client write to it.

-- Completions: owners read; written only by the trigger (security definer).
grant select on public.activity_completions to authenticated;
create policy "activity_completions: owner can read" on public.activity_completions
  for select to authenticated using (user_id = (select auth.uid()));

-- Activities: members read published; editors manage.
grant select, insert, update, delete on public.activities to authenticated;
create policy "activities: members read published" on public.activities
  for select to authenticated using (status = 'published' or public.has_role('editor'));
create policy "activities: editors insert" on public.activities
  for insert to authenticated with check (public.has_role('editor'));
create policy "activities: editors update" on public.activities
  for update to authenticated using (public.has_role('editor')) with check (public.has_role('editor'));
create policy "activities: editors delete" on public.activities
  for delete to authenticated using (public.has_role('editor'));

-- A journey item may only reference an activity the member can see.
create policy "journey_items: activity must be visible" on public.journey_items
  as restrictive for insert to authenticated
  with check (exists (select 1 from public.activities a where a.id = activity_id and a.status = 'published'));

-- =============================================================================
-- Storage: private journal media bucket. Path: <user_id>/<entry_id>/<file>
-- =============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('journal-media', 'journal-media', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "journal-media: owner can read" on storage.objects
  for select to authenticated
  using (bucket_id = 'journal-media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "journal-media: owner can upload" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'journal-media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "journal-media: owner can delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'journal-media' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- A journey item's activity and owner are fixed once created.
create or replace function public.journey_items_immutable_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.activity_id <> old.activity_id or new.user_id <> old.user_id then
    raise exception 'activity_id and user_id cannot be changed' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger journey_items_immutable
  before update on public.journey_items
  for each row execute function public.journey_items_immutable_fields();
