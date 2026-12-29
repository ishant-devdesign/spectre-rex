-- Team roster V1. Run once after reviewing, in Supabase SQL Editor.
-- Safe to repeat: only a newly created table gets the original three cards.
-- Existing edited/hidden/removed cards are not reset or re-introduced.
begin;
do $$
begin
  if to_regclass('public.team_members') is null then
    create table public.team_members (
      id uuid primary key default gen_random_uuid(),
      initials text not null check (initials ~ '^[A-Z0-9]{1,4}$'),
      name text not null check (char_length(name) between 1 and 80),
      role text not null check (char_length(role) between 1 and 100),
      description text not null check (char_length(description) between 1 and 300),
      design integer not null check (design between 0 and 5),
      code integer not null check (code between 0 and 5),
      dragon integer not null check (dragon between 0 and 5),
      flavor text not null check (char_length(flavor) between 1 and 150),
      seed integer not null check (seed >= 0),
      active boolean not null default true,
      sort_order integer not null default 0 check (sort_order >= 0),
      updated_at timestamptz not null default now()
    );
    insert into public.team_members
      (id, initials, name, role, description, design, code, dragon, flavor, seed, active, sort_order)
    values
      ('7d32386f-6ffa-4194-a936-3ab4174de101', 'IK', 'Ishant Kumar', 'Lead Creative / Frontend',
        'Leads visual identity, creative direction and frontend.', 5, 4, 5, 'Speaks fluent pixel.', 777, true, 0),
      ('7d32386f-6ffa-4194-a936-3ab4174de102', 'AM', 'Amul', 'Game Developer',
        'Builds gameplay systems and the logic that makes worlds move.', 3, 5, 3, 'Makes the pixels move.', 901, true, 1),
      ('7d32386f-6ffa-4194-a936-3ab4174de103', 'SU', 'Sushant', 'Game Developer',
        'Writes code, tames bugs, and keeps the builds green.', 3, 5, 4, 'Ships it when it''s ready.', 902, true, 2);
  end if;
end $$;

create index if not exists team_members_order_idx on public.team_members (sort_order, id);
alter table public.team_members enable row level security;
revoke all on table public.team_members from PUBLIC, anon, authenticated;
-- Public pages use validated server-side reads; only authenticated allowlisted
-- app administrators can mutate through the server action.
commit;
