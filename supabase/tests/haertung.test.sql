begin;
create extension if not exists pgtap with schema extensions;
select plan(18);

insert into auth.users (id, email) values ('80000000-0000-0000-0000-00000000000a', 'a@h.de'), ('80000000-0000-0000-0000-00000000000b', 'b@h.de');

set local role authenticated;
set local request.jwt.claims = '{"sub":"80000000-0000-0000-0000-00000000000a","role":"authenticated"}';
select throws_ok($$ update public.profiles set display_name = repeat('x', 41) where id = auth.uid() $$, '23514', null, 'Name höchstens 40 Zeichen');
select throws_ok($$ update public.profiles set display_name = '   ' where id = auth.uid() $$, '23514', null, 'Name nicht nur Leerzeichen');
select lives_ok($$ update public.profiles set display_name = '🔥 محمد Zoë' where id = auth.uid() $$, 'Emoji und andere Schriften gehen');
select throws_ok($$ update public.profiles set avatar_path = '80000000-0000-0000-0000-00000000000b/avatar/x.jpg' where id = auth.uid() $$, '23514', null, 'kein fremdes Profilbild');
select throws_ok($$ select public.create_group('   ') $$, '23514', null, 'Clubname nicht nur Leerzeichen');
select lives_ok($$ select public.create_group('Crew') $$, 'Club gründen geht');
select throws_ok($$ insert into public.posts (user_id, taken_on, back_path, client_id)
  values (auth.uid(), public.berlin_today(), '80000000-0000-0000-0000-00000000000b/x/back.jpg', gen_random_uuid()) $$, '23514', null, 'kein Eintrag auf eine fremde Datei');
select lives_ok($$ insert into public.posts (user_id, taken_on, back_path, client_id)
  values (auth.uid(), public.berlin_today() - 3, auth.uid() || '/x/back.jpg', gen_random_uuid()) $$, 'Foto von vor drei Tagen geht noch');
select throws_ok($$ insert into public.posts (user_id, taken_on, back_path, client_id)
  values (auth.uid(), public.berlin_today() - 4, auth.uid() || '/y/back.jpg', gen_random_uuid()) $$, 'P0001', 'Foto ist zu alt', 'älter nicht mehr');
select throws_ok($$ insert into public.group_invites (token, group_id, created_by, expires_at) select 'kurz', id, auth.uid(), now() + interval '1 day' from public.groups $$, '42501', null, 'Einladung braucht einen langen Schlüssel');
select throws_ok($$ insert into public.group_invites (token, group_id, created_by, expires_at) select repeat('a', 32), id, auth.uid(), now() + interval '1 year' from public.groups $$, '42501', null, 'Einladung läuft ab');
select throws_ok($$ insert into public.error_log (message, user_id) values ('x', '80000000-0000-0000-0000-00000000000b') $$, '42501', null, 'keine Fehlermeldung unter fremdem Namen');

set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select lives_ok($$ insert into public.error_log (message) values ('vor der Anmeldung') $$, 'Fehlermeldung ohne Anmeldung geht');
select throws_ok($$ insert into public.error_log (message) values (repeat('x', 3000)) $$, '23514', null, 'Fehlermeldung hat eine Grenze');
select throws_ok($$ select * from public.profiles $$, '42501', null, 'ohne Anmeldung nichts lesen');
select throws_ok($$ select public.shares_group('80000000-0000-0000-0000-00000000000a', '80000000-0000-0000-0000-00000000000b') $$, '42501', null, 'ohne Anmeldung nicht fragen, wer mit wem trainiert');

reset role;
insert into public.error_log (message) select 'flut' from generate_series(1, 400);
select is((select count(*)::int from public.error_log where created_at > now() - interval '1 hour'), 300, 'höchstens 300 Fehlermeldungen in der Stunde');
select is((select allowed_mime_types from storage.buckets where id = 'photos'), array['image/jpeg'], 'Fotos nur als JPEG');

select * from finish();
rollback;
