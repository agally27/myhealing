-- =============================================================================
-- myhealing — Phase 1 core foundation
--   identity (profiles, roles), personalisation (preferences, AI consent),
--   goals, daily check-ins, affirmations (first content type), audit log.
-- Every table has RLS enabled. Private data is owner-only.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Shared types & helpers
-- ---------------------------------------------------------------------------
create type public.app_role as enum ('admin', 'editor');
create type public.content_status as enum ('draft', 'published', 'archived');

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Profiles (1:1 with auth.users)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id                      uuid primary key references auth.users (id) on delete cascade,
  display_name            text check (char_length(display_name) between 1 and 60),
  timezone                text not null default 'Europe/London'
                            check (char_length(timezone) between 1 and 64),
  onboarding_completed_at timestamptz,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Roles (granted only by service role / SQL — never by users)
-- ---------------------------------------------------------------------------
create table public.user_roles (
  user_id    uuid not null references auth.users (id) on delete cascade,
  role       public.app_role not null,
  granted_at timestamptz not null default now(),
  primary key (user_id, role)
);

-- security definer so policies can call it without recursive RLS evaluation
create or replace function public.has_role(required public.app_role)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles ur
    where ur.user_id = (select auth.uid())
      and (ur.role = required or ur.role = 'admin')
  );
$$;

revoke all on function public.has_role(public.app_role) from public, anon;
grant execute on function public.has_role(public.app_role) to authenticated;

-- ---------------------------------------------------------------------------
-- User preferences (onboarding + personalisation)
-- ---------------------------------------------------------------------------
create table public.user_preferences (
  user_id                   uuid primary key references auth.users (id) on delete cascade,
  interests                 text[] not null default '{}' check (cardinality(interests) <= 30),
  activity_level            text check (activity_level in ('low', 'moderate', 'high')),
  preferred_time            text check (preferred_time in ('morning', 'midday', 'evening', 'flexible')),
  daily_minutes             smallint check (daily_minutes between 5 and 240),
  dietary_preferences       text[] not null default '{}' check (cardinality(dietary_preferences) <= 30),
  allergies                 text[] not null default '{}' check (cardinality(allergies) <= 30),
  yoga_experience           text check (yoga_experience in ('none', 'beginner', 'intermediate', 'advanced')),
  meditation_experience     text check (meditation_experience in ('none', 'beginner', 'intermediate', 'advanced')),
  preferred_activities      text[] not null default '{}' check (cardinality(preferred_activities) <= 30),
  content_formats           text[] not null default '{}' check (cardinality(content_formats) <= 10),
  dashboard_hidden_sections text[] not null default '{}' check (cardinality(dashboard_hidden_sections) <= 30),
  created_at                timestamptz not null default now(),
  updated_at                timestamptz not null default now()
);

create trigger user_preferences_set_updated_at
  before update on public.user_preferences
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- AI permissions — explicit, per-scope consent. Everything defaults to OFF.
-- ---------------------------------------------------------------------------
create table public.ai_permissions (
  user_id          uuid primary key references auth.users (id) on delete cascade,
  allow_journal    boolean not null default false,
  allow_mood       boolean not null default false,
  allow_sleep      boolean not null default false,
  allow_goals      boolean not null default false,
  allow_activity   boolean not null default false,
  allow_preferences boolean not null default false,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create trigger ai_permissions_set_updated_at
  before update on public.ai_permissions
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Wellness goals
-- ---------------------------------------------------------------------------
create table public.wellness_goals (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users (id) on delete cascade,
  title           text not null check (char_length(title) between 1 and 120),
  category        text not null default 'other' check (category in (
                    'sleep', 'stress', 'movement', 'nutrition', 'mindfulness',
                    'emotional', 'energy', 'growth', 'other')),
  target_per_week smallint check (target_per_week between 1 and 21),
  status          text not null default 'active' check (status in ('active', 'completed', 'archived')),
  completed_at    timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint wellness_goals_completed_consistency
    check ((status = 'completed') = (completed_at is not null))
);

create index wellness_goals_user_status_idx on public.wellness_goals (user_id, status, created_at desc);

create trigger wellness_goals_set_updated_at
  before update on public.wellness_goals
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Daily check-ins (mood / energy / stress / sleep quality), one per local day
-- ---------------------------------------------------------------------------
create table public.daily_checkins (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users (id) on delete cascade,
  checkin_date  date not null,
  mood          smallint not null check (mood between 1 and 5),
  energy        smallint not null check (energy between 1 and 5),
  stress        smallint not null check (stress between 1 and 5),
  sleep_quality smallint check (sleep_quality between 1 and 5),
  note          text check (char_length(note) <= 500),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (user_id, checkin_date)
);

create index daily_checkins_user_date_idx on public.daily_checkins (user_id, checkin_date desc);

create trigger daily_checkins_set_updated_at
  before update on public.daily_checkins
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Affirmations (editorial content)
-- ---------------------------------------------------------------------------
create table public.affirmations (
  id           uuid primary key default gen_random_uuid(),
  body         text not null check (char_length(body) between 1 and 280),
  category     text not null default 'general' check (category in (
                 'general', 'self-compassion', 'calm', 'confidence', 'gratitude',
                 'growth', 'rest', 'body')),
  status       public.content_status not null default 'draft',
  published_at timestamptz,
  author_id    uuid references auth.users (id) on delete set null,
  review_note  text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint affirmations_published_has_date
    check (status <> 'published' or published_at is not null)
);

create index affirmations_status_idx on public.affirmations (status, id);

create trigger affirmations_set_updated_at
  before update on public.affirmations
  for each row execute function public.set_updated_at();

-- Deterministic "affirmation of the day" from published content (RLS applies).
create or replace function public.daily_affirmation(for_date date)
returns setof public.affirmations
language sql
stable
security invoker
set search_path = ''
as $$
  with published as (
    select a.* from public.affirmations a
    where a.status = 'published'
    order by a.id
  ), n as (select count(*) as total from published)
  select p.* from published p, n
  where n.total > 0
  offset (select abs(hashtext(for_date::text)) % greatest(total, 1) from n)
  limit 1;
$$;

revoke all on function public.daily_affirmation(date) from public, anon;
grant execute on function public.daily_affirmation(date) to authenticated;

-- ---------------------------------------------------------------------------
-- Audit log (written by server-side privileged services only)
-- ---------------------------------------------------------------------------
create table public.audit_log (
  id         uuid primary key default gen_random_uuid(),
  actor_id   uuid,  -- intentionally no FK: entries outlive deleted accounts
  action     text not null check (char_length(action) between 1 and 100),
  entity     text,
  entity_id  uuid,
  metadata   jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index audit_log_created_idx on public.audit_log (created_at desc);

-- ---------------------------------------------------------------------------
-- New-user bootstrap: profile, preferences and (all-off) AI permissions
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_name text := nullif(trim(new.raw_user_meta_data ->> 'display_name'), '');
begin
  insert into public.profiles (id, display_name)
  values (new.id, left(requested_name, 60));

  insert into public.user_preferences (user_id) values (new.id);
  insert into public.ai_permissions (user_id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =============================================================================
-- Row Level Security
-- =============================================================================
alter table public.profiles          enable row level security;
alter table public.user_roles        enable row level security;
alter table public.user_preferences  enable row level security;
alter table public.ai_permissions    enable row level security;
alter table public.wellness_goals    enable row level security;
alter table public.daily_checkins    enable row level security;
alter table public.affirmations      enable row level security;
alter table public.audit_log         enable row level security;

-- Start from zero privileges for client roles, then grant precisely.
revoke all on public.profiles, public.user_roles, public.user_preferences,
  public.ai_permissions, public.wellness_goals, public.daily_checkins,
  public.affirmations, public.audit_log
  from anon, authenticated;

-- profiles: owner reads/updates own row; admins may read all. Rows are created
-- by the trigger and removed by account deletion (cascade), never by clients.
grant select, update (display_name, timezone, onboarding_completed_at) on public.profiles to authenticated;
create policy "profiles: owner can read" on public.profiles
  for select to authenticated using (id = (select auth.uid()) or public.has_role('admin'));
create policy "profiles: owner can update" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- user_roles: users can see their own roles (for UI gating). No client writes.
grant select on public.user_roles to authenticated;
create policy "user_roles: read own" on public.user_roles
  for select to authenticated using (user_id = (select auth.uid()));

-- user_preferences: owner only
grant select, update on public.user_preferences to authenticated;
create policy "user_preferences: owner can read" on public.user_preferences
  for select to authenticated using (user_id = (select auth.uid()));
create policy "user_preferences: owner can update" on public.user_preferences
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ai_permissions: owner only
grant select, update on public.ai_permissions to authenticated;
create policy "ai_permissions: owner can read" on public.ai_permissions
  for select to authenticated using (user_id = (select auth.uid()));
create policy "ai_permissions: owner can update" on public.ai_permissions
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- wellness_goals: owner CRUD
grant select, insert, update, delete on public.wellness_goals to authenticated;
create policy "wellness_goals: owner can read" on public.wellness_goals
  for select to authenticated using (user_id = (select auth.uid()));
create policy "wellness_goals: owner can insert" on public.wellness_goals
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "wellness_goals: owner can update" on public.wellness_goals
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "wellness_goals: owner can delete" on public.wellness_goals
  for delete to authenticated using (user_id = (select auth.uid()));

-- daily_checkins: owner CRUD
grant select, insert, update, delete on public.daily_checkins to authenticated;
create policy "daily_checkins: owner can read" on public.daily_checkins
  for select to authenticated using (user_id = (select auth.uid()));
create policy "daily_checkins: owner can insert" on public.daily_checkins
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "daily_checkins: owner can update" on public.daily_checkins
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "daily_checkins: owner can delete" on public.daily_checkins
  for delete to authenticated using (user_id = (select auth.uid()));

-- affirmations: members read published; editors/admins manage everything
grant select, insert, update, delete on public.affirmations to authenticated;
create policy "affirmations: members read published" on public.affirmations
  for select to authenticated using (status = 'published' or public.has_role('editor'));
create policy "affirmations: editors insert" on public.affirmations
  for insert to authenticated with check (public.has_role('editor'));
create policy "affirmations: editors update" on public.affirmations
  for update to authenticated using (public.has_role('editor')) with check (public.has_role('editor'));
create policy "affirmations: editors delete" on public.affirmations
  for delete to authenticated using (public.has_role('editor'));

-- audit_log: admins read; writes only via service role (bypasses RLS)
grant select on public.audit_log to authenticated;
create policy "audit_log: admins read" on public.audit_log
  for select to authenticated using (public.has_role('admin'));
