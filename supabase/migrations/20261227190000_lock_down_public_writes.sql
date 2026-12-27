-- Run only after /api/admin-results is live in production: until then the
-- admin panel's approve/delete buttons depend on the policies dropped here.
begin;

-- Anyone holding the public anon key could change or delete any row.
drop policy "Allow anon delete on results" on public.results;
drop policy "Update table" on public.results;
drop policy "Update table" on public.riders;

-- Map images are uploaded through /api/admin-map-upload (service role).
drop policy "Admin can upload map images" on storage.objects;
drop policy "Admin can replace map images" on storage.objects;

-- New runs must wait for approval.
drop policy "Enable insert for anon and auth users" on public.results;
create policy "submit unapproved results" on public.results
  for insert to anon, authenticated with check (approved is false);

-- The submit form also creates riders and maps; let signed-in users use it.
create policy "authenticated insert riders" on public.riders for insert to authenticated with check (true);
create policy "authenticated insert maps" on public.maps for insert to authenticated with check (true);

commit;
