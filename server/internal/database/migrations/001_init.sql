-- Mukky Money schema (Supabase PostgreSQL). Run in Supabase SQL editor or via `go run ./cmd/api -migrate`.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id               uuid primary key references auth.users(id) on delete cascade,
  display_name     text not null default '',
  monthly_budget   numeric(12,2) check (monthly_budget is null or monthly_budget >= 0),
  daily_reminder   boolean not null default false,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- user_id IS NULL = default category shared by everyone
create table if not exists public.categories (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references public.profiles(id) on delete cascade,
  key         text not null,
  name        text not null,
  kind        text not null check (kind in ('expense','income')),
  sort_order  int  not null default 0,
  unique (user_id, key)
);
create unique index if not exists categories_default_key on public.categories(key) where user_id is null;

create table if not exists public.transactions (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles(id) on delete cascade,
  category_id   uuid not null references public.categories(id),
  kind          text not null check (kind in ('expense','income')),
  amount        numeric(12,2) not null check (amount > 0),
  title         text not null default '',
  tax_withheld  numeric(12,2) not null default 0 check (tax_withheld >= 0),
  occurred_on   date not null,
  created_at    timestamptz not null default now()
);
create index if not exists transactions_user_date on public.transactions(user_id, occurred_on desc);

-- the Go backend connects with a server role; block direct PostgREST access.
alter table public.profiles     enable row level security;
alter table public.categories   enable row level security;
alter table public.transactions enable row level security;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)))
  on conflict do nothing;
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

insert into public.categories (key, name, kind, sort_order) values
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
