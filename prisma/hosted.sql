begin;

-- Existing deployments retain their original data for archival purposes.
-- The old anonymous RPCs must remain disabled even during an app rollback.
do $$
begin
  if to_regprocedure('public.record_scan(text,integer)') is not null then
    execute 'revoke all on function public.record_scan(text,integer) from public, anon, authenticated, service_role';
  end if;
  if to_regprocedure('public.resolve_scan(text,uuid)') is not null then
    execute 'revoke all on function public.resolve_scan(text,uuid) from public, anon, authenticated, service_role';
  end if;
  if to_regprocedure('public.summary(text)') is not null then
    execute 'revoke all on function public.summary(text) from public, anon, authenticated, service_role';
  end if;
  if to_regclass('public.diagnoses') is not null then
    execute 'revoke all on table public.diagnoses from public, anon, authenticated, service_role';
  end if;
end $$;

create table if not exists public.class_diagnoses (
  id uuid primary key default gen_random_uuid(),
  room varchar(20) not null,
  member_id text not null,
  proof text not null,
  submission text not null unique,
  skill integer not null check (skill between -2 and 16),
  resolved boolean not null default false,
  day date not null default ((now() at time zone 'UTC')::date)
);
create index if not exists class_diagnoses_room_day on public.class_diagnoses(room,day);
create table if not exists public.class_request_budget (
  key text primary key,
  period bigint not null,
  used integer not null check (used >= 0)
);
alter table public.class_diagnoses enable row level security;
alter table public.class_request_budget enable row level security;
revoke all on public.class_diagnoses, public.class_request_budget from public, anon, authenticated;
grant select, insert, update on public.class_diagnoses, public.class_request_budget to service_role;

create or replace function public.class_record(room_code text, owner_id text, category integer, work_proof text, submission_key text)
returns uuid language sql security invoker set search_path = '' as $$
  insert into public.class_diagnoses(room,member_id,skill,proof,submission)
  values($1,$2,$3,$4,$5)
  on conflict(submission) do update set submission=excluded.submission
  returning id
$$;
create or replace function public.class_resolve(room_code text, owner_id text, event_id uuid, work_proof text)
returns boolean language sql security invoker set search_path = '' as $$
  with updated as (
    update public.class_diagnoses d set resolved=true
    where d.room=$1 and d.member_id=$2 and d.id=$3 and d.proof=$4 and d.skill <> -1
    returning id
  )
  select exists(select 1 from updated)
$$;
create or replace function public.class_summary(room_code text)
returns table(day date,skill integer,resolved boolean,total integer) language sql security invoker set search_path = '' as $$
  select d.day,d.skill,d.resolved,count(*)::integer
  from public.class_diagnoses d where d.room=$1 and d.day >= (now() at time zone 'UTC')::date-13
  group by d.day,d.skill,d.resolved
$$;
create or replace function public.class_reserve_ai(limits jsonb, cost integer)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare
  item record;
begin
  for item in select * from jsonb_to_recordset(limits) as x(key text,"window" bigint,cap integer)
  loop
    if cost <= 0 or cost > item.cap then
      raise check_violation;
    end if;
    insert into public.class_request_budget as budget(key,period,used)
    values(item.key,item."window",cost)
    on conflict(key) do update set period=excluded.period,
      used=case when budget.period=excluded.period then budget.used+excluded.used else excluded.used end
    where budget.period<excluded.period or (budget.period=excluded.period and budget.used+excluded.used<=item.cap);
    if not found then
      raise check_violation;
    end if;
  end loop;
  return true;
exception when check_violation then
  return false;
end
$$;
revoke all on function public.class_record(text,text,integer,text,text),
  public.class_resolve(text,text,uuid,text), public.class_summary(text),
  public.class_reserve_ai(jsonb,integer) from public, anon, authenticated;
grant execute on function public.class_record(text,text,integer,text,text),
  public.class_resolve(text,text,uuid,text), public.class_summary(text),
  public.class_reserve_ai(jsonb,integer) to service_role;

commit;
