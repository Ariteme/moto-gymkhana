-- Step 2 of 2: closes anonymous submissions and hides unapproved runs.
-- Run only AFTER the code with sign-in on /submit is live: the previous form
-- and admin panel depend on the policies dropped here.
begin;

drop policy "submit unapproved results" on public.results;
drop policy "Enable insert for anon users" on public.riders;
drop policy "authenticated insert riders" on public.riders;
drop policy "anon insert maps" on public.maps;
drop policy "authenticated insert maps" on public.maps;

-- Only these columns can be set by riders (not id or created_at)
revoke insert on public.results from anon, authenticated;
grant insert (rider_id, map_name, lap_time, bike, youtube_url, approved) on public.results to authenticated;

drop policy "Enable read access for anon users" on public.results;
drop policy "authenticated select results" on public.results;
create policy "read approved results" on public.results
  for select to anon using (approved);
create policy "read approved and own results" on public.results
  for select to authenticated using (
    approved
    or rider_id = (select p.rider_id from public.profiles p where p.user_id = (select auth.uid()))
  );

commit;
