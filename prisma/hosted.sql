create table public.diagnoses(id uuid primary key default gen_random_uuid(), room varchar(20) not null, skill int check(skill between -1 and 16), resolved boolean default false, day date default current_date);
alter table public.diagnoses enable row level security;
revoke all on public.diagnoses from anon,authenticated;
create index by_room on public.diagnoses(room,day);
create function public.record_scan(code text, category int) returns uuid language sql security definer set search_path='' as $$
 insert into public.diagnoses(room,skill) values(code,category) returning id
$$;
create function public.resolve_scan(code text, token uuid) returns void language sql security definer set search_path='' as $$
 update public.diagnoses set resolved=true where room=code and id=token
$$;
create function public.summary(code text) returns table(day date,skill int,resolved boolean,total int) language sql security definer set search_path='' as $$
 select day,skill,resolved,count(*)::int from public.diagnoses where room=code and day>=current_date-13 group by day,skill,resolved
$$;
insert into public.diagnoses(room,day,skill,resolved)
select 'DEMO',current_date-13+d,case when i<5+d%5 then 0 when i<11+d%3 then 1 when i<15+d%2 then 2 else 3+(i+d)%10 end,(i+d)%10<7 from generate_series(0,13)d,generate_series(0,22)i where i<18+d%6;
