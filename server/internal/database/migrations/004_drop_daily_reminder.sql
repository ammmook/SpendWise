-- The daily-reminder switch was removed from the app; drop its column.
-- Run this only after the API that no longer reads daily_reminder is deployed.
alter table public.profiles drop column if exists daily_reminder;
