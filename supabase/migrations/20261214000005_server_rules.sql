-- Erneutes Hochladen (Upsert) eigener Fotos erlauben
create policy photos_update on storage.objects for update to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- Plan-Einheit löschen darf Posts nicht kaputt machen: Post wird dann zum Extra-Training
alter table public.posts drop constraint posts_check;
alter table public.posts add constraint posts_session_needs_date check (plan_session_id is null or for_date is not null);

create function public.berlin_today() returns date
language sql stable as $$ select (now() at time zone 'Europe/Berlin')::date $$;

-- Regeln für Posts (gelten für App-Nutzer; Service-Rolle/SQL ohne Login ausgenommen)
create function public.check_post() returns trigger
language plpgsql security definer set search_path = public as $$
declare s public.plan_sessions;
begin
  if auth.uid() is null then return new; end if;
  -- heute oder gestern (erlaubt späteres Senden aus der Offline-Warteschlange)
  if new.taken_on > berlin_today() or new.taken_on < berlin_today() - 1 then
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
create trigger posts_rules before insert on public.posts for each row execute function public.check_post();

create function public.check_joker() returns trigger
language plpgsql security definer set search_path = public as $$
declare s public.plan_sessions;
begin
  if auth.uid() is null then return new; end if;
  if new.for_date not in (berlin_today(), berlin_today() + 1) then
    raise exception 'Joker nur für heute oder morgen';
  end if;
  select * into s from plan_sessions where id = new.plan_session_id;
  if s.user_id is distinct from new.user_id then raise exception 'Einheit gehört nicht dir'; end if;
  return new;
end $$;
create trigger jokers_rules before insert on public.jokers for each row execute function public.check_joker();
