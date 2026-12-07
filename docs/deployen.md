# Naar productie

> Achtergrond bij de verhuizing van Lovable Cloud naar een eigen Supabase-project (8 september 2026): zie [migratie-supabase.md](migratie-supabase.md).

Er zijn twee helften, en ze gaan op verschillende manieren live.

## Frontend — vanzelf, via Netlify

Alles onder `src/` en `public/`. Een merge naar `main` bouwt en publiceert
automatisch op bureauvlieland.nl. Elke pull request krijgt een eigen preview
(`https://deploy-preview-<nummer>--bureauvlieland.netlify.app`). Hier hoef je
niets voor te doen.

## Prerendering van de publieke pagina's

De site is een client-side React-app. Zonder extra stap levert elk adres
dezelfde lege `index.html` met de meta-tags van de homepage: Google rendert
dat wel (trager), maar Facebook, LinkedIn en WhatsApp voeren geen JavaScript
uit en toonden bij elke gedeelde link de homepage-kaart, en de bezoeker keek
2 à 3 seconden naar een lege pagina (gemeten 28 oktober 2026).

Daarom draait na `vite build` `scripts/prerender.ts` (in de buildopdracht in
`netlify.toml`, en als `npm run prerender`):

- Voor elk adres uit `dist/sitemap.xml` opent een headless Chromium de
  gebouwde site (met Supabase-data, cookiebanner onderdrukt, GTM en Sentry
  geblokkeerd), scrolt door de pagina en schrijft de volledige HTML naar
  `dist/_prerender/<pad>.html`. Onvolledige pagina's (404, geen kop, lege
  app) worden overgeslagen.
- In `dist/_redirects` komt vóór de catch-all per adres een rewrite naar dat
  bestand (`/catering  /_prerender/catering.html  200`; de homepage met
  `200!`, omdat daar al een bestand bestaat). `public/_redirects` blijft
  ongemoeid; `robots.txt` sluit `/_prerender/` uit.
- De app start daarna gewoon over de momentopname heen (`createRoot` in
  `src/main.tsx`), dus alles blijft dynamisch. De JSON-LD-injecties
  (`StructuredData`, `LandingPageStructuredData`, `FaqSection`) vervangen
  daarom een bestaand script met hetzelfde id in plaats van het te
  verdubbelen; houd dat aan bij nieuwe injecties.
- Omdat de routes lazy zijn, zou `createRoot` de momentopname wissen en de
  bezoeker naar een lege pagina laten kijken tot het chunk van de route
  binnen is (op een trage verbinding ruim een seconde). Daarom bewaart
  `src/lib/prerenderSnapshot.ts` de HTML vóór de eerste render en toont de
  Suspense-fallback van de routes (`PrerenderFallback`) hem tot de echte
  pagina gemount is; daarna toont de fallback niets meer. Vite zet tijdens
  de momentopname zelf al `modulepreload`-links voor de geladen chunks in
  de head, dus die komen mee in de HTML.

Bouwminuten: in productie gaan alle pagina's mee (lokaal 85 pagina's in
ruim een minuut, op Netlify naar verwachting twee tot drie minuten). In
previews en branch-deploys alleen de vaste selectie uit `SUBSET` in het
script (homepage, bedrijfsuitje, groepsreis, wadlopen en één activiteit);
`PRERENDER_ALL=1` dwingt alles af. Chromium staat via
`PLAYWRIGHT_BROWSERS_PATH=0` in `node_modules`, zodat Netlify hem tussen
builds bewaart; ontbreekt hij, dan installeert het script hem zelf.

Start Chromium niet (bijvoorbeeld een ontbrekende systeembibliotheek op de
Netlify-builder), dan waarschuwt het script in het deploylog
(`[prerender] Chromium start niet`) en gaat de deploy door als gewone app:
de site werkt dan, maar zonder momentopnames. In CI (`Productiebuild`) is
dat wél een harde fout (`PRERENDER_REQUIRED=1`), zodat een wijziging die de
prerender breekt niet stil op Netlify belandt. Controleer na een deploy met
`curl -s https://bureauvlieland.nl/teamuitje-vlieland | grep '<h1'`: staat de
kop in de HTML, dan werkt het.

Lokaal: `npx vite build && PRERENDER_CHROMIUM_PATH=<pad naar chromium>
npm run prerender` (de variabele alleen als de Playwright-browser van het
project niet geïnstalleerd is).

### Deelplaatjes (WhatsApp, Facebook, LinkedIn)

Elke publieke pagina heeft een eigen `og:image`, via `socialImageMeta()` in
`src/lib/socialImage.tsx`. De vaste plaatjes staan in `public/og/<naam>.jpg`
(1200 × 630, jpg, onder de 300 kB: webp en grotere bestanden laat WhatsApp
weg) en komen uit `scripts/og-images.sh` (ImageMagick); de uitkomst wordt
meegecommit. Nieuwe pagina: regel toevoegen aan dat script, draaien, en in de
`<Helmet>` `{socialImageMeta("/og/<naam>.jpg")}` zetten. Foto's uit Supabase
gaan via `transformImageUrl(url, { width: 1200 })`, dan levert de opslag een
jpeg. WhatsApp bewaart een eenmaal opgehaalde kaart lang: test een wijziging
met een toevoeging aan het adres (`?v=2`) of ververs via de Facebook Sharing
Debugger.

## Backend — via GitHub Actions naar Supabase

Alles onder `supabase/`: de edge functions (`supabase/functions/`), de
databasemigraties (`supabase/migrations/`) en `supabase/config.toml`. Dat gaat
**niet** via Netlify. De backend draait in een eigen Supabase-project
(`utshmnyrjzwtrpttxdlw`) en wordt bij elke merge naar `main` gedeployed door de
workflow "Deploy Supabase" (zie hieronder). Een wijziging onder `supabase/` die
op `main` staat maar niet is gedeployed, draait dus niet: kijk bij *Actions →
Deploy Supabase* of de run groen is.

### Auth-instellingen staan niet in de deploy

De workflow deployt functies en migraties, maar pusht de `[auth]`-secties van
`supabase/config.toml` niet. Die waarden zijn documentatie van wat in het
dashboard moet staan.

- *Authentication → URL Configuration*: Site URL en redirect-URL's.
- *Authentication → Sign In / Providers → Email → Email OTP expiration*:
  86400 s = 24 uur, de geldigheid van de links voor wachtwoord vergeten,
  admin-reset, uitnodigen en opnieuw uitnodigen. Dit is het maximum van het
  dashboardveld; meer kan alleen via de Management API (`mailer_otp_exp`) en
  wordt door Supabase ontraden.

Wijzig je de termijn, pas dan ook de teksten aan die hem noemen: mailtemplate
`partner_password_reset`, fallbacks in `send-partner-reset-email` en
`admin-reset-partner-password`, `PartnerLogin`, `PartnerResetPassword`,
`PartnerGuides`.

### Controleren of de nieuwe backend draait

Open de run in *Actions → Deploy Supabase*: de stap "functions deploy" noemt de
gedeployde functies, de migratiestap de toegepaste bestanden. Daarnaast staat
elke functie met zijn laatste versie in het Supabase-dashboard onder *Edge
Functions*.

## Netlify: bouwminuten

Netlify bouwt bij elke push naar `main` en bij elke pull request (deploy
preview). Het gratis plan heeft 300 bouwminuten per maand; op 8 september
2026 was dat op en moest een betaald plan worden afgesloten. Twee dingen
houden het verbruik laag:

1. `netlify.toml` heeft een `ignore`-regel: wijzigt een commit alleen
   `docs/`, `supabase/`, `.github/`, `.lovable/` of markdownbestanden, dan
   bouwt Netlify niet. Die wijzigingen gaan via GitHub Actions of zijn tekst.
2. Deploy previews voor pull requests kunnen uit (Netlify → Site
   configuration → Build & deploy → Deploy Previews → "None"). GitHub Actions
   controleert de productiebuild al op elke PR; de preview-URL is handig maar
   niet nodig.

## AI-aanbieder (Claude of Gemini)

Alle AI-aanroepen lopen via `supabase/functions/_shared/ai.ts`. Staat het
secret `ANTHROPIC_API_KEY` bij de edge functions, dan gaat alles naar Claude
(`claude-opus-5`); anders naar Gemini via `GEMINI_API_KEY`, met terugval op
andere Gemini-modellen als een model verdwijnt of aan zijn limiet zit. Beide
sleutels tegelijk kan: Claude eerst, Gemini bij een storing of als Anthropic
de sleutel niet (meer) accepteert (401/403).

Sleutel toevoegen: Supabase-dashboard → Edge Functions → Secrets →
`ANTHROPIC_API_KEY`. Geen herdeploy nodig; functies lezen het secret bij de
volgende aanroep. Een Anthropic-sleutel maak je op
<https://console.anthropic.com/settings/keys>. Zet de sleutel nooit in de
repo of in een chat.

## De GitHub-workflow "Deploy Supabase"

`.github/workflows/deploy-supabase.yml` deployt edge functions en migraties bij
elke merge naar `main` die iets onder `supabase/` raakt. Hij draait alleen als
de repository-variabele `SUPABASE_DEPLOY_ENABLED` op `true` staat; zonder die
variabele slaat de job zichzelf over.

Eenmalig ingericht (nodig bij een nieuw project of nieuwe token):

1. Personal access token op <https://supabase.com/dashboard/account/tokens>.
2. GitHub: *Settings → Secrets and variables → Actions → Secrets* →
   `SUPABASE_ACCESS_TOKEN`.
3. Voor migraties ook `SUPABASE_DB_PASSWORD` (Supabase → Project Settings →
   Database). Zonder dit geheim worden alleen functies gedeployed.
4. Variabele `SUPABASE_DEPLOY_ENABLED` = `true`.
5. `project_id` in `supabase/config.toml` en de `VITE_SUPABASE_*`-waarden in
   `.env` moeten naar dit project wijzen.

Handmatig draaien kan via *Actions → Deploy Supabase → Run workflow*, met
een lijst functies en een schakelaar om migraties over te slaan. Vanaf een eigen
machine werkt ook `npx supabase login`, `npx supabase link --project-ref <ref>`,
`npx supabase functions deploy [naam]` en `npx supabase db push`.

Faalt de migratiestap met "Found local migration files to be inserted before the
last migration on remote database", dan is een migratie gemerged met een oudere
datum dan de laatste in productie (twee branches naast elkaar). Alles erna blijft
dan wachten. Start de workflow handmatig met de schakelaar *include_all* (zelfde
als `supabase db push --include-all`); controleer eerst wat de achterliggende
migratie doet, want die draait buiten de volgorde van de datums.

De workflow gebruikt een vaste CLI-versie (`version:` bij `supabase/setup-cli`).
Met `latest` vraagt de actie bij elke run de nieuwste release op bij de
GitHub-API, en dat verzoek loopt zonder token geregeld tegen "rate limit
exceeded" aan. Bijwerken: nieuw nummer invullen (`npm view supabase version`
geeft de laatste).

Faalt een migratie halverwege, dan zijn de migraties ervóór wél toegepast en
geregistreerd; alleen de gefaalde en latere blijven staan. De volgende run
probeert precies die opnieuw. Een nog niet toegepaste migratie mag je dus
gewoon aanpassen in plaats van een nieuwe ernaast te zetten.

Wat de workflow bewust níet doet: functies verwijderen die van schijf zijn
(`temp-invoice-pdf-audit` gaat dus mee zolang hij er staat), secrets zetten, of
op pull requests draaien. Verwijderen kan wel expliciet: *Run workflow* met
bij *delete_functions* de namen (spatie-gescheiden) van functies die al uit
`supabase/functions/` zijn gehaald; de workflow weigert namen die nog in de
repo staan.

## Volgorde bij een release die beide raakt

Een migratie die een kolom toevoegt, en een frontend die die kolom leest:
merge ze samen; de workflow deployt de backend direct daarna. Netlify is
meestal eerder klaar; de minuten waarin de frontend een kolom leest die er nog
niet is, vang je op door de frontend tegen een ontbrekende kolom bestand te
maken — niet door de volgorde te proberen te sturen.

## Valkuil: datamigraties op `building_blocks`

De trigger `trg_prevent_partner_publish_building_blocks` laat alleen admins en
de service-rol de velden `status`, `is_published` en `is_active` wijzigen. Een
migratie draait via de CLI zonder auth-context, dus ook een `UPDATE` uit een
migratie wordt geweigerd ("Partners cannot change publish/status fields").
Gebeurd op 17 september 2026 bij de merge van de wizard-PR: de eerste van drie
migraties faalde, de CLI stopte, en de twee erna zijn ook niet toegepast.

Zet in zo'n migratie de trigger tijdelijk uit en meteen weer aan:

```sql
ALTER TABLE public.building_blocks DISABLE TRIGGER trg_prevent_partner_publish_building_blocks;
UPDATE public.building_blocks SET status = 'published', is_published = true WHERE id = '...';
ALTER TABLE public.building_blocks ENABLE TRIGGER trg_prevent_partner_publish_building_blocks;
```

## Valkuil: migratieversies moeten uniek zijn

`supabase db push` legt elke migratie vast in `supabase_migrations.schema_migrations`
met het versienummer uit de bestandsnaam als sleutel. Twee bestanden met
hetzelfde nummer (zoals `20261123120000_projecttotaal-…` en
`20261123120000_factuurnummer-…`, op dezelfde dag uit twee takken gemerged)
gaan dus niet samen: de eerste wordt toegepast, de tweede faalt met
`duplicate key value violates unique constraint "schema_migrations_pkey"`,
en omdat de deploy daar stopt landt óók geen enkele latere migratie meer. Zo
stonden van 23 november tot 7 december 2026 de jaarreeks voor
factuurnummers, de resetlink van 24 uur en de commissietelling niet in
productie terwijl de functies wél gedeployed waren. De oplossing is het
tweede bestand een nieuw nummer geven (hier `20261123120001`); `db push`
past daarna alles toe wat nieuwer is dan de laatst vastgelegde versie. CI
("Migratieversies zijn uniek") weigert een dubbel nummer sinds 7 december.

## Valkuil: cron-jobs, `verify_jwt` en de wachttijd van pg_net

Elke cron-job die een edge function aanroept (`net.http_post` in
`cron.job.command`) moet de anon key **twee keer** meesturen: als `apikey`
én als `Authorization: Bearer …`. Onder Lovable Cloud stond `verify_jwt` bij
elke functie uit en volstond `apikey`; in het eigen project bepaalt
`supabase/config.toml` dat per functie, en de CLI-standaard voor functies
die er niet in staan is `true`. De gateway weigert een aanroep zonder
Authorization-header dan met 401 "Missing authorization header". Zo
draaiden cron-watchdog, critical-selftest, flag-missing-partner-invoices,
auto-close-past-execution, auto-close-monitor, send-arrival-reminder en
map-sync-blocks van 8 tot 21 september 2026 geen enkele keer, en de watchdog
kon dat niet melden omdat hij zelf ook geweigerd werd. Migratie
`20260921113000_cron-bearer-en-timeout.sql` vult bij elke job aan wat
ontbreekt. De jobs zijn in de loop van de tijd op vier manieren geschreven:
een JSON-literal met alleen `apikey` (de jobs uit deze repo), Lovable-stijl
met alleen `Authorization` (de jobs die Lovable rechtstreeks in de database
zette), `jsonb_build_object(...)` en zonder headers. De eerste versie van de
migratie kende alleen de eerste vorm en had een controleblok dat de hele
migratie liet falen zodra één job niet klopte; daardoor mislukte de deploy
van 21 september en bleef ook de rest kapot. Nu geeft een onbekende vorm een
`WARNING` met de jobnaam, en meldt de watchdog zo'n job de volgende ochtend.
Een nieuwe job schrijf je zo:

```sql
select cron.schedule('mijn-taak-daily', '0 6 * * *', $cron$
  insert into public.cron_dispatch_log (jobname, request_id)
  select 'mijn-taak-daily', net.http_post(
    timeout_milliseconds := 120000,
    url := 'https://utshmnyrjzwtrpttxdlw.supabase.co/functions/v1/mijn-taak',
    headers := '{"Content-Type":"application/json","apikey":"<anon key>","Authorization":"Bearer <anon key>"}'::jsonb,
    body := '{"triggeredBy":"cron"}'::jsonb
  );
$cron$);
```

De anon key is de publieke sleutel uit `.env` (`VITE_SUPABASE_PUBLISHABLE_KEY`),
geen geheim. Zet `timeout_milliseconds` altijd op 120000: de standaard van
pg_net is 5 seconden, en een functie die langer doet (check-pending-items,
send-guest-details-reminder) werd daardoor elke dag als "fout" gemeld terwijl
hij gewoon doorliep.

Een gemiste run inhalen kan in Admin → Email health met "Nu uitvoeren" bij
de taak (`run_scheduled_job_now`, migratie `20261207140000`): dat voert
hetzelfde commando uit als pg_cron, dus de uitkomst komt gewoon in
`cron_dispatch_log` en de kaart wacht erop. De watchdog slaat sinds
7 december 2026 pas alarm bij twee fouten op rij (`consecutive_failures`
uit `get_scheduled_job_health`); één 503 van de gateway, zoals die dag bij
vier taken, is alleen informatie in de uitkomst van de controle.

Een functie die de Authorization-header zelf bekijkt, moet de anon key als
Bearer-token herkennen als systeemverkeer: `isAnonBearer()` uit
`_shared/jwt-role.ts` (zie `auto-close-past-execution` en `map-sync-blocks`).
Vergelijk niet met `SUPABASE_ANON_KEY` uit de omgeving van de functie: die
waarde wijkt sinds de verhuizing af van de anon key die de cron meestuurt.

Let op: CI draait de Deno-tests met `--no-check`. Een verkeerde functienaam
in een edge function valt dus pas op bij het draaien (de commissiecontrole
stond van 6 tot 21 september op een `ReferenceError`). Laat een test de code
echt uitvoeren, zoals `_shared/commissionReconciliationData.test.ts` met een
nep-client doet, of draai `deno check` op de functie voordat je pusht.

Een functie met een Deno-test importeert supabase-js via
`https://esm.sh/@supabase/supabase-js@2`, niet via `npm:`: CI draait de tests
zonder `deno install`, en een `npm:`-import zoekt dan vergeefs in
`node_modules` ("Could not find @supabase/supabase-js in a node_modules
folder", PR 115). In productie werken beide vormen.

## Valkuil: commissiefacturen zijn na "Definitief maken" bevroren

Een commissiefactuur (`commission_invoices` met regels in
`commission_invoice_lines`) is alleen als concept vrij te bewerken. Zodra hij
definitief is, bewaken twee triggers de tabel: `guard_commission_invoice_lifecycle`
(geen verwijderen van een niet-concept, nummer onveranderlijk, alleen de
overgangen `draft → final → sent → forwarded → paid` en `final/sent/forwarded →
credited`, bedragen en ontvanger bevroren) en `guard_commission_invoice_lines_frozen`
(regels van een definitieve factuur zijn onaantastbaar). Een datamigratie die
"even" een bedrag of regel corrigeert op een definitieve factuur faalt daarom
met een duidelijke melding. Dat is de bedoeling: corrigeer via `credit_commission_invoice`
(creditnota plus nieuwe factuur), niet met een `UPDATE`.

Het factuurnummer komt sinds 23 november 2026 uit `sales_invoice_sequences`
via `next_sales_invoice_number(datum)` (`next_commission_invoice_number` is
daar een alias op): één rij per jaar, nummer `JJNNNN`, dezelfde reeks als de
klantfacturen (`docs/nummering.md`), vergrendeld met `INSERT … ON CONFLICT DO
UPDATE`. Zet nooit handmatig een nummer in `invoice_number` en reset de reeks
niet; een gat in de reeks is geen probleem, een dubbel nummer wel. Oude
nummers (`BVC-JJMM-NNNN`, `FV-BV-…`) blijven staan.

De koppeling tussen factuur en bron is `commission_invoice_id` op
`program_request_items`, `accommodation_quotes` en `partner_purchase_invoices`.
`commission_status` op die bronnen is afgeleid: de trigger
`sync_commission_sources_from_invoice` zet hem op `invoiced`, `paid` of terug
op `pending` wanneer de factuurstatus verandert. Schrijf `commission_status`
dus niet zelf in een migratie of edge function; zet of wis `commission_invoice_id`
via de databasefuncties (`save_commission_invoice_draft`,
`delete_commission_invoice_draft`, `credit_commission_invoice`). Partners kunnen
de kolom niet aanraken: de bestaande partner-guards weigeren elke wijziging
(een kolom-`REVOKE` werkt niet tegen de tabelbrede `authenticated`-grant).
Ook de bankmatching (Bankafschriften, type "Commissie") betaalt een factuur
via diezelfde statuswissel `sent/forwarded → paid`, nooit met een losse
`UPDATE` op de bronnen.

De oude pro-forma-flow is in fase 4 van `docs/plan-commissiefacturen.md`
verwijderd (`process-completed-items`, `confirm-partner-commission`,
`confirm-pending-commissions`, `get-admin-commissions`,
`update-commission-status`). Verwijderen uit de repo haalt een functie niet
uit Supabase; geef de namen mee aan de `delete_functions`-invoer van de
workflow "Deploy Supabase" (zie boven). De statussen `pending_confirmation`
en `confirmed` op `commission_status` komen niet meer voor; alleen `pending`,
`invoiced`, `paid` en `not_applicable`.
