create function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false)
$$;

create function public.shares_group(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select a = b or exists (
    select 1 from public.group_members m1
    join public.group_members m2 on m1.group_id = m2.group_id
    where m1.user_id = a and m2.user_id = b)
$$;

create function public.is_member(g uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.group_members where group_id = g and user_id = auth.uid())
$$;

create function public.create_group(name text) returns uuid
language plpgsql security definer set search_path = public as $$
declare gid uuid;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  insert into public.groups (name, created_by) values (name, auth.uid()) returning id into gid;
  insert into public.group_members (group_id, user_id) values (gid, auth.uid());
  return gid;
end $$;

create function public.join_group(token text) returns uuid
language plpgsql security definer set search_path = public as $$
declare gid uuid;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  select i.group_id into gid from public.group_invites i
    where i.token = join_group.token and i.expires_at > now();
  if gid is null then raise exception 'Einladung ungültig oder abgelaufen'; end if;
  insert into public.group_members (group_id, user_id) values (gid, auth.uid())
    on conflict do nothing;
  return gid;
end $$;

alter table public.profiles enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.group_invites enable row level security;
alter table public.plan_sessions enable row level security;
alter table public.posts enable row level security;
alter table public.jokers enable row level security;
alter table public.nudges enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.app_settings enable row level security;
alter table public.plan_templates enable row level security;
alter table public.error_log enable row level security;

-- profiles
create policy profiles_read on public.profiles for select to authenticated
  using (public.shares_group(auth.uid(), id) or public.is_admin());
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());
revoke update on public.profiles from authenticated;
grant update (display_name, avatar_path) on public.profiles to authenticated;

-- groups
create policy groups_read on public.groups for select to authenticated
  using (public.is_member(id) or public.is_admin());
create policy groups_update on public.groups for update to authenticated
  using (public.is_member(id));
create policy groups_delete_admin on public.groups for delete to authenticated
  using (public.is_admin());

-- group_members
create policy members_read on public.group_members for select to authenticated
  using (public.is_member(group_id) or public.is_admin());
create policy members_leave on public.group_members for delete to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- invites
create policy invites_read on public.group_invites for select to authenticated
  using (public.is_member(group_id));
create policy invites_insert on public.group_invites for insert to authenticated
  with check (public.is_member(group_id) and created_by = auth.uid());

-- plan_sessions, posts, jokers: lesen bei gemeinsamer Gruppe, schreiben nur eigene
create policy plan_read on public.plan_sessions for select to authenticated
  using (public.shares_group(auth.uid(), user_id) or public.is_admin());
create policy plan_write on public.plan_sessions for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy posts_read on public.posts for select to authenticated
  using (public.shares_group(auth.uid(), user_id) or public.is_admin());
create policy posts_insert on public.posts for insert to authenticated
  with check (user_id = auth.uid());
create policy posts_delete on public.posts for delete to authenticated
  using (user_id = auth.uid() or public.is_admin());

create policy jokers_read on public.jokers for select to authenticated
  using (public.shares_group(auth.uid(), user_id) or public.is_admin());
create policy jokers_insert on public.jokers for insert to authenticated
  with check (user_id = auth.uid());
create policy jokers_delete on public.jokers for delete to authenticated
  using (user_id = auth.uid());

-- nudges (geschrieben von der Edge Function mit Service-Rolle)
create policy nudges_read on public.nudges for select to authenticated
  using (from_id = auth.uid() or to_id = auth.uid());

-- push
create policy push_own on public.push_subscriptions for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- settings & templates
create policy settings_read on public.app_settings for select to authenticated using (true);
create policy settings_admin on public.app_settings for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy templates_read on public.plan_templates for select to authenticated using (true);
create policy templates_admin on public.plan_templates for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- error log
create policy errors_insert on public.error_log for insert to anon, authenticated with check (true);
create policy errors_read on public.error_log for select to authenticated using (public.is_admin());
create policy errors_delete on public.error_log for delete to authenticated using (public.is_admin());
