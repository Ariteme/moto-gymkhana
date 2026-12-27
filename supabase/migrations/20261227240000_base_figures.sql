-- The five base figures must exist in maps: runs are accepted only for maps listed there.
-- Safe for the code already in production; run BEFORE deploying the new form.
begin;

-- "8GP" and "8 GP" are the same figure
update public.results set map_name = '8 GP' where map_name = '8GP';
update public.maps set name = '8 GP' where name = '8GP';

insert into public.maps (name, image_url) values
  ('8 GP', null),
  ('Pita GP', null),
  ('Rotations GP', 'https://files.mg-cup.ru/gymkhana-cup/figures/60f594536e554.jpg'),
  ('Shiso GP', 'https://files.mg-cup.ru/gymkhana-cup/figures/5eafe7646d19b.jpg'),
  ('Umigame GP', 'https://files.mg-cup.ru/gymkhana-cup/figures/5e11b6f65373f.jpg')
on conflict (name) do nothing;

commit;
