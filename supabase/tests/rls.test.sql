begin;
create extension if not exists pgtap with schema extensions;
select plan(13);

-- Nutzer anlegen (Trigger legt Profile an)
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@test.de'),
  ('00000000-0000-0000-0000-00000000000b', 'b@test.de'),
  ('00000000-0000-0000-0000-00000000000c', 'c@test.de');

select is((select count(*)::int from public.profiles where id in ('00000000-0000-0000-0000-00000000000a','00000000-0000-0000-0000-00000000000b','00000000-0000-0000-0000-00000000000c')), 3, 'profiles created by trigger');

-- A legt Gruppe an und lädt B ein
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
select lives_ok($$ select public.create_group('Gabriel & Freund') $$, 'A creates group');
select lives_ok($$ insert into public.group_invites(token, group_id, created_by, expires_at)
  select 'einladung-mit-32-zeichen-oder-mehr', id, auth.uid(), now() + interval '14 days' from public.groups where created_by = auth.uid() $$, 'A creates invite');
insert into public.posts (id, user_id, taken_on, back_path, client_id)
  values ('10000000-0000-0000-0000-000000000001', auth.uid(), public.berlin_today(), auth.uid() || '/x/back.jpg', '20000000-0000-0000-0000-000000000001');
select throws_ok($$ insert into public.posts (user_id, taken_on, back_path, client_id)
  values ('00000000-0000-0000-0000-00000000000b', public.berlin_today(), auth.uid() || '/x/back.jpg', gen_random_uuid()) $$,
  '42501', null, 'A cannot post as B');
select throws_ok($$ insert into public.posts (user_id, taken_on, back_path, client_id)
  values (auth.uid(), public.berlin_today(), auth.uid() || '/y/back.jpg', '20000000-0000-0000-0000-000000000001') $$,
  '23505', null, 'duplicate client_id rejected');
select lives_ok($$ update public.app_settings set value = 'false' where key = 'dual_photo_default' $$,
  'non-admin update affects nothing');
select is((select value from public.app_settings where key = 'dual_photo_default'), 'true'::jsonb, 'setting unchanged');

-- B tritt bei
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}';
select lives_ok($$ select public.join_group('einladung-mit-32-zeichen-oder-mehr') $$, 'B joins via token');
select is((select count(*)::int from public.posts), 1, 'B sees A post');

-- C sieht nichts
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated"}';
select is((select count(*)::int from public.posts), 0, 'C sees no posts');
select throws_ok($$ update public.profiles set is_admin = true where id = auth.uid() $$, '42501', null, 'cannot self-promote to admin');

-- Gruppengröße
reset role;
set local request.jwt.claims = '{}';
insert into auth.users (id, email)
  select ('00000000-0000-0000-0000-0000000001' || lpad(i::text, 2, '0'))::uuid, 'x' || i || '@t.de' from generate_series(1, 9) i;
insert into public.group_members (group_id, user_id, joined_on)
  select (select id from public.groups where created_by = '00000000-0000-0000-0000-00000000000a'), ('00000000-0000-0000-0000-0000000001' || lpad(i::text, 2, '0'))::uuid, current_date
  from generate_series(1, 8) i;
select throws_ok($$ insert into public.group_members (group_id, user_id, joined_on)
  values ((select id from public.groups where created_by = '00000000-0000-0000-0000-00000000000a'), '00000000-0000-0000-0000-000000000109', current_date) $$,
  'P0001', 'Gruppe ist voll (max. 10)', '11th member rejected');

-- Joker-Limit
insert into public.plan_sessions (id, user_id, weekday, sport, name, valid_from)
  values ('30000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', 1, 'kraft', 'Push', '2026-01-01');
insert into public.jokers (user_id, plan_session_id, for_date, reason) values
  ('00000000-0000-0000-0000-00000000000a', '30000000-0000-0000-0000-000000000001', '2026-12-07', 'krank'),
  ('00000000-0000-0000-0000-00000000000a', '30000000-0000-0000-0000-000000000001', '2026-12-14', 'krank');
select throws_ok($$ insert into public.jokers (user_id, plan_session_id, for_date, reason) values
  ('00000000-0000-0000-0000-00000000000a', '30000000-0000-0000-0000-000000000001', '2026-12-21', 'pause') $$,
  'P0001', 'Joker-Limit erreicht', 'third joker in month rejected');

select * from finish();
rollback;
