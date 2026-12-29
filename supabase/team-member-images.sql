-- Optional Team card image override. Run after team-members.sql.
-- Idempotent additive migration: existing roster, order, stats, visibility,
-- generated glyph seeds and media objects are untouched.
begin;
alter table public.team_members add column if not exists image_url text;
alter table public.team_members add column if not exists image_alt text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.team_members'::regclass
      and conname = 'team_members_image_pair_check'
  ) then
    alter table public.team_members add constraint team_members_image_pair_check
      check (
        (image_url is null and image_alt is null)
        or (image_url is not null and image_alt is not null
          and char_length(image_url) between 1 and 2048
          and char_length(image_alt) between 1 and 160)
      );
  end if;
end $$;
commit;
