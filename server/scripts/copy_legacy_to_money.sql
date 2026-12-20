-- One-off: copy data from the old tables (profiles, categories, accounts, ...) into the money_* tables.
-- NOT part of the embedded migrations: run it once by hand (Supabase SQL editor), after the API has started
-- once with the new 001_init.sql (so the money_* tables and the default categories exist).
-- Assumes the old schema was fully migrated (001-007). Safe to re-run: existing rows are skipped.

begin;

insert into public.money_profiles (id, display_name, monthly_budget, salary, accounts_seeded, created_at, updated_at)
select id, display_name, monthly_budget, salary, accounts_seeded, created_at, updated_at
from public.profiles
on conflict (id) do nothing;

-- default categories (user_id is null) already exist in money_categories; only the user's own ones are copied
insert into public.money_categories (id, user_id, key, name, kind, sort_order)
select id, user_id, key, name, kind, sort_order
from public.categories
where user_id is not null
on conflict (id) do nothing;

insert into public.money_accounts (id, user_id, name, tone, sort_order, opening_balance, created_at)
select id, user_id, name, tone, sort_order, opening_balance, created_at
from public.accounts
on conflict (id) do nothing;

-- old default categories have different ids than the new ones, so they are matched by key
create temp table cat_map on commit drop as
select o.id as old_id, coalesce(n.id, o.id) as new_id
from public.categories o
left join public.money_categories n on o.user_id is null and n.user_id is null and n.key = o.key;

insert into public.money_transactions (id, user_id, category_id, account_id, kind, amount, title, occurred_on, created_at)
select t.id, t.user_id, m.new_id, t.account_id, t.kind, t.amount, t.title, t.occurred_on, t.created_at
from public.transactions t
join cat_map m on m.old_id = t.category_id
on conflict (id) do nothing;

insert into public.money_transfers (id, user_id, from_account, to_account, amount, note, occurred_on, created_at)
select id, user_id, from_account, to_account, amount, note, occurred_on, created_at
from public.transfers
on conflict (id) do nothing;

insert into public.money_recurring_rules (id, user_id, kind, category_id, account_id, amount, title, day_of_month, next_due, active, created_at)
select r.id, r.user_id, r.kind, m.new_id, r.account_id, r.amount, r.title, r.day_of_month, r.next_due, r.active, r.created_at
from public.recurring_rules r
join cat_map m on m.old_id = r.category_id
on conflict (id) do nothing;

-- row counts: each old/new pair should match (a script runs in one go, so this is a report, not a gate)
select 'profiles' as t, (select count(*) from public.profiles) as old, (select count(*) from public.money_profiles) as new
union all select 'accounts',     (select count(*) from public.accounts),        (select count(*) from public.money_accounts)
union all select 'transactions', (select count(*) from public.transactions),    (select count(*) from public.money_transactions)
union all select 'transfers',    (select count(*) from public.transfers),       (select count(*) from public.money_transfers)
union all select 'recurring',    (select count(*) from public.recurring_rules), (select count(*) from public.money_recurring_rules);

commit;

-- After you have checked the app works on the new tables, remove the old ones (irreversible):
--   drop trigger if exists on_auth_user_created on auth.users;
--   drop function if exists public.handle_new_user();
--   drop table public.recurring_rules, public.transfers, public.transactions, public.accounts, public.categories, public.profiles;
