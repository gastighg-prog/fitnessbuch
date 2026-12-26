-- Mitteilungen: Schlüssel des Servers, was schon geschickt wurde, stündlicher Weckruf

-- Geheimes des Servers: niemand außer der Service-Rolle kommt heran (RLS an, keine Regel, keine Rechte)
create table public.server_secrets (key text primary key, value text not null);
alter table public.server_secrets enable row level security;
revoke all on public.server_secrets from anon, authenticated;

-- Jede Mitteilung nur einmal
create table public.push_sent (
  user_id uuid not null references public.profiles(id) on delete cascade,
  key text not null check (length(key) <= 120),
  sent_at timestamptz not null default now(),
  primary key (user_id, key)
);
alter table public.push_sent enable row level security;
revoke all on public.push_sent from anon, authenticated;

create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron with schema pg_catalog;

insert into public.server_secrets (key, value) values ('cron', encode(extensions.gen_random_bytes(32), 'hex')) on conflict do nothing;

-- Jede volle Stunde; die Funktion schickt nur um 16 Uhr Berliner Zeit etwas, so stimmt es auch nach der Zeitumstellung
select cron.schedule('proof-erinnern', '0 * * * *', $$
  select net.http_post(
    url := 'https://yauelzearqbhcvfzxrbx.supabase.co/functions/v1/mitteilungen',
    headers := jsonb_build_object('content-type', 'application/json', 'x-cron', (select value from public.server_secrets where key = 'cron')),
    body := '{}'::jsonb
  )
$$);
select cron.schedule('proof-aufraeumen', '30 3 * * *', $$
  delete from public.push_sent where sent_at < now() - interval '60 days';
  delete from public.coach_sentences where on_date < current_date - 90;
$$);
