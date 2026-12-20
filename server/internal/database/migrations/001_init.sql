-- Mukky Money schema (Supabase PostgreSQL), one consolidated migration.
-- Every object is prefixed money_ so it can share a database with other apps.
-- Safe to run on every start (`go run ./cmd/api -migrate`): everything is "if not exists" / "or replace".

create extension if not exists pgcrypto;

create table if not exists public.money_profiles (
  id                uuid primary key references auth.users(id) on delete cascade,
  display_name      text not null default '',
  monthly_budget    numeric(12,2) check (monthly_budget is null or monthly_budget >= 0),
  salary            numeric(12,2) check (salary is null or salary >= 0), -- for the 50-30-20 planner; NULL = not saved yet
  -- default accounts are created once per user, so a user who deletes them all is not given them back
  accounts_seeded   boolean not null default false,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- user_id IS NULL = default category shared by everyone
create table if not exists public.money_categories (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references public.money_profiles(id) on delete cascade,
  key         text not null,
  name        text not null,
  kind        text not null check (kind in ('expense','income')),
  sort_order  int  not null default 0,
  unique (user_id, key)
);
create unique index if not exists money_categories_default_key on public.money_categories(key) where user_id is null;

-- cash / bank / e-wallet ... per user
create table if not exists public.money_accounts (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references public.money_profiles(id) on delete cascade,
  name             text not null check (char_length(btrim(name)) between 1 and 24),
  tone             text not null default 'yellow' check (tone in ('yellow','mint','pink','sky','violet','orange')),
  sort_order       int  not null default 0,
  opening_balance  numeric(12,2) not null default 0,
  created_at       timestamptz not null default now()
);
create index if not exists money_accounts_user on public.money_accounts(user_id, sort_order, created_at);

-- deleting an account keeps the history: the transaction just loses its account
create table if not exists public.money_transactions (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.money_profiles(id) on delete cascade,
  category_id   uuid not null references public.money_categories(id),
  account_id    uuid references public.money_accounts(id) on delete set null,
  kind          text not null check (kind in ('expense','income')),
  amount        numeric(12,2) not null check (amount > 0),
  title         text not null default '',
  occurred_on   date not null,
  created_at    timestamptz not null default now()
);
create index if not exists money_transactions_user_date on public.money_transactions(user_id, occurred_on desc);
create index if not exists money_transactions_account on public.money_transactions(account_id) where account_id is not null;

-- a transfer is not income or expense: it only moves balances between a user's own accounts.
-- deleting an account deletes the transfers that touch it.
create table if not exists public.money_transfers (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.money_profiles(id) on delete cascade,
  from_account  uuid not null references public.money_accounts(id) on delete cascade,
  to_account    uuid not null references public.money_accounts(id) on delete cascade,
  amount        numeric(12,2) not null check (amount > 0),
  note          text not null default '' check (char_length(note) <= 80),
  occurred_on   date not null,
  created_at    timestamptz not null default now(),
  check (from_account <> to_account)
);
create index if not exists money_transfers_user_date on public.money_transfers(user_id, occurred_on desc, created_at desc);
create index if not exists money_transfers_from on public.money_transfers(from_account);
create index if not exists money_transfers_to on public.money_transfers(to_account);

-- Recurring entries (rent, subscriptions, instalments). The API turns due rules into real transactions
-- when the app is opened (GET /me); there is no cron job.
create table if not exists public.money_recurring_rules (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.money_profiles(id) on delete cascade,
  kind          text not null check (kind in ('expense','income')),
  category_id   uuid not null references public.money_categories(id) on delete cascade,
  account_id    uuid references public.money_accounts(id) on delete set null,
  amount        numeric(12,2) not null check (amount > 0),
  title         text not null default '' check (char_length(title) <= 80),
  day_of_month  int  not null check (day_of_month between 1 and 31),
  next_due      date not null,
  active        boolean not null default true,
  created_at    timestamptz not null default now()
);
create index if not exists money_recurring_user on public.money_recurring_rules(user_id, created_at);
create index if not exists money_recurring_due on public.money_recurring_rules(next_due) where active;

-- the Go backend connects with a server role; block direct PostgREST access.
alter table public.money_profiles        enable row level security;
alter table public.money_categories      enable row level security;
alter table public.money_accounts        enable row level security;
alter table public.money_transactions    enable row level security;
alter table public.money_transfers       enable row level security;
alter table public.money_recurring_rules enable row level security;

create or replace function public.money_handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.money_profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)))
  on conflict do nothing;
  return new;
end; $$;

drop trigger if exists money_on_auth_user_created on auth.users;
create trigger money_on_auth_user_created after insert on auth.users
  for each row execute function public.money_handle_new_user();

insert into public.money_categories (key, name, kind, sort_order) values
  ('food','อาหาร','expense',1),
  ('travel','เดินทาง','expense',2),
  ('shopping','ช้อปปิ้ง','expense',3),
  ('family','ครอบครัว','expense',4),
  ('trip','ท่องเที่ยว','expense',5),
  ('debt','หนี้','expense',6),
  ('saving','เงินออม','expense',7),
  ('subscription','สมาชิก/บันเทิง','expense',8),
  ('other','รายจ่ายอื่นๆ','expense',9),
  ('salary','เงินเดือน','income',1),
  ('side','รายได้เสริม','income',2),
  ('owed','เงินค้าง','income',3)
on conflict do nothing;
