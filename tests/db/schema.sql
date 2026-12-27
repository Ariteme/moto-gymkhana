-- Local stand-in for the production database as it was before rider accounts.
-- Used only by run.sh, never against Supabase.
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create schema auth;
create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth, public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;

create table public.riders (
  id uuid primary key default gen_random_uuid(), name text not null constraint unique_rider_name unique,
  created_at timestamp default now(), bike text);
create unique index unique_rider_name_lower on public.riders (lower(name));
create table public.maps (
  id uuid primary key default gen_random_uuid(), name text not null unique,
  created_at timestamptz default now(), image_url text);
create table public.results (
  id uuid primary key default gen_random_uuid(), rider_id uuid references public.riders (id) on delete cascade,
  map_name text not null, lap_time double precision not null check (lap_time between 10 and 600),
  bike text, youtube_url text, approved boolean default false, created_at timestamp default now(), bike_normalized text);
create function public.normalize_bike() returns trigger language plpgsql as
  $$ begin new.bike_normalized := lower(new.bike); return new; end $$;
create trigger bike_normalizer before insert or update on public.results
  for each row execute function public.normalize_bike();
create unique index unique_result_entry on public.results (rider_id, map_name, bike_normalized, lap_time);

alter table public.riders enable row level security;
alter table public.maps enable row level security;
alter table public.results enable row level security;
create policy "Enable insert for anon users" on public.riders for insert to anon with check (true);
create policy "Enable read access for anon users" on public.riders for select to anon using (true);
create policy "authenticated insert riders" on public.riders for insert to authenticated with check (true);
create policy "authenticated select riders" on public.riders for select to authenticated using (true);
create policy "Enable read access for anon users" on public.results for select to anon using (true);
create policy "authenticated select results" on public.results for select to authenticated using (true);
create policy "submit unapproved results" on public.results for insert to anon, authenticated with check (approved is false);
create policy "anon insert maps" on public.maps for insert to anon with check (true);
create policy "anon select maps" on public.maps for select to anon using (true);
create policy "authenticated insert maps" on public.maps for insert to authenticated with check (true);
create policy "authenticated select maps" on public.maps for select to authenticated using (true);

insert into auth.users values ('00000000-0000-0000-0000-00000000000a', 'a@example.com'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.com');
insert into public.maps (name, image_url) values ('Pita GP', 'own.jpg'), ('8GP', 'own8.jpg');
insert into public.riders (id, name) values ('10000000-0000-0000-0000-000000000001', 'Old Rider');
insert into public.results (rider_id, map_name, lap_time, approved) values
  ('10000000-0000-0000-0000-000000000001', 'Pita GP', 50, true),
  ('10000000-0000-0000-0000-000000000001', '8GP', 30, true);
