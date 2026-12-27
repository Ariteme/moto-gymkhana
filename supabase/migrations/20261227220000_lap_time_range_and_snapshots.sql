begin;

-- A typo such as 23333 must not reach the leaderboard. Keep in sync with lib/lapTime.mjs
alter table public.results
  add constraint results_lap_time_range check (lap_time between 10 and 600);

-- Last good answer from other competitions' sites, shown when they are down.
-- RLS without policies: only the server (service role) can read or write it.
create table public.external_snapshots (
  source text primary key,
  payload jsonb not null,
  fetched_at timestamptz not null
);
alter table public.external_snapshots enable row level security;

commit;
