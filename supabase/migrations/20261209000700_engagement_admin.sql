-- =============================================================================
-- Phase 7: engagement (challenges, nature, digital detox) and admin support.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Challenges (editorial). Self-paced: missing a day never resets anything.
-- ---------------------------------------------------------------------------
create table public.challenges (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title         text not null check (char_length(title) between 1 and 120),
  summary       text not null check (char_length(summary) between 1 and 280),
  description   text not null check (char_length(description) between 1 and 4000),
  theme         text not null check (theme in (
                  'nature', 'digital-detox', 'movement', 'mindfulness', 'sleep', 'nourish',
                  'connection', 'gratitude')),
  duration_days smallint not null check (duration_days between 3 and 30),
  status        public.content_status not null default 'draft',
  published_at  timestamptz,
  review_note   text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint challenges_published_has_date check (status <> 'published' or published_at is not null)
);

create index challenges_status_idx on public.challenges (status, theme);

create trigger challenges_set_updated_at
  before update on public.challenges
  for each row execute function public.set_updated_at();

create table public.challenge_days (
  id           uuid primary key default gen_random_uuid(),
  challenge_id uuid not null references public.challenges (id) on delete cascade,
  day_number   smallint not null check (day_number between 1 and 30),
  title        text not null check (char_length(title) between 1 and 120),
  prompt       text not null check (char_length(prompt) between 1 and 1000),
  activity_id  uuid references public.activities (id) on delete set null,
  unique (challenge_id, day_number)
);

-- A challenge can only be published with exactly one day per day of its length.
create or replace function public.challenge_days_complete(p_challenge uuid, p_duration smallint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select count(*) = p_duration and coalesce(max(day_number), 0) = p_duration
  from public.challenge_days where challenge_id = p_challenge;
$$;

revoke all on function public.challenge_days_complete(uuid, smallint) from public, anon, authenticated;

create or replace function public.require_complete_challenge()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'published' and not public.challenge_days_complete(new.id, new.duration_days) then
    raise exception 'A challenge needs a prompt for each of its % days before it can be published', new.duration_days
      using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger challenges_require_days
  before insert or update of status, duration_days on public.challenges
  for each row execute function public.require_complete_challenge();

create or replace function public.guard_challenge_days()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  c record;
  target uuid := coalesce(new.challenge_id, old.challenge_id);
begin
  select id, status, duration_days into c from public.challenges where id = target;
  if not found then
    return null; -- parent is being deleted (cascade)
  end if;
  if tg_op in ('INSERT', 'UPDATE') and new.day_number > c.duration_days then
    raise exception 'Day % is beyond this % day challenge', new.day_number, c.duration_days using errcode = '23514';
  end if;
  if c.status = 'published' and not public.challenge_days_complete(c.id, c.duration_days) then
    raise exception 'A published challenge must keep a prompt for every day' using errcode = '23514';
  end if;
  return null;
end;
$$;

create trigger challenge_days_guard
  after insert or update or delete on public.challenge_days
  for each row execute function public.guard_challenge_days();

-- Members join a challenge; one active run per challenge at a time.
create table public.challenge_enrolments (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade,
  challenge_id uuid not null references public.challenges (id) on delete cascade,
  started_on   date not null,
  status       text not null default 'active' check (status in ('active', 'completed', 'left')),
  completed_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (id, user_id),
  constraint challenge_enrolments_completed_consistency check ((status = 'completed') = (completed_at is not null))
);

create unique index challenge_enrolments_one_active on public.challenge_enrolments (user_id, challenge_id)
  where status = 'active';
create index challenge_enrolments_user_idx on public.challenge_enrolments (user_id, created_at desc);

create trigger challenge_enrolments_set_updated_at
  before update on public.challenge_enrolments
  for each row execute function public.set_updated_at();

create table public.challenge_checkins (
  id            uuid primary key default gen_random_uuid(),
  enrolment_id  uuid not null,
  user_id       uuid not null,
  day_number    smallint not null check (day_number between 1 and 30),
  done_on       date not null,
  note          text check (char_length(note) <= 500),
  created_at    timestamptz not null default now(),
  unique (enrolment_id, day_number),
  foreign key (enrolment_id, user_id) references public.challenge_enrolments (id, user_id) on delete cascade
);

-- Check-ins must fit the challenge, and finishing every day completes the run
-- (undoing a day re-opens it). Members can't set completion themselves.
create or replace function public.sync_challenge_progress()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  e record;
  done integer;
begin
  select ce.id, ce.status, c.duration_days into e
  from public.challenge_enrolments ce join public.challenges c on c.id = ce.challenge_id
  where ce.id = coalesce(new.enrolment_id, old.enrolment_id);
  if not found then
    return null;
  end if;
  if tg_op = 'INSERT' then
    if new.day_number > e.duration_days then
      raise exception 'Day % is beyond this % day challenge', new.day_number, e.duration_days using errcode = '23514';
    end if;
    if e.status = 'left' then
      raise exception 'Rejoin the challenge to carry on' using errcode = '23514';
    end if;
  end if;
  select count(*) into done from public.challenge_checkins where enrolment_id = e.id;
  if done >= e.duration_days and e.status = 'active' then
    update public.challenge_enrolments set status = 'completed', completed_at = now() where id = e.id;
  elsif done < e.duration_days and e.status = 'completed' then
    update public.challenge_enrolments set status = 'active', completed_at = null where id = e.id;
  end if;
  return null;
end;
$$;

create trigger challenge_checkins_sync
  after insert or delete on public.challenge_checkins
  for each row execute function public.sync_challenge_progress();

-- ---------------------------------------------------------------------------
-- Time in nature, and digital detox (screen-free time). Personal logs that
-- also count towards progress (activity_completions).
-- ---------------------------------------------------------------------------
create table public.nature_sessions (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade,
  occurred_on  date not null,
  minutes      smallint not null check (minutes between 1 and 720),
  setting      text not null check (setting in (
                 'park', 'woodland', 'garden', 'waterside', 'coast', 'countryside', 'hills', 'green-street', 'other')),
  activity     text not null default 'walk' check (activity in (
                 'walk', 'sit', 'exercise', 'gardening', 'play', 'other')),
  noticed      text check (char_length(noticed) <= 500),
  feeling      text check (feeling in ('calmer', 'brighter', 'same', 'tired')),
  created_at   timestamptz not null default now()
);

create index nature_sessions_user_idx on public.nature_sessions (user_id, occurred_on desc);

create table public.detox_sessions (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade,
  occurred_on  date not null,
  minutes      smallint not null check (minutes between 5 and 1440),
  kind         text not null check (kind in ('phone-free', 'social-free', 'screen-free', 'notifications-off')),
  intention    text check (char_length(intention) <= 200),
  reflection   text check (char_length(reflection) <= 500),
  felt         text check (felt in ('easier', 'mixed', 'harder')),
  created_at   timestamptz not null default now()
);

create index detox_sessions_user_idx on public.detox_sessions (user_id, occurred_on desc);

alter table public.activity_completions
  add column nature_session_id uuid unique references public.nature_sessions (id) on delete cascade,
  add column detox_session_id uuid unique references public.detox_sessions (id) on delete cascade;

create or replace function public.record_engagement_completion()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_table_name = 'nature_sessions' then
    insert into public.activity_completions
      (user_id, nature_session_id, category, duration_minutes, completed_on, completed_at)
    values (new.user_id, new.id, 'nature', least(new.minutes, 600), new.occurred_on, new.created_at);
  else
    insert into public.activity_completions
      (user_id, detox_session_id, category, duration_minutes, completed_on, completed_at)
    values (new.user_id, new.id, 'relaxation', least(new.minutes, 600), new.occurred_on, new.created_at);
  end if;
  return new;
end;
$$;

create trigger nature_sessions_record_completion
  after insert on public.nature_sessions
  for each row execute function public.record_engagement_completion();
create trigger detox_sessions_record_completion
  after insert on public.detox_sessions
  for each row execute function public.record_engagement_completion();

-- =============================================================================
-- Row Level Security
-- =============================================================================
alter table public.challenges           enable row level security;
alter table public.challenge_days       enable row level security;
alter table public.challenge_enrolments enable row level security;
alter table public.challenge_checkins   enable row level security;
alter table public.nature_sessions      enable row level security;
alter table public.detox_sessions       enable row level security;

revoke all on public.challenges, public.challenge_days, public.challenge_enrolments,
  public.challenge_checkins, public.nature_sessions, public.detox_sessions
  from anon, authenticated;

-- Editorial: members read published; editors manage.
grant select, insert, update, delete on public.challenges, public.challenge_days to authenticated;
create policy "challenges: members read published" on public.challenges
  for select to authenticated using (status = 'published' or public.has_role('editor'));
create policy "challenges: editors insert" on public.challenges
  for insert to authenticated with check (public.has_role('editor'));
create policy "challenges: editors update" on public.challenges
  for update to authenticated using (public.has_role('editor')) with check (public.has_role('editor'));
create policy "challenges: editors delete" on public.challenges
  for delete to authenticated using (public.has_role('editor'));

create policy "challenge_days: members read published" on public.challenge_days
  for select to authenticated using (public.has_role('editor') or exists (
    select 1 from public.challenges c where c.id = challenge_id and c.status = 'published'));
create policy "challenge_days: editors insert" on public.challenge_days
  for insert to authenticated with check (public.has_role('editor'));
create policy "challenge_days: editors update" on public.challenge_days
  for update to authenticated using (public.has_role('editor')) with check (public.has_role('editor'));
create policy "challenge_days: editors delete" on public.challenge_days
  for delete to authenticated using (public.has_role('editor'));

-- Enrolments: owner reads, joins (published challenges only) and leaves/rejoins.
-- Completion is set only by the check-in trigger.
grant select, insert, delete on public.challenge_enrolments to authenticated;
grant update (status) on public.challenge_enrolments to authenticated;
create policy "challenge_enrolments: owner can read" on public.challenge_enrolments
  for select to authenticated using (user_id = (select auth.uid()));
create policy "challenge_enrolments: owner can join" on public.challenge_enrolments
  for insert to authenticated with check (user_id = (select auth.uid()) and status = 'active');
create policy "challenge_enrolments: published challenges only" on public.challenge_enrolments
  as restrictive for insert to authenticated
  with check (exists (select 1 from public.challenges c where c.id = challenge_id and c.status = 'published'));
create policy "challenge_enrolments: owner can leave or rejoin" on public.challenge_enrolments
  for update to authenticated
  using (user_id = (select auth.uid()) and status in ('active', 'left'))
  with check (user_id = (select auth.uid()) and status in ('active', 'left'));
create policy "challenge_enrolments: owner can delete" on public.challenge_enrolments
  for delete to authenticated using (user_id = (select auth.uid()));

-- Check-ins and personal logs: owner-only (no edits; delete and re-add).
do $$
declare
  t text;
begin
  foreach t in array array['challenge_checkins', 'nature_sessions', 'detox_sessions']
  loop
    execute format('grant select, insert, delete on public.%I to authenticated', t);
    execute format('create policy "%1$s: owner can read" on public.%1$I for select to authenticated using (user_id = (select auth.uid()))', t);
    execute format('create policy "%1$s: owner can insert" on public.%1$I for insert to authenticated with check (user_id = (select auth.uid()))', t);
    execute format('create policy "%1$s: owner can delete" on public.%1$I for delete to authenticated using (user_id = (select auth.uid()))', t);
  end loop;
end $$;

-- =============================================================================
-- Admin: member directory and roles. Security definer, but every function
-- checks the caller is an admin first. Private data (journals, moods, sleep,
-- AI conversations) is never exposed here.
-- =============================================================================
create or replace function public.admin_list_members(p_search text default null, p_limit integer default 50,
  p_offset integer default 0)
returns table (
  id uuid,
  email text,
  display_name text,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  onboarded boolean,
  roles public.app_role[],
  total bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  if not public.has_role('admin') then
    raise exception 'Only administrators can list members' using errcode = '42501';
  end if;
  return query
  with matched as (
    select u.id, u.email::text, p.display_name, u.created_at, u.last_sign_in_at,
           p.onboarding_completed_at is not null as onboarded
    from auth.users u
    left join public.profiles p on p.id = u.id
    where p_search is null or p_search = ''
       or u.id::text = p_search
       or u.email ilike '%' || p_search || '%'
       or p.display_name ilike '%' || p_search || '%'
  )
  select m.id, m.email, m.display_name, m.created_at, m.last_sign_in_at, m.onboarded,
         coalesce((select array_agg(r.role order by r.role) from public.user_roles r where r.user_id = m.id),
                  '{}'::public.app_role[]),
         count(*) over ()
  from matched m
  order by m.created_at desc
  limit least(greatest(p_limit, 1), 200) offset greatest(p_offset, 0);
end;
$$;

revoke all on function public.admin_list_members(text, integer, integer) from public, anon;
grant execute on function public.admin_list_members(text, integer, integer) to authenticated;

create or replace function public.admin_set_role(p_user uuid, p_role public.app_role, p_granted boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := (select auth.uid());
begin
  if not public.has_role('admin') then
    raise exception 'Only administrators can change roles' using errcode = '42501';
  end if;
  if not exists (select 1 from auth.users where id = p_user) then
    raise exception 'No such member' using errcode = 'P0002';
  end if;
  if p_user = actor and p_role = 'admin' and not p_granted then
    raise exception 'You cannot remove your own admin role' using errcode = '23514';
  end if;
  if p_granted then
    insert into public.user_roles (user_id, role) values (p_user, p_role) on conflict do nothing;
  else
    delete from public.user_roles where user_id = p_user and role = p_role;
  end if;
  insert into public.audit_log (actor_id, action, entity, entity_id, metadata)
  values (actor, case when p_granted then 'admin.role_granted' else 'admin.role_revoked' end, 'user', p_user,
          jsonb_build_object('role', p_role));
end;
$$;

revoke all on function public.admin_set_role(uuid, public.app_role, boolean) from public, anon;
grant execute on function public.admin_set_role(uuid, public.app_role, boolean) to authenticated;

-- =============================================================================
-- Editor helpers: replace an item's child rows in one transaction, so a
-- published item is never seen half-edited. SECURITY INVOKER: Row Level
-- Security applies, so only editors can change anything.
-- =============================================================================
create or replace function public.replace_recipe_ingredients(p_recipe uuid, p_rows jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not public.has_role('editor') then
    raise exception 'Only editors can change recipes' using errcode = '42501';
  end if;
  delete from public.recipe_ingredients where recipe_id = p_recipe;
  insert into public.recipe_ingredients (recipe_id, position, name, quantity, unit, note, aisle, allergens)
  select p_recipe, r.position, r.name, r.quantity, r.unit, r.note, coalesce(r.aisle, 'other'),
         coalesce(r.allergens, '{}')
  from jsonb_to_recordset(p_rows) as r(position smallint, name text, quantity numeric, unit text, note text,
                                       aisle text, allergens text[]);
end;
$$;

create or replace function public.replace_content_references(p_article uuid, p_therapy uuid, p_rows jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  n integer := jsonb_array_length(p_rows);
begin
  if not public.has_role('editor') then
    raise exception 'Only editors can change references' using errcode = '42501';
  end if;
  if num_nonnulls(p_article, p_therapy) <> 1 then
    raise exception 'Give exactly one article or therapy' using errcode = '22023';
  end if;
  -- Upsert first, then trim, so a published item never drops to zero references mid-way.
  if p_article is not null then
    insert into public.content_references (article_id, position, citation, url)
    select p_article, r.position, r.citation, r.url
    from jsonb_to_recordset(p_rows) as r(position smallint, citation text, url text)
    on conflict (article_id, position) do update set citation = excluded.citation, url = excluded.url;
    delete from public.content_references where article_id = p_article and position >= n;
  else
    insert into public.content_references (therapy_id, position, citation, url)
    select p_therapy, r.position, r.citation, r.url
    from jsonb_to_recordset(p_rows) as r(position smallint, citation text, url text)
    on conflict (therapy_id, position) do update set citation = excluded.citation, url = excluded.url;
    delete from public.content_references where therapy_id = p_therapy and position >= n;
  end if;
end;
$$;

create or replace function public.replace_challenge_days(p_challenge uuid, p_rows jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not public.has_role('editor') then
    raise exception 'Only editors can change challenges' using errcode = '42501';
  end if;
  insert into public.challenge_days (challenge_id, day_number, title, prompt, activity_id)
  select p_challenge, r.day_number, r.title, r.prompt, r.activity_id
  from jsonb_to_recordset(p_rows) as r(day_number smallint, title text, prompt text, activity_id uuid)
  on conflict (challenge_id, day_number) do update
    set title = excluded.title, prompt = excluded.prompt, activity_id = excluded.activity_id;
  delete from public.challenge_days
  where challenge_id = p_challenge
    and day_number not in (select (e ->> 'day_number')::smallint from jsonb_array_elements(p_rows) e);
end;
$$;

revoke all on function public.replace_recipe_ingredients(uuid, jsonb) from public, anon;
revoke all on function public.replace_content_references(uuid, uuid, jsonb) from public, anon;
revoke all on function public.replace_challenge_days(uuid, jsonb) from public, anon;
grant execute on function public.replace_recipe_ingredients(uuid, jsonb) to authenticated;
grant execute on function public.replace_content_references(uuid, uuid, jsonb) to authenticated;
grant execute on function public.replace_challenge_days(uuid, jsonb) to authenticated;
