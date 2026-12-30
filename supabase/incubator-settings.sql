-- Incubator reveal campaign V1. Run once in the Spectre Rex Supabase SQL editor.
-- No public campaign is activated by this migration; the existing egg remains.
begin;
create table if not exists public.incubator_settings (
  id integer primary key default 1 check (id = 1),
  config jsonb not null check (jsonb_typeof(config) = 'object'),
  revision integer not null default 0 check (revision >= 0),
  updated_at timestamptz not null default now()
);
alter table public.incubator_settings enable row level security;
revoke all on table public.incubator_settings from PUBLIC, anon, authenticated;
-- No PostgREST policy; only the trusted server connection reads/writes.
insert into public.incubator_settings (id, config) values (1,
  '{"enabled":false,"heading":"Something is hatching.","intro":"Something is taking shape behind the shell.","palette":"ice","unlockedCount":0,"stages":[]}'::jsonb
) on conflict (id) do nothing;
commit;
