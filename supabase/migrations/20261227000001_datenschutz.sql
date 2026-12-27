-- Datenschutz: Fehlermeldungen und nie bestätigte Anmeldungen bleiben nicht für immer liegen (Fristen stehen in src/i18n/datenschutz.ts)

-- Fehlermeldungen gehen mit dem Account
delete from public.error_log e where e.user_id is not null and not exists (select 1 from auth.users u where u.id = e.user_id);
alter table public.error_log add constraint error_log_user_id_fkey foreign key (user_id) references auth.users(id) on delete cascade;

-- Gleicher Name: ersetzt den bisherigen Auftrag
select cron.schedule('proof-aufraeumen', '30 3 * * *', $$
  delete from public.push_sent where sent_at < now() - interval '60 days';
  delete from public.coach_sentences where on_date < current_date - 90;
  delete from public.error_log where created_at < now() - interval '90 days';
  delete from auth.users where email_confirmed_at is null and last_sign_in_at is null and coalesce(confirmation_sent_at, created_at) < now() - interval '7 days';
$$);
