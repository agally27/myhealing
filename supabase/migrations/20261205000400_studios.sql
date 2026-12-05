-- =============================================================================
-- myhealing — Phase 4: Studios
--   practice sessions (breathing, meditation, yoga, sleep, sound) that count
--   towards progress, and an editorial audio library in private storage.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Practice sessions: one row per finished (or stopped) studio session
-- ---------------------------------------------------------------------------
create table public.practice_sessions (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references auth.users (id) on delete cascade,
  studio            text not null check (studio in ('breathing', 'meditation', 'yoga', 'sleep', 'sound')),
  -- What was practised, e.g. a breathing pattern key or an activity/track slug.
  practice          text not null check (char_length(practice) between 1 and 80),
  planned_seconds   integer check (planned_seconds between 1 and 21600),
  completed_seconds integer not null check (completed_seconds between 0 and 21600),
  session_date      date not null,
  created_at        timestamptz not null default now()
);

create index practice_sessions_user_date_idx on public.practice_sessions (user_id, session_date desc);

-- Studio practice counts towards progress like any completed activity.
alter table public.activity_completions
  add column practice_session_id uuid unique references public.practice_sessions (id) on delete cascade;

create or replace function public.record_practice_completion()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Under a minute is a try, not a practice.
  if new.completed_seconds >= 60 then
    insert into public.activity_completions
      (user_id, practice_session_id, category, duration_minutes, completed_on, completed_at)
    values (
      new.user_id,
      new.id,
      case new.studio when 'sleep' then 'relaxation' when 'sound' then 'relaxation' else new.studio end,
      least(greatest(round(new.completed_seconds / 60.0)::int, 1), 600),
      new.session_date,
      new.created_at
    );
  end if;
  return new;
end;
$$;

create trigger practice_sessions_record_completion
  after insert on public.practice_sessions
  for each row execute function public.record_practice_completion();

-- ---------------------------------------------------------------------------
-- Audio library (editorial). Files live in the private `studio-audio` bucket.
-- ---------------------------------------------------------------------------
create table public.audio_tracks (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title            text not null check (char_length(title) between 1 and 120),
  description      text not null check (char_length(description) between 1 and 600),
  studio           text not null check (studio in ('meditation', 'sleep', 'sound', 'breathing')),
  duration_seconds integer not null check (duration_seconds between 1 and 21600),
  storage_path     text not null unique check (storage_path ~ '^[a-z0-9-]+/[A-Za-z0-9._-]+$'),
  mime_type        text not null check (mime_type in ('audio/mpeg', 'audio/mp4', 'audio/aac', 'audio/ogg', 'audio/webm', 'audio/wav')),
  -- Who made it and under what licence (required before publishing anything third-party).
  credit           text check (char_length(credit) <= 200),
  licence          text check (char_length(licence) <= 200),
  status           public.content_status not null default 'draft',
  published_at     timestamptz,
  review_note      text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint audio_tracks_published_has_date check (status <> 'published' or published_at is not null)
);

create index audio_tracks_status_studio_idx on public.audio_tracks (status, studio);

create trigger audio_tracks_set_updated_at
  before update on public.audio_tracks
  for each row execute function public.set_updated_at();

-- =============================================================================
-- Row Level Security
-- =============================================================================
alter table public.practice_sessions enable row level security;
alter table public.audio_tracks enable row level security;
revoke all on public.practice_sessions, public.audio_tracks from anon, authenticated;

-- Practice sessions: an owner-only record. Insert and delete; no edits.
grant select, insert, delete on public.practice_sessions to authenticated;
create policy "practice_sessions: owner can read" on public.practice_sessions
  for select to authenticated using (user_id = (select auth.uid()));
create policy "practice_sessions: owner can insert" on public.practice_sessions
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "practice_sessions: owner can delete" on public.practice_sessions
  for delete to authenticated using (user_id = (select auth.uid()));

-- Audio tracks: members read published; editors manage.
grant select, insert, update, delete on public.audio_tracks to authenticated;
create policy "audio_tracks: members read published" on public.audio_tracks
  for select to authenticated using (status = 'published' or public.has_role('editor'));
create policy "audio_tracks: editors insert" on public.audio_tracks
  for insert to authenticated with check (public.has_role('editor'));
create policy "audio_tracks: editors update" on public.audio_tracks
  for update to authenticated using (public.has_role('editor')) with check (public.has_role('editor'));
create policy "audio_tracks: editors delete" on public.audio_tracks
  for delete to authenticated using (public.has_role('editor'));

-- ---------------------------------------------------------------------------
-- Storage: private bucket; members can read only the files of published tracks.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('studio-audio', 'studio-audio', false, 104857600,
        array['audio/mpeg', 'audio/mp4', 'audio/aac', 'audio/ogg', 'audio/webm', 'audio/wav'])
on conflict (id) do nothing;

create policy "studio-audio: members read published files" on storage.objects
  for select to authenticated
  using (bucket_id = 'studio-audio' and (
    public.has_role('editor') or exists (
      select 1 from public.audio_tracks t where t.storage_path = name and t.status = 'published')));
create policy "studio-audio: editors upload" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'studio-audio' and public.has_role('editor'));
create policy "studio-audio: editors update" on storage.objects
  for update to authenticated
  using (bucket_id = 'studio-audio' and public.has_role('editor'))
  with check (bucket_id = 'studio-audio' and public.has_role('editor'));
create policy "studio-audio: editors delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'studio-audio' and public.has_role('editor'));
