create table public.ai_rate(id uuid primary key references auth.users on delete cascade, m timestamptz not null, mc int not null, d date not null, dc int not null);
create table public.ai_total(d date primary key, n int not null);
alter table public.ai_rate enable row level security;
alter table public.ai_total enable row level security;
revoke all on public.ai_rate, public.ai_total from anon, authenticated;
create function public.check_ai_rate() returns boolean language plpgsql security definer set search_path='' as $$
declare ok boolean; total int;
begin
  insert into public.ai_rate as r values (auth.uid(), date_trunc('minute', now()), 1, current_date, 1)
  on conflict (id) do update set
    mc = case when r.m = excluded.m then r.mc + 1 else 1 end, m = excluded.m,
    dc = case when r.d = excluded.d then r.dc + 1 else 1 end, d = excluded.d
  returning mc <= 15 and dc <= 200 into ok;
  if not ok then return false; end if;
  -- سقف عام يحمي التكلفة من الحسابات المتعددة
  insert into public.ai_total as t values (current_date, 1)
  on conflict (d) do update set n = t.n + 1
  returning n into total;
  return total <= 2000;
end $$;
revoke execute on function public.check_ai_rate() from public, anon;
grant execute on function public.check_ai_rate() to authenticated;
