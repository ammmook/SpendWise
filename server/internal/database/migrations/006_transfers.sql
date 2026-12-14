-- Opening balance per account, and transfers between a user's own accounts.
alter table public.accounts
  add column if not exists opening_balance numeric(12,2) not null default 0;

-- a transfer is not income or expense: it lives in its own table and only moves balances.
-- deleting an account deletes the transfers that touch it.
create table if not exists public.transfers (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles(id) on delete cascade,
  from_account  uuid not null references public.accounts(id) on delete cascade,
  to_account    uuid not null references public.accounts(id) on delete cascade,
  amount        numeric(12,2) not null check (amount > 0),
  note          text not null default '' check (char_length(note) <= 80),
  occurred_on   date not null,
  created_at    timestamptz not null default now(),
  check (from_account <> to_account)
);
create index if not exists transfers_user_date on public.transfers(user_id, occurred_on desc, created_at desc);
create index if not exists transfers_from on public.transfers(from_account);
create index if not exists transfers_to on public.transfers(to_account);
alter table public.transfers enable row level security;
