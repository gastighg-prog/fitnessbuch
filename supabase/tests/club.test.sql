begin;
create extension if not exists pgtap with schema extensions;
select plan(24);

-- A gründet den Club, B ist Mitglied, C ist fremd
insert into auth.users (id, email) values
  ('60000000-0000-0000-0000-00000000000a', 'ca@test.de'),
  ('60000000-0000-0000-0000-00000000000b', 'cb@test.de'),
  ('60000000-0000-0000-0000-00000000000c', 'cc@test.de');
insert into public.groups (id, name, created_by) values ('61000000-0000-0000-0000-000000000001', 'Club', '60000000-0000-0000-0000-00000000000a');
insert into public.group_members (group_id, user_id) values
  ('61000000-0000-0000-0000-000000000001', '60000000-0000-0000-0000-00000000000a'),
  ('61000000-0000-0000-0000-000000000001', '60000000-0000-0000-0000-00000000000b');

-- B (Mitglied, nicht Ersteller)
set local role authenticated;
set local request.jwt.claims = '{"sub":"60000000-0000-0000-0000-00000000000b","role":"authenticated"}';
select lives_ok($$ insert into public.group_events (id, group_id, created_by, kind, title, starts_at)
  values ('62000000-0000-0000-0000-000000000001', '61000000-0000-0000-0000-000000000001', auth.uid(), 'training', 'Lauf am Fluss', now() + interval '1 day') $$, 'member creates event');
select throws_ok($$ insert into public.group_events (group_id, created_by, kind, title, starts_at)
  values ('61000000-0000-0000-0000-000000000001', '60000000-0000-0000-0000-00000000000a', 'training', 'X', now()) $$, '42501', null, 'cannot create event as someone else');
select throws_ok($$ insert into public.group_events (group_id, created_by, kind, title, starts_at)
  values ('61000000-0000-0000-0000-000000000001', auth.uid(), 'party', 'X', now()) $$, '23514', null, 'unknown kind rejected');
select throws_ok($$ insert into public.group_events (group_id, created_by, kind, title, starts_at)
  values ('61000000-0000-0000-0000-000000000001', auth.uid(), 'event', '  ', now()) $$, '23514', null, 'blank title rejected');
select lives_ok($$ update public.group_events set title = 'Lauf im Park' where id = '62000000-0000-0000-0000-000000000001' $$, 'creator edits event');
select is((select title from public.group_events), 'Lauf im Park', 'edit is stored');
select throws_ok($$ update public.group_events set created_by = '60000000-0000-0000-0000-00000000000a' $$, '42501', null, 'event owner cannot be changed');
select lives_ok($$ update public.groups set name = 'Gekapert' $$, 'non-creator rename affects nothing');
select is((select name from public.groups), 'Club', 'name unchanged');

-- A (Ersteller des Clubs, nicht des Termins)
set local request.jwt.claims = '{"sub":"60000000-0000-0000-0000-00000000000a","role":"authenticated"}';
select lives_ok($$ insert into public.event_rsvps (event_id, user_id) values ('62000000-0000-0000-0000-000000000001', auth.uid()) $$, 'member joins event');
select lives_ok($$ insert into public.event_rsvps (event_id, user_id) values ('62000000-0000-0000-0000-000000000001', auth.uid())
  on conflict (event_id, user_id) do nothing $$, 'joining twice is harmless');
select throws_ok($$ insert into public.event_rsvps (event_id, user_id) values ('62000000-0000-0000-0000-000000000001', '60000000-0000-0000-0000-00000000000b') $$, '42501', null, 'cannot join for someone else');
update public.group_events set title = 'Fremd geändert';
delete from public.group_events;
select is((select title from public.group_events), 'Lauf im Park', 'only the event creator edits or deletes');
select lives_ok($$ update public.groups set name = 'Neu', crest_color = 'blau', crest_icon = 'berg' $$, 'creator edits name and crest');
select is((select name || crest_color || crest_icon from public.groups), 'Neublauberg', 'crest is stored');
select throws_ok($$ update public.groups set crest_color = 'neon' $$, '23514', null, 'unknown colour rejected');
select throws_ok($$ update public.groups set created_by = '60000000-0000-0000-0000-00000000000b' $$, '42501', null, 'group owner cannot be changed');

-- C (fremd)
set local request.jwt.claims = '{"sub":"60000000-0000-0000-0000-00000000000c","role":"authenticated"}';
select is((select count(*)::int from public.group_events), 0, 'stranger sees no events');
select is((select count(*)::int from public.event_rsvps), 0, 'stranger sees no rsvps');
select throws_ok($$ insert into public.group_events (group_id, created_by, kind, title, starts_at)
  values ('61000000-0000-0000-0000-000000000001', auth.uid(), 'event', 'X', now()) $$, '42501', null, 'stranger cannot create event');
select throws_ok($$ insert into public.event_rsvps (event_id, user_id) values ('62000000-0000-0000-0000-000000000001', auth.uid()) $$, '42501', null, 'stranger cannot join event');

-- Ohne Anmeldung
set local role anon;
select throws_ok($$ select * from public.group_events $$, '42501', null, 'anon has no access');

-- B löscht den eigenen Termin, die Zusagen verschwinden mit
set local role authenticated;
set local request.jwt.claims = '{"sub":"60000000-0000-0000-0000-00000000000b","role":"authenticated"}';
delete from public.event_rsvps;
select is((select count(*)::int from public.event_rsvps), 1, 'cannot remove the rsvp of someone else');
delete from public.group_events;
reset role;
select is((select count(*)::int from public.event_rsvps), 0, 'deleting an event removes its rsvps');

select * from finish();
rollback;
