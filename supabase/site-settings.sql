-- Site Settings V1. Run once in the Supabase SQL editor after reviewing.
-- Idempotent; preserves any recorded settings on re-run. No credentials or
-- routing settings. Public reads use the existing server DB connection;
-- browser clients cannot read or mutate the table through PostgREST.

begin;
create table if not exists public.site_settings (
  id integer primary key default 1 check (id = 1),
  show_signal_dates boolean not null default false,
  seo_title text not null check (char_length(seo_title) between 1 and 120),
  seo_description text not null check (char_length(seo_description) between 1 and 320),
  share_image text not null check (char_length(share_image) between 1 and 2048),
  footer_tagline text not null check (char_length(footer_tagline) between 1 and 220),
  general_email text not null check (char_length(general_email) between 1 and 254),
  support_email text not null check (char_length(support_email) between 1 and 254),
  press_email text not null check (char_length(press_email) between 1 and 254),
  business_email text not null check (char_length(business_email) between 1 and 254),
  instagram_url text not null default '' check (char_length(instagram_url) <= 2048),
  youtube_url text not null default '' check (char_length(youtube_url) <= 2048),
  x_url text not null default '' check (char_length(x_url) <= 2048),
  linkedin_url text not null default '' check (char_length(linkedin_url) <= 2048),
  updated_at timestamptz not null default now()
);

alter table public.site_settings enable row level security;
revoke all on table public.site_settings from PUBLIC, anon, authenticated;
-- No client role policies. The trusted server DB connection (table owner)
-- reads and writes after the application's separate admin authorization.

insert into public.site_settings
  (id, show_signal_dates, seo_title, seo_description, share_image, footer_tagline,
   general_email, support_email, press_email, business_email)
values (
  1, false,
  'Spectre Rex Studios | Independent Game Development Studio, India',
  'Independent game development studio in Gurugram, India. Spectre Rex Studios creates games and prototypes, game art, UI/UX and web experiences.',
  '/assets/og.png',
  'An independent game studio crafting memorable games and digital experiences — bold ideas, built pixel by pixel.',
  'hello@spectrerex.com', 'support@spectrerex.com', 'press@spectrerex.com', 'work@spectrerex.com'
)
on conflict (id) do nothing;
commit;
