-- The withholding-tax field was removed from the app; drop its column.
-- Run this only after the API that no longer reads tax_withheld is deployed.
alter table public.transactions drop column if exists tax_withheld;
