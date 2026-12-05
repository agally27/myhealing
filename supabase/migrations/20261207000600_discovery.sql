-- =============================================================================
-- Phase 6: Discovery
--   Healing library (articles), natural therapies with evidence levels and
--   references, news and research feed (filled by scheduled ingest), curated
--   podcasts with episodes, and members' own affirmations.
--
--   Editorial content follows the same rules as earlier phases: draft by
--   default, members only ever see published content, editors manage it.
--   Health content must be reviewed and referenced before it can be published.
-- =============================================================================

-- How strong the research is. Shown on articles, therapies and research items.
create type public.evidence_level as enum ('strong', 'moderate', 'emerging', 'traditional', 'insufficient');

-- ---------------------------------------------------------------------------
-- Healing library
-- ---------------------------------------------------------------------------
create table public.articles (
  id             uuid primary key default gen_random_uuid(),
  slug           text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 100),
  title          text not null check (char_length(title) between 1 and 160),
  summary        text not null check (char_length(summary) between 1 and 400),
  -- Plain text: paragraphs separated by blank lines, "## " headings, "- " bullets.
  body           text not null check (char_length(body) between 1 and 40000),
  topic          text not null check (topic in (
                   'mind', 'body', 'sleep', 'nutrition', 'movement', 'relationships', 'stress',
                   'lived-experience', 'research-explained')),
  -- Null for pieces that make no health claims (e.g. lived experience).
  evidence_level public.evidence_level,
  author_name    text check (char_length(author_name) <= 120),
  reviewed_by    text check (char_length(reviewed_by) <= 160),
  reviewed_at    date,
  featured       boolean not null default false,
  status         public.content_status not null default 'draft',
  published_at   timestamptz,
  author_id      uuid references auth.users (id) on delete set null,
  review_note    text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  search         tsvector generated always as (
                   setweight(to_tsvector('english', title), 'A')
                   || setweight(to_tsvector('english', summary), 'B')
                   || setweight(to_tsvector('english', body), 'C')) stored,
  constraint articles_published_has_date check (status <> 'published' or published_at is not null),
  constraint articles_published_is_reviewed
    check (status <> 'published' or (reviewed_by is not null and reviewed_at is not null))
);

create index articles_status_idx on public.articles (status, topic, published_at desc);
create index articles_search_idx on public.articles using gin (search);

create trigger articles_set_updated_at
  before update on public.articles
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Natural therapies
-- ---------------------------------------------------------------------------
create table public.natural_therapies (
  id                   uuid primary key default gen_random_uuid(),
  slug                 text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 100),
  name                 text not null check (char_length(name) between 1 and 120),
  summary              text not null check (char_length(summary) between 1 and 400),
  overview             text not null check (char_length(overview) between 1 and 8000),
  evidence_level       public.evidence_level not null,
  evidence_summary     text not null check (char_length(evidence_summary) between 1 and 4000),
  what_to_expect       text check (char_length(what_to_expect) <= 4000),
  -- Safety is mandatory: who should avoid it, interactions, side effects.
  safety               text not null check (char_length(safety) between 1 and 4000),
  practitioner_advice  text check (char_length(practitioner_advice) <= 2000),
  reviewed_by          text check (char_length(reviewed_by) <= 160),
  reviewed_at          date,
  status               public.content_status not null default 'draft',
  published_at         timestamptz,
  author_id            uuid references auth.users (id) on delete set null,
  review_note          text,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  constraint natural_therapies_published_has_date check (status <> 'published' or published_at is not null),
  constraint natural_therapies_published_is_reviewed
    check (status <> 'published' or (reviewed_by is not null and reviewed_at is not null))
);

create index natural_therapies_status_idx on public.natural_therapies (status, evidence_level, name);

create trigger natural_therapies_set_updated_at
  before update on public.natural_therapies
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- References for articles and therapies
-- ---------------------------------------------------------------------------
create table public.content_references (
  id          uuid primary key default gen_random_uuid(),
  article_id  uuid references public.articles (id) on delete cascade,
  therapy_id  uuid references public.natural_therapies (id) on delete cascade,
  position    smallint not null default 0 check (position between 0 and 100),
  citation    text not null check (char_length(citation) between 1 and 500),
  url         text check (url ~ '^https://' and char_length(url) <= 1000),
  created_at  timestamptz not null default now(),
  constraint content_references_one_parent check (num_nonnulls(article_id, therapy_id) = 1),
  constraint content_references_article_position unique (article_id, position),
  constraint content_references_therapy_position unique (therapy_id, position)
);

create index content_references_article_idx on public.content_references (article_id, position);
create index content_references_therapy_idx on public.content_references (therapy_id, position);

-- Articles that make health claims, and every therapy, need at least one
-- reference before they can be published.
create or replace function public.require_references_to_publish()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  ref_count integer;
begin
  if new.status <> 'published' or (tg_op = 'UPDATE' and old.status = 'published') then
    return new;
  end if;
  if tg_table_name = 'articles' then
    if new.evidence_level is null then
      return new;
    end if;
    select count(*) into ref_count from public.content_references where article_id = new.id;
  else
    select count(*) into ref_count from public.content_references where therapy_id = new.id;
  end if;
  if ref_count = 0 then
    raise exception 'references_required: add at least one reference before publishing'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger articles_require_references
  before insert or update of status on public.articles
  for each row execute function public.require_references_to_publish();
create trigger natural_therapies_require_references
  before insert or update of status on public.natural_therapies
  for each row execute function public.require_references_to_publish();

-- ...and can't lose their last reference while published.
create or replace function public.keep_last_reference()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  needs_reference boolean;
  remaining integer;
begin
  if old.article_id is not null then
    select a.status = 'published' and a.evidence_level is not null into needs_reference
    from public.articles a where a.id = old.article_id;
    select count(*) into remaining from public.content_references
    where article_id = old.article_id and id <> old.id;
  else
    select t.status = 'published' into needs_reference
    from public.natural_therapies t where t.id = old.therapy_id;
    select count(*) into remaining from public.content_references
    where therapy_id = old.therapy_id and id <> old.id;
  end if;
  -- A missing parent means it is being deleted (cascade): allow.
  if coalesce(needs_reference, false) and remaining = 0 then
    raise exception 'references_required: published content must keep at least one reference'
      using errcode = 'check_violation';
  end if;
  return old;
end;
$$;

create trigger content_references_keep_last
  before delete on public.content_references
  for each row execute function public.keep_last_reference();

-- ---------------------------------------------------------------------------
-- News and research (filled by the scheduled ingest job)
-- ---------------------------------------------------------------------------
create table public.news_sources (
  id              uuid primary key default gen_random_uuid(),
  name            text not null unique check (char_length(name) between 1 and 120),
  kind            text not null check (kind in ('rss', 'europepmc')),
  category        text not null check (category in ('news', 'research')),
  feed_url        text check (feed_url ~ '^https://' and char_length(feed_url) <= 1000),
  query           text check (char_length(query) between 1 and 1000),
  homepage        text check (homepage ~ '^https://' and char_length(homepage) <= 1000),
  -- Nothing is fetched until an editor approves the source.
  enabled         boolean not null default false,
  -- Items from trusted sources can appear straight away; otherwise they wait as drafts.
  auto_publish    boolean not null default false,
  last_fetched_at timestamptz,
  last_status     text check (last_status in ('ok', 'error')),
  last_error      text check (char_length(last_error) <= 500),
  review_note     text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint news_sources_kind_fields check (
    (kind = 'rss' and feed_url is not null) or (kind = 'europepmc' and query is not null))
);

create trigger news_sources_set_updated_at
  before update on public.news_sources
  for each row execute function public.set_updated_at();

create table public.news_items (
  id            uuid primary key default gen_random_uuid(),
  source_id     uuid not null references public.news_sources (id) on delete cascade,
  guid          text not null check (char_length(guid) between 1 and 500),
  title         text not null check (char_length(title) between 1 and 300),
  summary       text check (char_length(summary) <= 1000),
  url           text not null check (url ~ '^https?://' and char_length(url) <= 1000),
  published_at  timestamptz not null,
  kind          text not null check (kind in ('news', 'research')),
  study_type    text check (study_type in (
                  'meta-analysis', 'systematic-review', 'randomised-trial', 'review', 'observational',
                  'preprint', 'other')),
  journal       text check (char_length(journal) <= 300),
  status        public.content_status not null default 'draft',
  created_at    timestamptz not null default now(),
  unique (source_id, guid),
  constraint news_items_research_has_type check (kind = 'news' or study_type is not null)
);

create index news_items_feed_idx on public.news_items (status, kind, published_at desc);

-- ---------------------------------------------------------------------------
-- Podcasts (curated by editors from Apple Podcasts / Spotify search)
-- ---------------------------------------------------------------------------
create table public.podcasts (
  id                    uuid primary key default gen_random_uuid(),
  provider              text not null check (provider in ('apple', 'spotify')),
  external_id           text not null check (char_length(external_id) between 1 and 100),
  title                 text not null check (char_length(title) between 1 and 300),
  publisher             text check (char_length(publisher) <= 300),
  description           text check (char_length(description) <= 4000),
  artwork_url           text check (artwork_url ~ '^https://' and char_length(artwork_url) <= 1000),
  external_url          text not null check (external_url ~ '^https://' and char_length(external_url) <= 1000),
  editor_note           text check (char_length(editor_note) <= 500),
  status                public.content_status not null default 'draft',
  published_at          timestamptz,
  added_by              uuid references auth.users (id) on delete set null,
  episodes_refreshed_at timestamptz,
  refresh_error         text check (char_length(refresh_error) <= 500),
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  unique (provider, external_id),
  constraint podcasts_published_has_date check (status <> 'published' or published_at is not null)
);

create index podcasts_status_idx on public.podcasts (status, title);

create trigger podcasts_set_updated_at
  before update on public.podcasts
  for each row execute function public.set_updated_at();

create table public.podcast_episodes (
  id               uuid primary key default gen_random_uuid(),
  podcast_id       uuid not null references public.podcasts (id) on delete cascade,
  external_id      text not null check (char_length(external_id) between 1 and 200),
  title            text not null check (char_length(title) between 1 and 300),
  summary          text check (char_length(summary) <= 2000),
  published_at     timestamptz,
  duration_seconds integer check (duration_seconds between 0 and 86400),
  external_url     text not null check (external_url ~ '^https://' and char_length(external_url) <= 1000),
  created_at       timestamptz not null default now(),
  unique (podcast_id, external_id)
);

create index podcast_episodes_podcast_idx on public.podcast_episodes (podcast_id, published_at desc);

-- ---------------------------------------------------------------------------
-- Members' affirmations: saved editorial ones, and their own words
-- ---------------------------------------------------------------------------
create table public.user_affirmations (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users (id) on delete cascade,
  affirmation_id uuid references public.affirmations (id) on delete cascade,
  body           text check (char_length(body) between 1 and 280),
  created_at     timestamptz not null default now(),
  unique (user_id, affirmation_id),
  constraint user_affirmations_one_source check (num_nonnulls(affirmation_id, body) = 1)
);

create index user_affirmations_user_idx on public.user_affirmations (user_id, created_at desc);

-- Saved articles, therapies and podcasts use the existing favourites table.
alter table public.favourites drop constraint favourites_content_type_check;
alter table public.favourites add constraint favourites_content_type_check
  check (content_type in ('activity', 'recipe', 'article', 'therapy', 'podcast'));

-- =============================================================================
-- Row Level Security
-- =============================================================================
alter table public.articles           enable row level security;
alter table public.natural_therapies  enable row level security;
alter table public.content_references enable row level security;
alter table public.news_sources       enable row level security;
alter table public.news_items         enable row level security;
alter table public.podcasts           enable row level security;
alter table public.podcast_episodes   enable row level security;
alter table public.user_affirmations  enable row level security;

revoke all on public.articles, public.natural_therapies, public.content_references, public.news_sources,
  public.news_items, public.podcasts, public.podcast_episodes, public.user_affirmations
  from anon, authenticated;
revoke all on function public.require_references_to_publish() from public, anon, authenticated;
revoke all on function public.keep_last_reference() from public, anon, authenticated;

-- Editorial tables: members read what is published; editors manage everything.
do $$
declare
  t text;
begin
  foreach t in array array['articles', 'natural_therapies', 'news_items', 'podcasts']
  loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "%1$s: members read published" on public.%1$I for select to authenticated using (status = ''published'' or public.has_role(''editor''))', t);
    execute format('create policy "%1$s: editors insert" on public.%1$I for insert to authenticated with check (public.has_role(''editor''))', t);
    execute format('create policy "%1$s: editors update" on public.%1$I for update to authenticated using (public.has_role(''editor'')) with check (public.has_role(''editor''))', t);
    execute format('create policy "%1$s: editors delete" on public.%1$I for delete to authenticated using (public.has_role(''editor''))', t);
  end loop;
end $$;

-- Child tables follow their parent's visibility.
grant select, insert, update, delete on public.content_references, public.podcast_episodes,
  public.news_sources to authenticated;

create policy "content_references: members read published" on public.content_references
  for select to authenticated using (
    public.has_role('editor')
    or exists (select 1 from public.articles a where a.id = article_id and a.status = 'published')
    or exists (select 1 from public.natural_therapies t where t.id = therapy_id and t.status = 'published'));
create policy "podcast_episodes: members read published" on public.podcast_episodes
  for select to authenticated using (
    public.has_role('editor')
    or exists (select 1 from public.podcasts p where p.id = podcast_id and p.status = 'published'));
-- Members see a source's name and homepage (for attribution) once it is approved.
create policy "news_sources: members read enabled" on public.news_sources
  for select to authenticated using (enabled or public.has_role('editor'));

do $$
declare
  t text;
begin
  foreach t in array array['content_references', 'podcast_episodes', 'news_sources']
  loop
    execute format('create policy "%1$s: editors insert" on public.%1$I for insert to authenticated with check (public.has_role(''editor''))', t);
    execute format('create policy "%1$s: editors update" on public.%1$I for update to authenticated using (public.has_role(''editor'')) with check (public.has_role(''editor''))', t);
    execute format('create policy "%1$s: editors delete" on public.%1$I for delete to authenticated using (public.has_role(''editor''))', t);
  end loop;
end $$;

-- user_affirmations: owner-only, and saved ones must be published.
grant select, insert, delete on public.user_affirmations to authenticated;
create policy "user_affirmations: owner can read" on public.user_affirmations
  for select to authenticated using (user_id = (select auth.uid()));
create policy "user_affirmations: owner can insert" on public.user_affirmations
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "user_affirmations: owner can delete" on public.user_affirmations
  for delete to authenticated using (user_id = (select auth.uid()));
create policy "user_affirmations: saved must be published" on public.user_affirmations
  as restrictive for insert to authenticated
  with check (affirmation_id is null or exists (
    select 1 from public.affirmations a where a.id = affirmation_id and a.status = 'published'));
