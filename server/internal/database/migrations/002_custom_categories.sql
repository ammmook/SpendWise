-- Categories a user can make their own. Safe to run on every start, like 001.
-- The shared defaults (user_id is null) are never edited: a user's own name or picture for one lives in
-- money_category_overrides, so nobody else sees it and "คืนค่าเดิม" is just deleting that row.

alter table public.money_categories add column if not exists icon text; -- NULL = the picture named after key

create table if not exists public.money_category_overrides (
  user_id      uuid not null references public.money_profiles(id) on delete cascade,
  category_id  uuid not null references public.money_categories(id) on delete cascade,
  name         text check (name is null or char_length(btrim(name)) between 1 and 24), -- NULL = default name
  icon         text, -- NULL = default picture
  primary key (user_id, category_id)
);

-- the Go backend connects with a server role; block direct PostgREST access.
alter table public.money_category_overrides enable row level security;
