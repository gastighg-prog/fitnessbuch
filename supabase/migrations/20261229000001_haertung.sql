-- Härtung vor dem Start: Was die App schon prüft, prüft jetzt auch die Datenbank. Schickt jemand Anfragen an der App vorbei, gelten dieselben Grenzen.

-- Fotos: nur JPEG und höchstens 5 MB (die App schickt immer JPEG unter 1 MB)
update storage.buckets set file_size_limit = 5 * 1024 * 1024, allowed_mime_types = array['image/jpeg'] where id = 'photos';

-- Namen: nicht leer, nicht endlos
alter table public.profiles add constraint profiles_name check (length(display_name) <= 40 and length(trim(display_name)) > 0);
alter table public.groups add constraint groups_name_nicht_leer check (length(trim(name)) > 0);

-- Ein Eintrag zeigt nur auf eigene Dateien
alter table public.profiles add constraint profiles_bild_eigenes check (avatar_path like id::text || '/avatar/%' and length(avatar_path) <= 120);
alter table public.posts add constraint posts_eigene_fotos check (
  back_path like user_id::text || '/%' and length(back_path) <= 120
  and (front_path is null or (front_path like user_id::text || '/%' and length(front_path) <= 120)));

-- Fotos ohne Netz: bis zu drei Tage später, damit ein Wochenende im Funkloch keins kostet (vorher: nur gestern)
create or replace function public.check_post() returns trigger
language plpgsql security definer set search_path = public as $$
declare s public.plan_sessions;
begin
  if auth.uid() is null then return new; end if;
  if new.taken_on > berlin_today() or new.taken_on < berlin_today() - 3 then
    raise exception 'Foto ist zu alt';
  end if;
  if new.plan_session_id is not null then
    select * into s from plan_sessions where id = new.plan_session_id;
    if s.user_id is distinct from new.user_id then raise exception 'Einheit gehört nicht dir'; end if;
    if date_trunc('week', new.for_date) <> date_trunc('week', new.taken_on) then
      raise exception 'Ausweichtermin nur in derselben Woche';
    end if;
    if extract(isodow from new.for_date)::int <> s.weekday
       or s.valid_from > new.for_date or (s.valid_to is not null and s.valid_to < new.for_date) then
      raise exception 'Einheit ist an diesem Tag nicht geplant';
    end if;
  end if;
  return new;
end $$;

-- Fehlermeldungen darf jeder schreiben, auch vor der Anmeldung: deshalb kurz, unter eigenem Namen und nicht beliebig viele
alter table public.error_log add constraint error_log_laenge check (
  length(message) <= 2000 and length(coalesce(stack, '')) <= 8000 and length(coalesce(user_agent, '')) <= 1000 and length(coalesce(url, '')) <= 2000);
drop policy errors_insert on public.error_log;
create policy errors_insert on public.error_log for insert to anon, authenticated with check (user_id is not distinct from (select auth.uid()));
create function public.bremse_fehler() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- mehr als 300 in einer Stunde ist Unfug oder ein Fehler im Kreis: still weglassen
  if (select count(*) from error_log where created_at > now() - interval '1 hour') >= 300 then return null; end if;
  return new;
end $$;
create trigger error_log_bremse before insert on public.error_log for each row execute function public.bremse_fehler();

-- Einladungen: langer Schlüssel, höchstens ein Monat gültig
drop policy invites_insert on public.group_invites;
create policy invites_insert on public.group_invites for insert to authenticated
  with check (public.is_member(group_id) and created_by = (select auth.uid()) and length(token) between 32 and 64 and expires_at < now() + interval '31 days');

-- Wer schon im Club ist, darf den Link noch einmal öffnen, auch wenn der Club voll ist
create or replace function public.join_group(token text) returns uuid
language plpgsql security definer set search_path = public as $$
declare gid uuid;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  select i.group_id into gid from public.group_invites i
    where i.token = join_group.token and i.expires_at > now();
  if gid is null then raise exception 'Einladung ungültig oder abgelaufen'; end if;
  if public.is_member(gid) then return gid; end if;
  insert into public.group_members (group_id, user_id) values (gid, auth.uid())
    on conflict do nothing;
  return gid;
end $$;

-- Ohne Anmeldung geht nur noch eins: eine Fehlermeldung schreiben. Zeilenregeln gab es überall schon, jetzt fehlen auch die Rechte
revoke all on all tables in schema public from anon;
grant insert on public.error_log to anon;
revoke truncate, references, trigger on all tables in schema public from authenticated;

revoke execute on function public.create_group(text), public.join_group(text), public.shares_group(uuid, uuid), public.is_member(uuid), public.is_admin(), public.berlin_today() from public, anon;
grant execute on function public.create_group(text), public.join_group(text), public.shares_group(uuid, uuid), public.is_member(uuid), public.is_admin(), public.berlin_today() to authenticated, service_role;
-- Diese ruft nur die Datenbank selbst auf
revoke execute on function public.handle_new_user(), public.enforce_group_size(), public.enforce_joker_limit(), public.check_post(), public.check_joker(), public.bremse_fehler() from public, anon, authenticated;
alter function public.enforce_group_size() set search_path = public;
alter function public.berlin_today() set search_path = public;

-- Schneller nachschlagen, wer mit wem in einem Club ist
create index if not exists group_members_user on public.group_members (user_id);
create index if not exists posts_plan_session on public.posts (plan_session_id);
create index if not exists jokers_plan_session on public.jokers (plan_session_id);
create index if not exists push_subscriptions_user on public.push_subscriptions (user_id);

-- Gleicher Name: ersetzt den bisherigen Auftrag. Neu: Wer die Anmeldung nie fertig macht (auch weil er unter 13 ist), ist nach 7 Tagen wieder weg, alte Einladungen auch
select cron.schedule('proof-aufraeumen', '30 3 * * *', $$
  delete from public.push_sent where sent_at < now() - interval '60 days';
  delete from public.coach_sentences where on_date < current_date - 90;
  delete from public.error_log where created_at < now() - interval '90 days';
  delete from public.group_invites where expires_at < now() - interval '1 day';
  delete from auth.users where email_confirmed_at is null and last_sign_in_at is null and coalesce(confirmation_sent_at, created_at) < now() - interval '7 days';
  delete from auth.users u using public.profiles p where p.id = u.id and p.display_name is null and u.created_at < now() - interval '7 days';
$$);
