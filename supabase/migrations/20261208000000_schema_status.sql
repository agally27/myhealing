-- Deployment readiness: lets the server's health check confirm which
-- migration a hosted database has reached. Server (service role) only.
create or replace function public.applied_migration()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select max(version) from supabase_migrations.schema_migrations
$$;

revoke all on function public.applied_migration() from public, anon, authenticated;
grant execute on function public.applied_migration() to service_role;

comment on function public.applied_migration() is
  'Latest applied migration version, for the deployment health check. Service role only.';
