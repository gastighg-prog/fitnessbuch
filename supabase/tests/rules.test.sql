begin;
create extension if not exists pgtap with schema extensions;
select plan(10);

insert into auth.users (id, email) values
  ('40000000-0000-0000-0000-00000000000a', 'ra@test.de'),
  ('40000000-0000-0000-0000-00000000000b', 'rb@test.de');

-- Einheit für heute (Berliner Zeit) und eine fremde Einheit
insert into public.plan_sessions (id, user_id, weekday, sport, name, valid_from) values
  ('50000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-00000000000a',
     extract(isodow from (now() at time zone 'Europe/Berlin'))::int, 'kraft', 'Heute', '2020-01-01'),
  ('50000000-0000-0000-0000-000000000002', '40000000-0000-0000-0000-00000000000b',
     extract(isodow from (now() at time zone 'Europe/Berlin'))::int, 'kraft', 'Fremd', '2020-01-01');

set local role authenticated;
set local request.jwt.claims = '{"sub":"40000000-0000-0000-0000-00000000000a","role":"authenticated"}';

create temp view d as select (now() at time zone 'Europe/Berlin')::date as today;
grant select on d to authenticated;

select lives_ok(format($$ insert into public.posts (user_id, taken_on, plan_session_id, for_date, back_path, client_id)
  values (auth.uid(), %L, '50000000-0000-0000-0000-000000000001', %L, auth.uid() || '/x/back.jpg', gen_random_uuid()) $$,
  (select today from d), (select today from d)), 'post for own session today');

select throws_ok(format($$ insert into public.posts (user_id, taken_on, back_path, client_id)
  values (auth.uid(), %L, auth.uid() || '/x/back.jpg', gen_random_uuid()) $$, (select today - 5 from d)),
  'P0001', 'Foto ist zu alt', 'backdated post rejected');

select throws_ok(format($$ insert into public.posts (user_id, taken_on, back_path, client_id)
  values (auth.uid(), %L, auth.uid() || '/x/back.jpg', gen_random_uuid()) $$, (select today + 1 from d)),
  'P0001', 'Foto ist zu alt', 'future post rejected');

select throws_ok(format($$ insert into public.posts (user_id, taken_on, plan_session_id, for_date, back_path, client_id)
  values (auth.uid(), %L, '50000000-0000-0000-0000-000000000002', %L, auth.uid() || '/x/back.jpg', gen_random_uuid()) $$,
  (select today from d), (select today from d)), 'P0001', 'Einheit gehört nicht dir', 'foreign session rejected');

select throws_ok(format($$ insert into public.posts (user_id, taken_on, plan_session_id, for_date, back_path, client_id)
  values (auth.uid(), %L, '50000000-0000-0000-0000-000000000001', %L, auth.uid() || '/x/back.jpg', gen_random_uuid()) $$,
  (select today from d), (select today - 7 from d)), 'P0001', 'Ausweichtermin nur in derselben Woche', 'other week rejected');

select throws_ok(format($$ insert into public.posts (user_id, taken_on, plan_session_id, for_date, back_path, client_id)
  values (auth.uid(), %L, '50000000-0000-0000-0000-000000000001', %L, auth.uid() || '/x/back.jpg', gen_random_uuid()) $$,
  (select today from d), (select today - (extract(isodow from today)::int - 1) + ((extract(isodow from today)::int) % 7) from d)),
  'P0001', 'Einheit ist an diesem Tag nicht geplant', 'weekday mismatch rejected');

select throws_ok(format($$ insert into public.jokers (user_id, plan_session_id, for_date, reason)
  values (auth.uid(), '50000000-0000-0000-0000-000000000001', %L, 'krank') $$, (select today - 7 from d)),
  'P0001', 'Joker nur für heute oder morgen', 'past joker rejected');

-- Storage: erneutes Hochladen (upsert) in den eigenen Ordner
select lives_ok($$ insert into storage.objects (bucket_id, name, owner_id) values ('photos', '40000000-0000-0000-0000-00000000000a/p/back.jpg', auth.uid()::text) $$, 'own upload');
select lives_ok($$ update storage.objects set metadata = '{"x":1}' where name = '40000000-0000-0000-0000-00000000000a/p/back.jpg' $$, 'own overwrite');
select is((select metadata->>'x' from storage.objects where name = '40000000-0000-0000-0000-00000000000a/p/back.jpg'), '1', 'overwrite took effect');

select * from finish();
rollback;
