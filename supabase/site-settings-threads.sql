-- Site Settings V2: independent Threads profile URL.
-- Apply after site-settings.sql, before deploying the updated application.
-- Additive and idempotent; existing rows and the historical x_url column
-- are deliberately left intact. Existing RLS and grants are unchanged.
begin;
alter table public.site_settings
  add column if not exists threads_url text not null default ''
  check (char_length(threads_url) <= 2048);
commit;
