-- Partnerafspraken: herinnering na 14 dagen
-- (docs/plan-partnerafspraken-commissie.md, fase 2, "herinnering na 14 dagen").
--
-- Dagelijks om 07:15 UTC (08:15 wintertijd, 09:15 zomertijd) mailt
-- send-agreement-reminders de partners die een gepubliceerde afspraak na
-- 14 dagen nog niet hebben geaccepteerd. Eén herinnering per partner per
-- versie; de idempotentiesleutel in email_log bewaakt dat.
--
-- Zelfde vorm als de andere jobs (docs/deployen.md, "Valkuil: cron-jobs"):
-- anon key als apikey en als Bearer, twee minuten wachttijd, registratie in
-- cron_dispatch_log zodat de watchdog de uitkomst ziet.

select cron.unschedule('send-agreement-reminders-daily')
 where exists (select 1 from cron.job where jobname = 'send-agreement-reminders-daily');

select cron.schedule(
  'send-agreement-reminders-daily',
  '15 7 * * *',
  $cron$
  insert into public.cron_dispatch_log (jobname, request_id)
  select 'send-agreement-reminders-daily', net.http_post(
    timeout_milliseconds := 120000,
    url := 'https://utshmnyrjzwtrpttxdlw.supabase.co/functions/v1/send-agreement-reminders',
    headers := '{"Content-Type":"application/json","apikey":"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InV0c2htbnlyanp3dHJwdHR4ZGx3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODg3OTEwMTksImV4cCI6MjEwNDM2NzAxOX0.FR8Ia5dJaNtoL5yGBhiidmW1VKR1gvl-B29C7JnpZ9I","Authorization":"Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InV0c2htbnlyanp3dHJwdHR4ZGx3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODg3OTEwMTksImV4cCI6MjEwNDM2NzAxOX0.FR8Ia5dJaNtoL5yGBhiidmW1VKR1gvl-B29C7JnpZ9I"}'::jsonb,
    body := '{"triggeredBy":"cron"}'::jsonb
  );
  $cron$
);
