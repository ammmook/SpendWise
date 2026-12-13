-- Monthly salary the user enters for the 50-30-20 planner. NULL = not saved yet.
alter table public.profiles
  add column if not exists salary numeric(12,2) check (salary is null or salary >= 0);
