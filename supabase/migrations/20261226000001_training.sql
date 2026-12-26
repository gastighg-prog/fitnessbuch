-- Trainingsinhalte, eigene Vorlieben, Protokolle, Stempel, Konto löschen

-- Übungen, Minuten und Sätze eines Trainings (Aufbau: shared/training/typen.ts, Inhalt)
alter table public.plan_sessions
  add column details jsonb not null default '{}'
  check (jsonb_typeof(details) = 'object' and pg_column_size(details) < 16000);

-- Plan in einem Schritt ändern: alte Einheiten beenden, künftige entfernen, neue anlegen
create function public.change_plan(close_ids uuid[], close_on date, remove_ids uuid[], new_rows jsonb) returns void
language plpgsql security invoker set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  -- An einem Foto oder Joker hängende Einheiten bleiben stehen, gelten aber an keinem Tag mehr
  update plan_sessions s set valid_to = valid_from - 1
    where s.id = any(remove_ids) and s.user_id = auth.uid()
      and (exists (select 1 from posts p where p.plan_session_id = s.id) or exists (select 1 from jokers j where j.plan_session_id = s.id));
  delete from plan_sessions s
    where s.id = any(remove_ids) and s.user_id = auth.uid()
      and not exists (select 1 from posts p where p.plan_session_id = s.id)
      and not exists (select 1 from jokers j where j.plan_session_id = s.id);
  update plan_sessions set valid_to = greatest(close_on, valid_from - 1)
    where id = any(close_ids) and user_id = auth.uid();
  insert into plan_sessions (user_id, weekday, sport, name, partner_ids, valid_from, valid_to, details)
    select auth.uid(), r.weekday, r.sport, r.name, coalesce(r.partner_ids, '{}'), r.valid_from, r.valid_to, coalesce(r.details, '{}')
    from jsonb_to_recordset(new_rows) as r(weekday smallint, sport text, name text, partner_ids uuid[], valid_from date, valid_to date, details jsonb);
end $$;

-- Vorlieben und Schalter: sieht nur die Person selbst (hier kann stehen, dass jemand verletzt ist)
create table public.training_prefs (
  user_id uuid primary key default auth.uid() references public.profiles(id) on delete cascade,
  data jsonb not null default '{}' check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 8000),
  updated_at timestamptz not null default now()
);

-- Gemachte Sätze mit Gewicht: sieht nur die Person selbst
create table public.training_logs (
  id uuid primary key,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  on_date date not null,
  name text not null check (length(name) between 1 and 60),
  sets jsonb not null check (jsonb_typeof(sets) = 'array' and pg_column_size(sets) < 16000),
  kg numeric not null default 0 check (kg >= 0),
  seconds int not null default 0 check (seconds >= 0),
  created_at timestamptz not null default now()
);
create index on public.training_logs (user_id, on_date desc);

-- Stempel auf Fotos: einer pro Person und Foto
create table public.stamps (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('stark','respekt','maschine')),
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
create index on public.stamps (user_id);

-- Sätze, die der Coach nicht versteht: ohne Person gespeichert, nach 90 Tagen gelöscht
create table public.coach_sentences (
  id bigint generated always as identity primary key,
  sentence text not null check (length(sentence) between 3 and 200),
  on_date date not null default (now() at time zone 'Europe/Berlin')::date
);
create function public.forget_old_sentences() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from coach_sentences where on_date < current_date - 90;
  return null;
end $$;
create trigger coach_sentences_expire after insert on public.coach_sentences
  for each statement execute function public.forget_old_sentences();

alter table public.training_prefs enable row level security;
alter table public.training_logs enable row level security;
alter table public.stamps enable row level security;
alter table public.coach_sentences enable row level security;

revoke all on public.training_prefs, public.training_logs, public.stamps, public.coach_sentences from anon, authenticated;
grant select, insert, update, delete on public.training_prefs, public.training_logs to authenticated;
grant select, insert, delete on public.stamps to authenticated;
grant update (kind) on public.stamps to authenticated;
grant insert (sentence) on public.coach_sentences to authenticated;
grant select, delete on public.coach_sentences to authenticated;

create policy prefs_own on public.training_prefs for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy logs_own on public.training_logs for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Die Unterabfrage läuft mit den Leserechten auf posts: sichtbar nur mit gemeinsamem Club
create policy stamps_read on public.stamps for select to authenticated
  using (exists (select 1 from public.posts p where p.id = post_id));
create policy stamps_insert on public.stamps for insert to authenticated
  with check (user_id = (select auth.uid()) and exists (select 1 from public.posts p where p.id = post_id and p.user_id <> (select auth.uid())));
create policy stamps_update on public.stamps for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy stamps_delete on public.stamps for delete to authenticated
  using (user_id = (select auth.uid()));

create policy sentences_insert on public.coach_sentences for insert to authenticated with check (true);
create policy sentences_read on public.coach_sentences for select to authenticated using (public.is_admin());
create policy sentences_delete on public.coach_sentences for delete to authenticated using (public.is_admin());

-- Konto löschen: eigene Clubs vorher an das Mitglied geben, das am längsten dabei ist
create function public.delete_account() returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not authenticated'; end if;
  update groups g set created_by = n.user_id
    from (select distinct on (m.group_id) m.group_id, m.user_id from group_members m where m.user_id <> uid order by m.group_id, m.joined_on, m.user_id) n
    where g.created_by = uid and n.group_id = g.id;
  delete from auth.users where id = uid;
end $$;

revoke execute on function public.change_plan(uuid[], date, uuid[], jsonb) from public, anon;
revoke execute on function public.delete_account() from public, anon;
revoke execute on function public.forget_old_sentences() from public, anon, authenticated;
grant execute on function public.change_plan(uuid[], date, uuid[], jsonb) to authenticated;
grant execute on function public.delete_account() to authenticated;
