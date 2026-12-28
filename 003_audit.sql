create table public.audit_log(id bigint generated always as identity primary key, user_id uuid not null, action text not null, at timestamptz not null default now());
alter table public.audit_log enable row level security;
revoke all on public.audit_log from anon, authenticated;
grant select on public.audit_log to authenticated;
create policy own_read on public.audit_log for select to authenticated using ((select auth.uid()) = user_id);
create index audit_log_user on public.audit_log(user_id, at desc);
create function public.log_key_change() returns trigger language plpgsql security definer set search_path='' as $$
begin
  insert into public.audit_log(user_id, action) values (coalesce(new.id, old.id), 'keys_' || lower(tg_op));
  return null;
end $$;
revoke execute on function public.log_key_change() from public, anon, authenticated;
create trigger audit_keys after insert or update or delete on public.user_keys for each row execute function public.log_key_change();
