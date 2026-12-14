-- Recurring entries (rent, subscriptions, instalments). The API turns due rules into real transactions
-- when the app is opened (GET /me); there is no cron job.
create table if not exists public.recurring_rules (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles(id) on delete cascade,
  kind          text not null check (kind in ('expense','income')),
  category_id   uuid not null references public.categories(id) on delete cascade,
  account_id    uuid references public.accounts(id) on delete set null,
  amount        numeric(12,2) not null check (amount > 0),
  title         text not null default '' check (char_length(title) <= 80),
  day_of_month  int  not null check (day_of_month between 1 and 31),
  next_due      date not null,
  active        boolean not null default true,
  created_at    timestamptz not null default now()
);
create index if not exists recurring_user on public.recurring_rules(user_id, created_at);
create index if not exists recurring_due on public.recurring_rules(next_due) where active;
alter table public.recurring_rules enable row level security;
