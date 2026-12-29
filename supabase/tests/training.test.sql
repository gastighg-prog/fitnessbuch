begin;
create extension if not exists pgtap with schema extensions;
select plan(30);

-- A und B sind im selben Club (A hat ihn gegründet), C ist fremd
insert into auth.users (id, email) values
  ('70000000-0000-0000-0000-00000000000a', 'ta@test.de'),
  ('70000000-0000-0000-0000-00000000000b', 'tb@test.de'),
  ('70000000-0000-0000-0000-00000000000c', 'tc@test.de');
insert into public.groups (id, name, created_by) values ('71000000-0000-0000-0000-000000000001', 'Club', '70000000-0000-0000-0000-00000000000a');
insert into public.group_members (group_id, user_id) values
  ('71000000-0000-0000-0000-000000000001', '70000000-0000-0000-0000-00000000000a'),
  ('71000000-0000-0000-0000-000000000001', '70000000-0000-0000-0000-00000000000b');
insert into public.plan_sessions (id, user_id, weekday, sport, name, valid_from) values
  ('72000000-0000-0000-0000-000000000001', '70000000-0000-0000-0000-00000000000a', 1, 'kraft', 'Alt', '2026-01-01'),
  ('72000000-0000-0000-0000-000000000002', '70000000-0000-0000-0000-00000000000a', 2, 'kraft', 'Mit Joker', '2026-01-01'),
  ('72000000-0000-0000-0000-000000000003', '70000000-0000-0000-0000-00000000000b', 1, 'kraft', 'Von B', '2026-01-01');
insert into public.jokers (user_id, plan_session_id, for_date, reason) values ('70000000-0000-0000-0000-00000000000a', '72000000-0000-0000-0000-000000000002', '2026-01-06', 'pause');
insert into public.posts (id, user_id, taken_on, back_path, client_id) values
  ('73000000-0000-0000-0000-00000000000a', '70000000-0000-0000-0000-00000000000a', '2026-01-05', '70000000-0000-0000-0000-00000000000a/x/back.jpg', gen_random_uuid()),
  ('73000000-0000-0000-0000-00000000000b', '70000000-0000-0000-0000-00000000000b', '2026-01-05', '70000000-0000-0000-0000-00000000000b/x/back.jpg', gen_random_uuid());

-- A ändert den eigenen Plan
set local role authenticated;
set local request.jwt.claims = '{"sub":"70000000-0000-0000-0000-00000000000a","role":"authenticated"}';
select lives_ok($$ select public.change_plan(array['72000000-0000-0000-0000-000000000001','72000000-0000-0000-0000-000000000003']::uuid[], '2026-02-01', array['72000000-0000-0000-0000-000000000002']::uuid[],
  '[{"weekday":3,"sport":"kraft","name":"Neu","partner_ids":["70000000-0000-0000-0000-00000000000b"],"valid_from":"2026-02-02","valid_to":null,"details":{"min":45}}]') $$, 'plan is changed in one step');
select is((select valid_to from public.plan_sessions where id = '72000000-0000-0000-0000-000000000001'), '2026-02-01'::date, 'old session closed');
select is((select valid_to from public.plan_sessions where id = '72000000-0000-0000-0000-000000000002'), '2025-12-31'::date, 'session with joker is kept but never valid');
select is((select valid_to from public.plan_sessions where id = '72000000-0000-0000-0000-000000000003'), null, 'sessions of others stay untouched');
select is((select details ->> 'min' from public.plan_sessions where name = 'Neu'), '45', 'details are stored');
select is((select user_id from public.plan_sessions where name = 'Neu'), '70000000-0000-0000-0000-00000000000a'::uuid, 'new session belongs to the caller');
select lives_ok($$ select public.change_plan('{}', '2026-02-01', (select array_agg(id) from public.plan_sessions where name = 'Neu'), '[]') $$, 'removing works');
select is((select count(*) from public.plan_sessions where name = 'Neu'), 0::bigint, 'session without photo is gone');
select throws_ok($$ insert into public.plan_sessions (user_id, weekday, sport, name, valid_from, details) values (auth.uid(), 1, 'kraft', 'X', '2026-01-01', '[]') $$, '23514', null, 'details must be an object');

-- Vorlieben und Protokolle sind privat
select lives_ok($$ insert into public.training_prefs (data) values ('{"phase":"Schonplan"}') $$, 'prefs saved');
select lives_ok($$ insert into public.training_logs (id, on_date, name, sets) values (gen_random_uuid(), '2026-01-05', 'Push', '[]') $$, 'log saved');
select throws_ok($$ insert into public.training_logs (id, user_id, on_date, name, sets) values (gen_random_uuid(), '70000000-0000-0000-0000-00000000000b', '2026-01-05', 'Push', '[]') $$, '42501', null, 'no log for others');

-- Stempel
select lives_ok($$ insert into public.stamps (post_id, kind) values ('73000000-0000-0000-0000-00000000000b', 'stark') $$, 'stamp on a mate''s photo');
select throws_ok($$ insert into public.stamps (post_id, kind) values ('73000000-0000-0000-0000-00000000000a', 'stark') $$, '42501', null, 'no stamp on own photo');
select throws_ok($$ insert into public.stamps (post_id, kind) values ('73000000-0000-0000-0000-00000000000b', 'naja') $$, '23514', null, 'unknown stamp rejected');
select lives_ok($$ update public.stamps set kind = 'respekt' $$, 'stamp can be changed');

-- B sieht den Stempel, aber nichts Privates
set local request.jwt.claims = '{"sub":"70000000-0000-0000-0000-00000000000b","role":"authenticated"}';
select is((select kind from public.stamps), 'respekt', 'owner of the photo sees the stamp');
select is((select count(*) from public.training_prefs) + (select count(*) from public.training_logs), 0::bigint, 'prefs and logs of others are hidden');
select lives_ok($$ delete from public.stamps $$, 'deleting foreign stamps affects nothing');
select is((select count(*) from public.stamps), 1::bigint, 'stamp still there');

-- C ist in keinem gemeinsamen Club
set local request.jwt.claims = '{"sub":"70000000-0000-0000-0000-00000000000c","role":"authenticated"}';
select is((select count(*) from public.stamps), 0::bigint, 'strangers see no stamps');
select throws_ok($$ insert into public.stamps (post_id, kind) values ('73000000-0000-0000-0000-00000000000b', 'stark') $$, '42501', null, 'strangers cannot stamp');
select lives_ok($$ insert into public.coach_sentences (sentence) values ('was reimt sich auf hantel') $$, 'sentence saved without a person');
select is((select count(*) from public.coach_sentences), 0::bigint, 'only admins read sentences');

-- A löscht das Konto: der Club geht an B, Eigenes ist weg, auch die Fehlermeldungen
insert into public.error_log (message) values ('von C');
set local request.jwt.claims = '{"sub":"70000000-0000-0000-0000-00000000000a","role":"authenticated"}';
insert into public.error_log (message) values ('von A');
select lives_ok($$ select public.delete_account() $$, 'account deleted');
reset role;
select is((select string_agg(message, ',') from public.error_log where message like 'von %'), 'von C', 'errors of the deleted account are gone');
select is((select created_by from public.groups where id = '71000000-0000-0000-0000-000000000001'), '70000000-0000-0000-0000-00000000000b'::uuid, 'club handed over');
select is((select count(*) from public.posts where user_id = '70000000-0000-0000-0000-00000000000a') + (select count(*) from public.profiles where id = '70000000-0000-0000-0000-00000000000a'), 0::bigint, 'own data gone');

-- Schlüssel des Servers: niemand mit einem Konto kommt heran
select ok(not has_table_privilege('authenticated', 'public.server_secrets', 'select'), 'secrets hidden');
select ok(not has_table_privilege('authenticated', 'public.push_sent', 'insert'), 'push log closed');

select * from finish();
rollback;
