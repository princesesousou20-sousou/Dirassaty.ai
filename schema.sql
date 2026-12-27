create table public.profiles(id uuid primary key references auth.users on delete cascade, level text check(length(level)<40), stream text check(length(stream)<60), trimester int not null default 1 check(trimester between 1 and 3), daily_goal_mins int not null default 60 check(daily_goal_mins between 0 and 1440), amazigh boolean not null default false, pe_exempt boolean not null default false, lang text not null default 'ar' check(length(lang)<6));
create table public.user_keys(id uuid primary key references auth.users on delete cascade, kdf jsonb not null, kem_public_key text not null check(length(kem_public_key)<4000), wrapped_sk text not null check(length(wrapped_sk)<10000));
create table public.user_vault(id uuid primary key references auth.users on delete cascade, revision int not null, v int not null, kem_ct text not null, iv text not null, ciphertext text not null check(length(ciphertext)<2000000));
do $$ declare t text; begin foreach t in array array['profiles','user_keys','user_vault'] loop
execute format('alter table public.%I enable row level security',t);
execute format('create policy own on public.%I for all to authenticated using ((select auth.uid())=id) with check ((select auth.uid())=id)',t);
execute format('revoke all on public.%I from anon',t);
end loop; end $$;
create function public.handle_new_user() returns trigger language plpgsql security definer set search_path='' as $$ begin insert into public.profiles(id,level,stream) values(new.id,left(new.raw_user_meta_data->>'level',39),left(new.raw_user_meta_data->>'stream',59)); return new; end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();
revoke execute on function public.handle_new_user() from public,anon,authenticated;
create function public.reset_my_vault() returns void language sql security definer set search_path='' as $$ delete from public.user_vault where id=auth.uid(); delete from public.user_keys where id=auth.uid(); $$;
create function public.delete_my_account() returns void language sql security definer set search_path='' as $$ delete from auth.users where id=auth.uid(); $$;
revoke execute on function public.reset_my_vault(), public.delete_my_account() from public,anon;
grant execute on function public.reset_my_vault(), public.delete_my_account() to authenticated;
