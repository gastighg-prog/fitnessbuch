-- Weckruf mit mehr Geduld: Die Funktion braucht zum Aufwachen 3 bis 5 Sekunden, voreingestellt bricht pg_net aber nach 5 ab.
-- Dann fiel die Erinnerung um 16 Uhr aus. Derselbe Name ersetzt den alten Auftrag.
select cron.schedule('proof-erinnern', '0 * * * *', $$
  select net.http_post(
    url := 'https://yauelzearqbhcvfzxrbx.supabase.co/functions/v1/mitteilungen',
    headers := jsonb_build_object('content-type', 'application/json', 'x-cron', (select value from public.server_secrets where key = 'cron')),
    body := '{}'::jsonb,
    timeout_milliseconds := 30000
  )
$$);
