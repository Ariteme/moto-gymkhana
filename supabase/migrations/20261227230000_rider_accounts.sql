-- Step 1 of 2: adds accounts for riders. Changes nothing for the code already
-- in production, so run it BEFORE deploying the code that uses it.
begin;

-- Which rider a signed-in user is. Kept apart from riders, which is public.
create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  rider_id uuid unique references public.riders (id) on delete set null,
  -- "This is me" for an existing rider, waiting for an admin to confirm
  claimed_rider_id uuid references public.riders (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint profiles_rider_or_claim check (rider_id is null or claimed_rider_id is null)
);
alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
create policy "read own profile" on public.profiles
  for select to authenticated using (user_id = (select auth.uid()));

alter table public.results
  add column rejected boolean not null default false,
  add column reject_reason text,
  add constraint results_not_approved_and_rejected check (not (approved and rejected));

create policy "submit own results" on public.results
  for insert to authenticated with check (
    approved is false and rejected is false and reject_reason is null
    and rider_id = (select p.rider_id from public.profiles p where p.user_id = (select auth.uid()))
    and exists (select 1 from public.maps m where m.name = map_name)
    and (bike is null or length(bike) <= 60)
    and (youtube_url is null or (length(youtube_url) <= 300
      and youtube_url ~ '^https://(youtu\.be|((www|m)\.)?youtube\.com)/'))
  );
create policy "delete own unapproved results" on public.results
  for delete to authenticated using (
    approved is false
    and rider_id = (select p.rider_id from public.profiles p where p.user_id = (select auth.uid()))
  );

-- Riders may change their own bike, nothing else
revoke update on public.riders from anon, authenticated;
grant update (bike) on public.riders to authenticated;
create policy "update own bike" on public.riders
  for update to authenticated
  using (id = (select p.rider_id from public.profiles p where p.user_id = (select auth.uid())))
  with check (
    id = (select p.rider_id from public.profiles p where p.user_id = (select auth.uid()))
    and (bike is null or length(bike) <= 60)
  );

-- Creates a new rider for the signed-in user.
-- A taken name fails with unique_violation (23505); the page then offers a claim.
create function public.create_rider_profile(rider_name text, rider_bike text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  clean_name text := btrim(regexp_replace(rider_name, '\s+', ' ', 'g'));
  clean_bike text := nullif(btrim(rider_bike), '');
  new_id uuid;
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  if clean_name is null or length(clean_name) not between 2 and 40
    or clean_name ~ '[[:cntrl:]<>/\\%?#@:]' then raise exception 'invalid_name'; end if;
  if length(clean_bike) > 60 then raise exception 'invalid_bike'; end if;
  if exists (select 1 from public.profiles where user_id = uid and rider_id is not null)
    then raise exception 'already_has_rider'; end if;

  insert into public.riders (name, bike) values (clean_name, clean_bike) returning id into new_id;
  insert into public.profiles (user_id, rider_id) values (uid, new_id)
    on conflict (user_id) do update set rider_id = new_id, claimed_rider_id = null
    where public.profiles.rider_id is null;
  if not found then raise exception 'already_has_rider'; end if;
  return new_id;
end $$;

-- Asks an admin to link an existing rider to the signed-in user
create function public.claim_rider(target uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  if not exists (select 1 from public.riders where id = target) then raise exception 'rider_not_found'; end if;
  if exists (select 1 from public.profiles where rider_id = target) then raise exception 'rider_taken'; end if;

  insert into public.profiles (user_id, claimed_rider_id) values (uid, target)
    on conflict (user_id) do update set claimed_rider_id = target
    where public.profiles.rider_id is null;
  if not found then raise exception 'already_has_rider'; end if;
end $$;

revoke execute on function public.create_rider_profile(text, text), public.claim_rider(uuid) from public, anon;
grant execute on function public.create_rider_profile(text, text), public.claim_rider(uuid) to authenticated;

commit;
