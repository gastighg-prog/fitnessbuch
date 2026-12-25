-- Club View: Wappen, Termine, Zusagen

alter table public.groups
  add column crest_color text not null default 'kupfer' check (crest_color in ('kupfer','rot','gelb','gruen','blau','violett')),
  add column crest_icon text not null default 'blitz' check (crest_icon in ('blitz','berg','flamme','hantel','stern','krone'));

-- Bisher durfte jedes Mitglied alles an der Gruppe ändern, auch created_by
drop policy groups_update on public.groups;
create policy groups_update on public.groups for update to authenticated
  using (created_by = (select auth.uid())) with check (created_by = (select auth.uid()));
revoke update on public.groups from anon, authenticated;
grant update (name, crest_color, crest_icon) on public.groups to authenticated;

create table public.group_events (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('training','rennen','event')),
  title text not null check (length(title) <= 60 and length(trim(title)) > 0),
  starts_at timestamptz not null,
  location text check (length(location) <= 80),
  note text check (length(note) <= 200),
  created_at timestamptz not null default now()
);
create index on public.group_events (group_id, starts_at);

create table public.event_rsvps (
  event_id uuid not null references public.group_events(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  primary key (event_id, user_id)
);

alter table public.group_events enable row level security;
alter table public.event_rsvps enable row level security;

-- Rechte ausdrücklich setzen: nur angemeldete Nutzer, beim Ändern nur die Inhalte
revoke all on public.group_events, public.event_rsvps from anon, authenticated;
grant select, insert, delete on public.group_events, public.event_rsvps to authenticated;
grant update (kind, title, starts_at, location, note) on public.group_events to authenticated;

create policy events_read on public.group_events for select to authenticated
  using (public.is_member(group_id) or public.is_admin());
create policy events_insert on public.group_events for insert to authenticated
  with check (public.is_member(group_id) and created_by = (select auth.uid()));
create policy events_update on public.group_events for update to authenticated
  using (created_by = (select auth.uid()) and public.is_member(group_id))
  with check (created_by = (select auth.uid()) and public.is_member(group_id));
create policy events_delete on public.group_events for delete to authenticated
  using (created_by = (select auth.uid()) or public.is_admin());

-- Die Unterabfrage läuft mit den Leserechten auf group_events: sichtbar nur für Mitglieder
create policy rsvps_read on public.event_rsvps for select to authenticated
  using (exists (select 1 from public.group_events e where e.id = event_id));
create policy rsvps_insert on public.event_rsvps for insert to authenticated
  with check (user_id = (select auth.uid())
    and exists (select 1 from public.group_events e where e.id = event_id and public.is_member(e.group_id)));
create policy rsvps_delete on public.event_rsvps for delete to authenticated
  using (user_id = (select auth.uid()));
