-- Run on isolated PostgreSQL as an administrator after applying prisma/hosted.sql.
\set ON_ERROR_STOP on
begin;
set local role service_role;
do $$
declare
  event_id uuid;
  repeated_id uuid;
  dedupe_key text := gen_random_uuid()::text;
begin
  event_id := public.class_record('QA-VERDICT', 'learner', 0, 'proof', dedupe_key);
  if not public.class_resolve('QA-VERDICT', 'learner', event_id, 'proof') then
    raise exception 'Failed to record correction';
  end if;
  repeated_id := public.class_record('QA-VERDICT', 'learner', -2, 'proof', dedupe_key);
  if repeated_id <> event_id or
     not exists(select from public.class_diagnoses where id=event_id and skill=-2 and resolved) then
    raise exception 'Deferral did not replace the verdict while preserving correction';
  end if;
  repeated_id := public.class_record('QA-VERDICT', 'learner', 0, 'proof', dedupe_key);
  if repeated_id <> event_id or
     not exists(select from public.class_diagnoses where id=event_id and skill=0 and resolved) then
    raise exception 'Confirmed verdict did not replace deferral';
  end if;
end $$;
rollback;
select 'PASS hosted verdict replacement in both directions';
