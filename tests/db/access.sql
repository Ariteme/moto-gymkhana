-- Who may do what after both rider-accounts migrations. Any failed check aborts.
create schema t;
grant usage on schema t to public;
create function t.act(who text, uid text default '') returns void language plpgsql as
  $$ begin perform set_config('request.jwt.claim.sub', uid, false); perform set_config('role', who, false); end $$;
create function t.ok(cond boolean, what text) returns void language plpgsql as
  $$ begin if cond is not true then raise exception 'FAILED: %', what; end if; raise notice 'ok: %', what; end $$;
-- Runs a statement that must fail with the given error text
create function t.denied(stmt text, expected text, what text) returns void language plpgsql as $$
begin
  begin execute stmt;
  exception when others then
    if sqlerrm !~ expected then raise exception 'FAILED: % (unexpected error: %)', what, sqlerrm; end if;
    raise notice 'ok: %', what; return;
  end;
  raise exception 'FAILED: % (was allowed)', what;
end $$;
\set a '00000000-0000-0000-0000-00000000000a'
\set b '00000000-0000-0000-0000-00000000000b'

select t.ok((select count(*) = 5 from maps where name in ('8 GP', 'Pita GP', 'Rotations GP', 'Shiso GP', 'Umigame GP')), 'all base figures exist');
select t.ok((select count(*) = 0 from maps where name = '8GP') and (select image_url = 'own8.jpg' from maps where name = '8 GP'), '8GP became 8 GP and kept its picture');
select t.ok((select count(*) = 1 from results where map_name = '8 GP') and (select count(*) = 0 from results where map_name = '8GP'), 'runs moved to 8 GP');

select t.act('anon');
select t.denied($$insert into results (rider_id, map_name, lap_time, approved) select id, 'Pita GP', 40, false from riders$$, 'permission denied', 'guest cannot submit');
select t.denied($$insert into riders (name) values ('Ghost')$$, 'row-level security', 'guest cannot add a rider');
select t.denied($$insert into maps (name) values ('Fake')$$, 'row-level security', 'guest cannot add a map');
select t.denied($$select create_rider_profile('Ghost')$$, 'permission denied', 'guest cannot create a profile');
select t.denied($$select * from profiles$$, 'permission denied', 'guest cannot read profiles');

select t.act('authenticated', :'a');
select t.denied($$insert into results (rider_id, map_name, lap_time, approved) select id, 'Pita GP', 40, false from riders$$, 'row-level security', 'no submitting without a profile');
select t.denied($$select create_rider_profile('old rider')$$, 'unique_rider_name', 'taken name is refused, ignoring case');
select t.denied($$select create_rider_profile(' x ')$$, 'invalid_name', 'too short name is refused');
select t.denied($$select create_rider_profile('a/b')$$, 'invalid_name', 'name with a slash is refused');
select t.ok(create_rider_profile('  Антон   Тест ', 'xsr700') is not null, 'user A creates a profile');
select t.ok((select count(*) = 1 from riders where name = 'Антон Тест'), 'name is cleaned up');
select t.denied($$select create_rider_profile('Second')$$, 'already_has_rider', 'one rider per user');
select t.denied($$select claim_rider('10000000-0000-0000-0000-000000000001')$$, 'already_has_rider', 'no claiming with a rider already linked');
insert into results (rider_id, map_name, lap_time, bike, youtube_url, approved)
  select rider_id, 'Pita GP', 45, 'XSR700', 'https://youtu.be/abc', false from profiles;
select t.ok((select count(*) = 1 from results where not approved), 'user A submits and sees the pending run');
select t.denied($$insert into results (rider_id, map_name, lap_time, approved) values ('10000000-0000-0000-0000-000000000001', 'Pita GP', 41, false)$$, 'row-level security', 'cannot submit as someone else');
select t.denied($$insert into results (rider_id, map_name, lap_time, approved) select rider_id, 'Pita GP', 41, true from profiles$$, 'row-level security', 'cannot approve own run on submit');
select t.denied($$insert into results (rider_id, map_name, lap_time, approved) select rider_id, 'Fake', 41, false from profiles$$, 'row-level security', 'map must exist');
select t.denied($$insert into results (rider_id, map_name, lap_time, approved, youtube_url) select rider_id, 'Pita GP', 41, false, 'javascript:alert(1)' from profiles$$, 'row-level security', 'video must be a YouTube link');
select t.denied($$insert into results (rider_id, map_name, lap_time, approved) select rider_id, 'Pita GP', 23333, false from profiles$$, 'lap_time', 'lap time limit');
select t.denied($$insert into results (rider_id, map_name, lap_time, approved, created_at) select rider_id, 'Pita GP', 41, false, '2020-01-01' from profiles$$, 'permission denied', 'cannot backdate');
with u as (update results set approved = true returning 1) select t.ok((select count(*) = 0 from u), 'cannot approve by update');
with u as (update riders set bike = 'mt07' returning 1) select t.ok((select count(*) = 1 from u), 'changes only own bike');
select t.denied($$update riders set name = 'X'$$, 'permission denied', 'cannot rename');
select t.denied($$insert into profiles (user_id, rider_id) values (auth.uid(), '10000000-0000-0000-0000-000000000001')$$, 'permission denied', 'cannot link a rider directly');

select t.act('authenticated', :'b');
select t.ok((select count(*) = 0 from profiles), 'user B does not see profile A');
select t.ok((select count(*) = 0 from results where not approved), 'user B does not see pending runs of A');
with d as (delete from results returning 1) select t.ok((select count(*) = 0 from d), 'user B deletes nothing');
select t.denied(format('select claim_rider(%L)', (select id from riders where name = 'Антон Тест')), 'rider_taken', 'linked rider cannot be claimed');
select claim_rider('10000000-0000-0000-0000-000000000001');
select t.ok((select rider_id is null and claimed_rider_id is not null from profiles), 'claim waits for the admin');
select t.denied($$insert into results (rider_id, map_name, lap_time, approved) values ('10000000-0000-0000-0000-000000000001', 'Pita GP', 41, false)$$, 'row-level security', 'claim alone gives no rights');
select t.ok(create_rider_profile('Rider B') is not null, 'can take a new name instead of waiting');
select t.ok((select claimed_rider_id is null from profiles), 'new name cancels the claim');

select t.act('anon');
select t.ok((select count(*) = 2 and bool_and(approved) from results), 'guest sees only approved runs');

select t.act('authenticated', :'a');
with d as (delete from results returning 1) select t.ok((select count(*) = 1 from d), 'user A deletes only own pending run');
