-- Profile
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_path text,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Gruppen
create table public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 60),
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.group_members (
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  joined_on date not null default (now() at time zone 'Europe/Berlin')::date,
  primary key (group_id, user_id)
);

create function public.enforce_group_size() returns trigger
language plpgsql as $$
begin
  if (select count(*) from public.group_members where group_id = new.group_id) >= 10 then
    raise exception 'Gruppe ist voll (max. 10)';
  end if;
  return new;
end $$;
create trigger group_size before insert on public.group_members
  for each row execute function public.enforce_group_size();

create table public.group_invites (
  token text primary key,
  group_id uuid not null references public.groups(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete cascade,
  expires_at timestamptz not null
);

-- Trainingsplan (versioniert)
create table public.plan_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  weekday smallint not null check (weekday between 1 and 7),
  sport text not null check (sport in ('kraft','laufen','schwimmen','rad','sonstiges')),
  name text not null check (length(name) between 1 and 60),
  partner_ids uuid[] not null default '{}',
  valid_from date not null,
  valid_to date,
  check (valid_to is null or valid_to >= valid_from - 1)
);
create index on public.plan_sessions (user_id);

-- Posts
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  taken_on date not null,
  plan_session_id uuid references public.plan_sessions(id) on delete set null,
  for_date date,
  back_path text not null,
  front_path text,
  caption text check (length(caption) <= 200),
  client_id uuid not null unique,
  created_at timestamptz not null default now(),
  check ((plan_session_id is null) = (for_date is null))
);
create index on public.posts (user_id, taken_on);

-- Joker
create table public.jokers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  plan_session_id uuid not null references public.plan_sessions(id) on delete cascade,
  for_date date not null,
  reason text not null check (reason in ('krank','pause')),
  created_at timestamptz not null default now(),
  unique (user_id, plan_session_id, for_date)
);

-- Anstupsen
create table public.nudges (
  from_id uuid not null references public.profiles(id) on delete cascade,
  to_id uuid not null references public.profiles(id) on delete cascade,
  on_date date not null,
  primary key (from_id, to_id, on_date)
);

-- Push
create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  notify_posts boolean not null default true,
  created_at timestamptz not null default now()
);

-- Einstellungen, Vorlagen, Fehler
create table public.app_settings (key text primary key, value jsonb not null);
insert into public.app_settings values
  ('dual_photo_default', 'true'),
  ('joker_limit_per_month', '2');

create table public.plan_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  sessions jsonb not null -- [{weekday, sport, name}]
);
insert into public.plan_templates (name, sessions) values
  ('Push / Pull / Beine', '[{"weekday":1,"sport":"kraft","name":"Push"},{"weekday":3,"sport":"kraft","name":"Pull"},{"weekday":5,"sport":"kraft","name":"Beine"}]'),
  ('Oberkörper / Unterkörper', '[{"weekday":1,"sport":"kraft","name":"Oberkörper"},{"weekday":2,"sport":"kraft","name":"Unterkörper"},{"weekday":4,"sport":"kraft","name":"Oberkörper"},{"weekday":5,"sport":"kraft","name":"Unterkörper"}]'),
  ('Ganzkörper', '[{"weekday":1,"sport":"kraft","name":"Ganzkörper"},{"weekday":3,"sport":"kraft","name":"Ganzkörper"},{"weekday":5,"sport":"kraft","name":"Ganzkörper"}]');

create table public.error_log (
  id bigint generated always as identity primary key,
  user_id uuid default auth.uid(),
  created_at timestamptz not null default now(),
  message text not null,
  stack text,
  user_agent text,
  url text
);
