-- The deployment health check's migration probe is server-only.
begin;
create extension if not exists pgtap with schema extensions;
select plan(4);

set local role anon;
select throws_ok('select public.applied_migration()', '42501', null, 'anon cannot read the schema version');
reset role;
set local role authenticated;
select throws_ok('select public.applied_migration()', '42501', null, 'members cannot read the schema version');
reset role;
create temp table latest as select max(version) as v from supabase_migrations.schema_migrations;
grant select on latest to service_role;
set local role service_role;
select ok(public.applied_migration() is not null, 'the server can read the schema version');
select is(public.applied_migration(), (select v from latest), 'it reports the latest applied migration');
reset role;

select * from finish();
rollback;
