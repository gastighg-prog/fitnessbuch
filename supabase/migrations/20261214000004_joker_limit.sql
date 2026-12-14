create function public.enforce_joker_limit() returns trigger
language plpgsql security definer set search_path = public as $$
declare lim int;
begin
  select (value #>> '{}')::int into lim from public.app_settings where key = 'joker_limit_per_month';
  if (select count(*) from public.jokers
      where user_id = new.user_id and date_trunc('month', for_date) = date_trunc('month', new.for_date)) >= coalesce(lim, 2) then
    raise exception 'Joker-Limit erreicht';
  end if;
  return new;
end $$;
create trigger joker_limit before insert on public.jokers
  for each row execute function public.enforce_joker_limit();
