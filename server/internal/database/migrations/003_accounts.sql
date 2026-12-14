-- Accounts (cash / bank / e-wallet ...) per user, and an optional account on each transaction.
create table if not exists public.accounts (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  name        text not null check (char_length(btrim(name)) between 1 and 24),
  tone        text not null default 'yellow' check (tone in ('yellow','mint','pink','sky','violet','orange')),
  sort_order  int  not null default 0,
  created_at  timestamptz not null default now()
);
create index if not exists accounts_user on public.accounts(user_id, sort_order, created_at);
alter table public.accounts enable row level security;

-- deleting an account keeps the history: the transaction just loses its account
alter table public.transactions
  add column if not exists account_id uuid references public.accounts(id) on delete set null;
create index if not exists transactions_account on public.transactions(account_id) where account_id is not null;

-- default accounts are created once per user, so a user who deletes them all is not given them back
alter table public.profiles add column if not exists accounts_seeded boolean not null default false;

insert into public.accounts (user_id, name, tone, sort_order)
select p.id, d.name, d.tone, d.ord
from public.profiles p
cross join (values ('เงินสด','yellow',1), ('บัญชีธนาคาร','mint',2)) as d(name, tone, ord)
where not p.accounts_seeded;

update public.profiles set accounts_seeded = true where not accounts_seeded;
