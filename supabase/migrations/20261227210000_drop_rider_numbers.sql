-- Permanently removes race numbers and licence plates.
-- Run only after the code that no longer selects riders.number is live.
-- No CASCADE on purpose: if something still depends on these, fail and roll back.
begin;
alter table public.riders drop column plate, drop column number;
-- Holds only plates and models; the app never reads it, results.bike has the model.
drop table public.bikes;
commit;
