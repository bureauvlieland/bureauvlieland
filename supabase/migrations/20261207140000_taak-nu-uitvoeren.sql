-- Email health: "Nu uitvoeren" per geplande taak, en de watchdog slaat pas
-- alarm bij twee fouten op rij.
--
-- De waarschuwingsmail van de watchdog zei al "klik bij de taak op 'Nu
-- uitvoeren'", maar die knop bestond niet: Email health had alleen
-- "Verversen" en "Nu controleren" (de watchdog zelf). Een gemiste run
-- (7 december 2026: send-guest-details-reminder kreeg eenmalig een 503 van
-- de gateway) kon de beheerder dus niet inhalen en de rode status bleef
-- staan tot de volgende geplande run.
--
-- 1) run_scheduled_job_now(jobname): voert het commando van de cron-job
--    precies zo uit als pg_cron dat doet (dezelfde net.http_post, dezelfde
--    registratie in cron_dispatch_log), zodat de uitkomst in Email health
--    verschijnt. Alleen voor admins.
-- 2) get_scheduled_job_dispatch(jobname): lost openstaande uitkomsten op en
--    geeft de laatste aanroep terug, zodat de knop het resultaat kan tonen
--    zonder op resolve-cron-dispatches (elke tien minuten) te wachten.
-- 3) get_scheduled_job_health krijgt consecutive_failures (aantal fouten op
--    rij, vanaf de laatste aanroep terug) en last_dispatch_at (ook een
--    handmatige run telt als laatste aanroep). De watchdog alarmeert bij
--    twee op rij; één hikje van de gateway is alleen nog informatie.

-- ── 1) Taak nu uitvoeren ─────────────────────────────────────────────────────
create or replace function public.run_scheduled_job_now(p_jobname text)
returns jsonb
language plpgsql
security definer
set search_path = public, cron, net, pg_catalog
as $$
declare
  v_job record;
begin
  if not public.is_admin(auth.uid()) then
    raise exception 'Alleen beheerders kunnen een taak starten' using errcode = '42501';
  end if;

  select j.jobname, j.command, j.active
    into v_job
    from cron.job j
   where j.jobname = p_jobname;

  if v_job.jobname is null then
    raise exception 'Onbekende taak: %', p_jobname;
  end if;

  -- Hetzelfde SQL dat pg_cron op het geplande moment uitvoert.
  execute v_job.command;

  return jsonb_build_object(
    'jobname', v_job.jobname,
    'dispatched_at', now(),
    -- Oudere jobs schrijven niet naar cron_dispatch_log; dan blijft de
    -- uitkomst "onbekend", net als bij een geplande run.
    'logged', v_job.command ilike '%cron_dispatch_log%'
  );
end;
$$;

revoke all on function public.run_scheduled_job_now(text) from public, anon;
grant execute on function public.run_scheduled_job_now(text) to authenticated;

-- ── 2) Uitkomst van de laatste aanroep ───────────────────────────────────────
create or replace function public.get_scheduled_job_dispatch(p_jobname text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_row record;
begin
  if not public.is_admin(auth.uid()) then
    raise exception 'Alleen beheerders kunnen de taakstatus opvragen' using errcode = '42501';
  end if;

  perform public.resolve_cron_dispatches();

  select l.dispatched_at, l.http_status, l.response_error, l.resolved_at
    into v_row
    from public.cron_dispatch_log l
   where l.jobname = p_jobname
   order by l.dispatched_at desc
   limit 1;

  if v_row.dispatched_at is null then
    return null;
  end if;

  return jsonb_build_object(
    'dispatched_at', v_row.dispatched_at,
    'http_status', v_row.http_status,
    'response_error', v_row.response_error,
    'resolved_at', v_row.resolved_at
  );
end;
$$;

revoke all on function public.get_scheduled_job_dispatch(text) from public, anon;
grant execute on function public.get_scheduled_job_dispatch(text) to authenticated;

-- ── 3) Taakstatus met fouten op rij ──────────────────────────────────────────
drop function if exists public.get_scheduled_job_health();

create function public.get_scheduled_job_health()
returns table (
  jobid bigint,
  jobname text,
  schedule text,
  active boolean,
  last_run_start timestamptz,
  last_run_status text,
  last_http_status integer,
  last_http_error text,
  outcome text,
  runs_last_24h integer,
  failures_last_7d integer,
  consecutive_failures integer,
  last_dispatch_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public, cron, pg_catalog
as $$
begin
  if not (current_user = 'service_role' or public.is_admin(auth.uid())) then
    raise exception 'Alleen admins mogen de taakstatus opvragen';
  end if;

  return query
  with runs as (
    select d.jobid, d.start_time, d.status,
           row_number() over (partition by d.jobid order by d.start_time desc) as rn
    from cron.job_run_details d
  ),
  last_run as (
    select r.jobid, r.start_time, r.status from runs r where r.rn = 1
  ),
  run_counts as (
    select r.jobid, count(*)::int as cnt
    from cron.job_run_details r
    where r.start_time > now() - interval '24 hours'
    group by r.jobid
  ),
  dispatch as (
    select l.jobname, l.http_status, l.response_error, l.dispatched_at,
           row_number() over (partition by l.jobname order by l.dispatched_at desc) as rn
    from public.cron_dispatch_log l
  ),
  last_dispatch as (
    select d.jobname, d.http_status, d.response_error, d.dispatched_at
    from dispatch d where d.rn = 1
  ),
  fails as (
    select l.jobname, count(*)::int as cnt
    from public.cron_dispatch_log l
    where l.dispatched_at > now() - interval '7 days'
      and (l.http_status is null or l.http_status >= 400 or l.response_error is not null)
      and l.resolved_at is not null
    group by l.jobname
  ),
  -- Fouten op rij: afgehandelde aanroepen van de laatste 30 dagen, van nieuw
  -- naar oud, tot de eerste geslaagde.
  resolved as (
    select l.jobname,
           (l.http_status is null or l.http_status >= 400 or l.response_error is not null) as failed,
           row_number() over (partition by l.jobname order by l.dispatched_at desc) as rn
    from public.cron_dispatch_log l
    where l.resolved_at is not null
      and l.dispatched_at > now() - interval '30 days'
  ),
  streak as (
    select r.jobname,
           (coalesce(min(r.rn) filter (where not r.failed), max(r.rn) + 1) - 1)::int as cnt
    from resolved r
    group by r.jobname
  )
  select j.jobid,
         j.jobname::text,
         j.schedule::text,
         j.active,
         lr.start_time,
         lr.status::text,
         ld.http_status,
         ld.response_error,
         case
           when lr.start_time is null and ld.dispatched_at is null then 'nooit_gedraaid'
           when lr.status is distinct from 'succeeded'
                and (ld.dispatched_at is null or lr.start_time >= ld.dispatched_at) then 'aanroep_mislukt'
           when ld.http_status is null and ld.response_error is null then 'onbekend'
           when ld.response_error is not null then 'fout'
           when ld.http_status >= 400 then 'fout'
           when ld.http_status between 200 and 299 then 'ok'
           else 'onbekend'
         end::text as outcome,
         coalesce(rc.cnt, 0),
         coalesce(f.cnt, 0),
         coalesce(s.cnt, 0),
         ld.dispatched_at
  from cron.job j
  left join last_run lr on lr.jobid = j.jobid
  left join run_counts rc on rc.jobid = j.jobid
  left join last_dispatch ld on ld.jobname = j.jobname
  left join fails f on f.jobname = j.jobname
  left join streak s on s.jobname = j.jobname
  order by j.jobid;
end;
$$;

revoke all on function public.get_scheduled_job_health() from public;
grant execute on function public.get_scheduled_job_health() to authenticated, service_role;
