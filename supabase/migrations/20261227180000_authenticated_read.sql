-- Google sign-in switches a visitor from the "anon" role to "authenticated".
-- Read policies existed only for anon, so signed-in users saw empty pages.
create policy "authenticated select results" on public.results for select to authenticated using (true);
create policy "authenticated select riders" on public.riders for select to authenticated using (true);
create policy "authenticated select maps" on public.maps for select to authenticated using (true);
create policy "authenticated select bikes" on public.bikes for select to authenticated using (true);
create policy "authenticated select training_videos" on public.training_videos for select to authenticated using (true);
