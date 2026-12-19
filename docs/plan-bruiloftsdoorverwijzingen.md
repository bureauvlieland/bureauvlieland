# Plan: doorverwijzingen van bruiloftsaanvragen bijhouden

Status: fase 1 en fase 2 gebouwd op 28 september 2026 (akkoord Erwin, met
de voorgestelde keuzes bij de beslispunten). "Island Events" is in de admin
de partner WestCord Strandhotel Seeduyn (`strandhotel-seeduyn`). Fase 3
(factuur maken) is gebouwd op 10 december 2026 als fase 3 van
`docs/plan-website-2027.md`, samen met een staffel per soort doorverwijzing
(bruiloft of evenement).

Aanleiding: Bureau Vlieland voert geen bruiloften meer uit. Binnenkomende
bruiloftsaanvragen gaan naar partners (voorlopig Island Events en Paal 50).
Per geboekte bruiloft ontvangt het bureau een vaste doorverwijsvergoeding.
Doorverwijzingen, hun status en de facturatie ervan moeten in de admin
bijgehouden worden.

## Wat er nu is

- **Bruiloften op de site.** `/trouwen-op-vlieland` verwijst sinds de
  herpositionering door naar vlieland.nl. Op `/offerte` staat "Bruiloft"
  nog als type in de keuzelijst, maar dat veld wordt niet opgeslagen: het
  offerteformulier schrijft niets in de database en stuurt alleen twee
  mails (bureau en klant). Het type gaat alleen naar GA4. Ook `llms.txt`
  noemt bruiloften nog als dienst.
- **Waar een bruiloftsaanvraag dus binnenkomt.** Als mail in de
  `sales_inbox` (bureau-mail via `inbound-email`, AI-scan vult naam, e-mail,
  telefoon, aantal personen en datums in), of als project in
  `program_requests` met `origin = 'maatwerk_prive'` ("Trouwen, jubileum,
  familie- of vriendenweekend" in de wizard). Er is geen aparte klanten- of
  aanvragentabel met een categorie "bruiloft".
- **Partners.** Tabel `partners` met tekst-id, login-`email` (verplicht) en
  optioneel `contact_email` ("notificaties naar dit adres i.p.v. het
  loginadres"). Geen instellingen-jsonb; vlaggen zijn losse kolommen
  (`is_active`, `is_public`, `pays_by_direct_debit`). Twee triggers
  (`guard_partner_self_update`, `protect_partner_self_update_fields`)
  beschermen admin-velden tegen wijziging door de partner zelf; elke nieuwe
  admin-kolom hoort in beide. Het detailscherm
  (`AdminPartnerDetail.tsx`) is één formulier met een Opslaan-knop; vlaggen
  staan als `Switch` in de kaart "Instellingen".
  - Paal 50 bestaat als partner `paal-50`.
  - Island Events bestaat niet als losse partner: de bruiloften lopen via
    WestCord Strandhotel Seeduyn (`strandhotel-seeduyn`, Erwin, 28
    september), een van de drie WestCord-hotels met
    `contact_email = info@islandevents.nl`. De migratie zet de vlag aan
    voor `paal-50` en `strandhotel-seeduyn`.
- **Facturatie.** Twee uitgaande factuurtypes: `bureau_invoices` (aan
  klanten, per project) en `commission_invoices` + `commission_invoice_lines`
  (aan partners, nummer `BVC-jjmm-nnnn` via trigger, PDF in de browser met
  `renderInvoicePdf`, versturen via `send-commission-invoice-to-partner`,
  doorsturen naar Snelstart, handmatig "betaald"). De regels zijn gekoppeld
  aan programma-onderdelen, logiesoffertes of inkoopfacturen; vrije regels
  kunnen in de tabel wel, maar niet in de UI. Zie "Facturatie: wat kan".
- **Mail.** Mailjet via edge functions, templates in `email_templates`
  (bewerkbaar in admin, aanmaken alleen via migratie), `email_log` met
  `related_request_id`/`related_partner_id` en vrije `metadata`. Cc wordt
  in geen enkel admin-dialoog ondersteund; het Mailjet-type kent `Cc` wel.
- **Conventies** die het ontwerp volgt: migraties met Nederlandse
  slug en toelichting, RLS met `public.is_admin(auth.uid())` plus grants
  (de test `migrationsRlsCoverage` eist dat), `types.ts` handmatig
  bijwerken, pagina's onder `src/pages/admin/` met `AdminLayout`, menu in
  `AdminLayout.tsx`, pure logica in `src/lib/` met vitest-tests in
  `src/lib/__tests__/`, instellingen in `app_settings`, cron via
  `cron.schedule` in een migratie. Geen anonimisering of bewaartermijn-logica
  bestaat er nog; de privacyverklaring noemt wel "zolang nodig" en zeven
  jaar voor factuurgegevens.

## Fase 1: basis

### Datamodel (één migratie, `20260928..._bruiloftsdoorverwijzingen.sql`)

**`partners`, twee kolommen**

| Kolom | Type | Betekenis |
|---|---|---|
| `receives_wedding_referrals` | boolean not null default false | Ontvangt bruiloftsdoorverwijzingen |
| `wedding_referral_email` | text null | Apart adres voor doorverwijzingen; leeg = `contact_email`, anders `email` |

Beide kolommen komen in de twee beschermtriggers (admin-only). De migratie
zet de vlag aan voor `paal-50` en `strandhotel-seeduyn`.

**`wedding_referral_fee_schedules` (staffel, met ingangsdatum)**

| Kolom | Type |
|---|---|
| `id` | uuid pk |
| `effective_from` | date not null unique |
| `tiers` | jsonb not null, bijv. `[{"max_guests":50,"fee":350},{"max_guests":100,"fee":550},{"max_guests":null,"fee":750}]` |
| `multi_day_surcharge` | numeric(10,2) not null default 0 |
| `note` | text |
| `created_at`, `updated_at` | timestamptz |

Seed: één rij met ingangsdatum 1 januari 2026, de staffel 350/550/750 en
toeslag 250. Een tariefwijziging is een nieuwe rij met een latere
ingangsdatum; oude rijen blijven staan. Welke staffel geldt, bepaalt de
**datum doorverwezen** (het moment waarop de afspraak met de partner
ontstaat). Alternatief is de boekingsdatum; dat is één regel in de
berekening.

**`wedding_referrals` (de doorverwijzing)**

| Groep | Kolommen |
|---|---|
| Bruidspaar | `couple_names` text not null, `couple_email` text, `couple_phone` text |
| Koppeling | `request_id` → `program_requests` (null), `sales_inbox_id` → `sales_inbox` (null) |
| Partner | `partner_id` → `partners` (not null, on delete restrict) |
| Data | `requested_at` date not null, `referred_at` date not null, `expires_at` date not null (= `referred_at` + 18 maanden, door een trigger gevuld als hij leeg is) |
| Verwachte bruiloft | `expected_wedding_date` date null, `expected_wedding_precision` text check in (`day`,`month`) default `day` (bij `month` staat de eerste van de maand) |
| Schatting | `estimated_guests` integer |
| Notities | `notes` text |
| Status | `status` text check in (`referred`,`booked`,`not_proceeded`,`expired`) default `referred`, `status_changed_at` timestamptz |
| Uitkomst | `final_wedding_date` date, `final_day_guests` integer, `is_multi_day` boolean not null default false |
| Vergoeding | `fee_schedule_id` → staffel, `fee_calculated_amount` numeric(10,2) (uit staffel), `fee_amount` numeric(10,2) (definitief, gelijk aan berekend tenzij overschreven), `fee_override_note` text |
| Factuur | `invoice_status` text check in (`not_applicable`,`to_invoice`,`invoiced`,`paid`) default `not_applicable`, `invoice_number` text, `invoice_date` date, `invoice_paid_at` date |
| Privacy | `anonymized_at` timestamptz |
| Fase 2 | `referral_email_log_id` → `email_log` (null) |
| Systeem | `id`, `created_at`, `updated_at`, `created_by` |

Databaseregels als vangnet, naast de logica in de app:

- check: `fee_amount` alleen gevuld bij status `booked`;
- check: `invoice_status` alleen anders dan `not_applicable` bij status
  `booked`;
- functie `public.expire_wedding_referrals()` zet `referred` op `expired`
  als `expires_at < current_date`; een dagelijkse `cron.schedule` roept
  hem aan (SQL-functie, geen edge function nodig). De admin-pagina roept
  dezelfde functie bij het laden aan, zodat het overzicht ook klopt als de
  cron nog niet gedraaid heeft.

RLS: alleen `is_admin` (select, insert, update, delete), grants aan
`authenticated` en `service_role`, `updated_at`-trigger. Persoonsgegevens
staan uitsluitend in deze admin-only tabel.

### Logica in `src/lib/` (getest)

- `weddingReferralFee.ts`: `pickFeeSchedule(schedules, datum)`,
  `calculateReferralFee({ dayGuests, multiDay }, schedule)`. Grenzen:
  50 → 350, 51 → 550, 100 → 550, 101 → 750, meerdaags +250.
- `weddingReferrals.ts`: statusovergangen (`applyStatusChange`: naar
  `booked` zet `invoice_status` op `to_invoice` en legt de vergoeding vast;
  weg van `booked` maakt vergoeding en factuurstatus weer leeg, tenzij al
  gefactureerd, dan geblokkeerd), `shouldExpire(referral, vandaag)`,
  `seasonOf(referral)` (jaar van definitieve, anders verwachte trouwdatum,
  anders datum doorverwezen), `summarizeBySeason`, `buildControlList`,
  `toCsv`, `anonymize(referral)` en `isDueForAnonymization(referral,
  vandaag)` (2 jaar na betaald, of 2 jaar na niet doorgegaan/vervallen).
- Tests in `src/lib/__tests__/weddingReferralFee.test.ts` en
  `weddingReferrals.test.ts`: staffelgrenzen, toeslag, staffelkeuze op
  datum (een latere staffel raakt een eerdere doorverwijzing niet),
  overschrijven met opmerking, automatisch vervallen (precies op en na de
  vervaldatum, niet bij andere statussen), alle statusovergangen,
  seizoensbepaling, samenvatting, controlelijst en CSV.

### Schermen

Nieuwe pagina `/admin/bruiloften` (`AdminWeddingReferrals.tsx`), menu
"Operationeel" → "Bruiloften", met vier tabbladen:

1. **Doorverwijzingen.** Tabel met bruidspaar, partner, doorverwezen op,
   (verwachte) trouwdatum, gasten, status, vergoeding, factuurstatus.
   Filters: partner, status, factuurstatus, seizoen. Knop "Nieuwe
   doorverwijzing" en klikken op een rij openen een `Sheet`
   (`WeddingReferralSheet.tsx`):
   - aanmaken: bruidspaar, partner (alleen partners met de vlag aan),
     koppeling aan bestaand project (zoeken op naam/e-mail in
     `program_requests`, optioneel), datum aanvraag, datum doorverwezen,
     verwachte trouwdatum (dag of alleen maand/jaar), geschat aantal
     gasten, notities; vervaldatum wordt getoond en volgt de datum
     doorverwezen;
   - afloop: status, definitieve trouwdatum, definitief aantal daggasten,
     meerdaags; bij "geboekt" verschijnt direct de berekende vergoeding met
     de gebruikte staffel, een veld om te overschrijven en een verplichte
     opmerking bij overschrijven; factuurstatus, factuurnummer,
     factuurdatum, betaald op;
   - knop "Persoonsgegevens anonimiseren" (met bevestiging) zodra de
     doorverwijzing is afgerond; de lijst toont een markering bij
     doorverwijzingen die daarvoor in aanmerking komen.
2. **Per seizoen.** Per partner per seizoen: doorverwezen, geboekt, niet
   doorgegaan, vervallen, te factureren, gefactureerd, betaald (bedragen
   excl. btw), met totaalregel.
3. **Controlelijst.** Per partner: doorverwijzingen waarvan de (verwachte)
   trouwdatum verstreken is en de status nog "doorverwezen" is. Knop
   "Exporteer CSV" per partner (puntkomma-gescheiden met BOM, zoals de
   bestaande exports, opent in Excel). PDF kan later via `jspdf` als dat
   handiger blijkt voor het versturen.
4. **Staffel.** Lijst van staffels met ingangsdatum; nieuwe staffel
   toevoegen (ingangsdatum, drie grenzen/bedragen, toeslag, toelichting).
   Een staffel waar al doorverwijzingen aan hangen is niet te wijzigen,
   alleen te vervangen door een nieuwe met latere ingangsdatum.

Partnerdetail: in de kaart "Instellingen" een blok "Bruiloften" met de
schakelaar "Ontvangt bruiloftsdoorverwijzingen" en het veld "E-mailadres
voor doorverwijzingen (optioneel)", met de uitleg welk adres anders geldt.

Verder: route en lazy import in `App.tsx`, titel in `ADMIN_TITLE_MAP`,
`types.ts` bijgewerkt, `roadmap.md` een regel.

### Buiten fase 1, maar klein

- "Bruiloft" uit de keuzelijst op `/offerte` halen en `llms.txt` aanpassen
  zou passen bij "voert geen bruiloften meer uit". Dat is een aparte,
  bewuste keuze; ik raak het in fase 1 niet aan.

## Fase 2: doorverwijsknop (gebouwd op 28 september)

Gebouwd zoals hieronder gepland, in een eigen pull request na fase 1.
Bestanden: migratie `20260928150000_bruiloftsdoorverwijzing-mail.sql`
(template), edge function `send-wedding-referral` met `index_test.ts`,
cc-suppressie in `_shared/mailjet-send.ts`, dialoog
`WeddingReferralDialog.tsx`, knop in de sales-inbox en in het projectmenu,
en "Mail bekijken" op de doorverwijzing. In testmodus (preview) gaat de mail
naar het testadres zonder cc. Een sales-inboxmail gaat na doorverwijzen op
"verwerkt" met een notitie; bij een project komt de mail in het
communicatiedossier en gaat reply-to naar het project.

1. **Template** `wedding_referral_customer` via migratie in
   `email_templates` (daarmee bewerkbaar op `/admin/email-templates`), met
   variabelen `customer_name`, `partner_name`, `partner_email`,
   `partner_website`, `expected_wedding_date`, `number_of_people`; registratie
   in `emailTemplateVariables.ts`.
2. **Edge function `send-wedding-referral`** (admin-only): body
   `{ partnerId, requestId? | salesInboxId?, couple, subject, body }`.
   Stuurt de mail aan het bruidspaar met de partner in cc (het
   doorverwijsadres, anders contact-, anders loginadres), logt in
   `email_log` (`email_type = 'wedding_referral'`, `related_partner_id`,
   `related_request_id`, metadata met cc), maakt de `wedding_referrals`-rij
   aan met `referral_email_log_id`, en zet bij een sales-inboxmail de status
   op `processed` met een notitie. Cc vereist twee kleine uitbreidingen in
   `_shared/mailjet-send.ts`: de suppressiecontrole ook over `Cc`, en de
   testmodus-omleiding ook voor cc-adressen. Deno-test naast de functie en
   registratie in `edgeFunctionTestCoverage.ts`.
3. **Knop "Doorverwijzen naar…"** op twee plekken: in de sales-inbox bij
   een nieuwe mail (naast "Maak project") en in het menu van een project
   (boven "Aanvraag annuleren"). Dialoog: partner kiezen (alleen met vlag),
   onderwerp en tekst uit de template, vooringevuld met gegevens uit de
   aanvraag, bewerkbaar, cc zichtbaar. Na verzenden opent de nieuwe
   doorverwijzing.
4. De verzonden mail is via `referral_email_log_id` terug te lezen in het
   bestaande `EmailLogDetailDialog`.

## Melding partner: bruidsparen die al bij de partner bekend waren (gebouwd 29 september)

Vraag van Erwin: hoe ga je om met bruidsparen die zelf al contact hadden met
de partner? Controleren kan alleen via de partner zelf; de regel is "wie het
eerst aantoonbaar contact had, heeft de klant". Wat er is gebouwd:

- De partner meldt binnen vijf werkdagen als het bruidspaar al bekend was,
  met de datum van het eerste contact. Blijft die melding uit, dan geldt de
  doorverwijzing. (Sinds 4 oktober staat die vraag niet meer in de mail aan
  het bruidspaar, maar in een eigen mail aan de partner met een link; zie
  "Mail aan de partner" hieronder.)
- Op de doorverwijzing: "Melding partner" (geen melding / al bekend bij
  partner, met datum melding, datum eerste contact en toelichting). Bij
  "al bekend" is de vergoeding bij een boeking nul, met de melding als
  reden; handmatig aanpassen blijft mogelijk.
- In de lijst: "Wacht op partner t/m …", daarna "Bevestigd nieuw"
  (berekend uit datum doorverwezen plus vijf werkdagen, geen cron), of
  "Al bekend". De controlelijst-CSV heeft een kolom "Melding partner".
- In het doorverwijsdialoog: waarschuwing als het e-mailadres al in een
  eerdere doorverwijzing of aanvraag voorkomt (alleen onze eigen gegevens),
  en het intakeveld "Eerder contact volgens het bruidspaar".
- **Afspraak met de partners** (Erwin): de vijf werkdagen staan alleen
  overeind als ze in de afspraak met Paal 50 en Seeduyn zijn vastgelegd.

## Mail aan de partner en de "al bekend"-link (gebouwd 4 oktober)

Opdracht van Erwin: de mail aan het bruidspaar krijgt een nieuwe tekst en de
partner krijgt op hetzelfde moment een eigen mail met alle gegevens en een
link om "al bekend" te melden.

- **Mail aan het bruidspaar** (sjabloon `wedding_referral_customer`, onderwerp
  "Uw bruiloft op Vlieland"): nieuwe tekst met de placeholders `voornaam`,
  `trouwdatum`, `partner_naam`, `aantal_gasten` en `partner_email`; de
  partner blijft in cc, de huisstijlvoettekst blijft. De aanhef gebruikt de
  voornamen: "Anna & Bram de Vries" wordt "Anna en Bram". Zonder trouwdatum
  of aantal gasten valt dat stukje uit de zin weg in plaats van leeg te
  staan. **De migratie vervangt de bestaande tekst, ook als die in de admin
  was aangepast.**
- **Mail aan de partner** (nieuw sjabloon `wedding_referral_partner`, bij
  Email Templates te bewerken): naar het doorverwijsadres van de partner
  (anders het contactadres, anders het loginadres), zonder cc. Met naam,
  e-mail, telefoon, gewenste datum, aantal gasten, overnachtingen en de
  aanvraag zoals ingevuld. Lege velden (telefoon, datum, gasten,
  overnachtingen) vallen weg. De overnachtingen komen uit de gekoppelde
  logiesaanvraag van het project; bij een sales-inboxmail is er geen
  verblijf bekend. De aanvraagtekst is bij een project de vrije tekst van de
  klant plus de overige formuliervelden (organisatie, groepssituatie,
  meerdere opgegeven data, wensen voor het logies); bij een sales-inboxmail
  de volledige mailtekst plus organisatie, budget en bron uit de scan. De
  interne notities van de admin gaan niet mee. De aanhef is de voornaam van
  de contactpersoon van de partner, anders de naam van de partner. In
  testmodus (preview) gaan beide mails naar het testadres.
- **De mail wordt vastgelegd** bij de doorverwijzing, net als die aan het
  bruidspaar (`partner_email_log_id`, "Mail bekijken" op de doorverwijzing).
  Mislukt de partnermail, dan blijft de doorverwijzing staan en krijgt de
  admin een waarschuwing; mislukt de mail aan het bruidspaar, dan komt er
  geen doorverwijzing.
- **De link** (`/doorverwijzing/:token`, zonder login): een geheim token per
  doorverwijzing (`claim_token`, 122 bits). De pagina vraagt of het
  bruidspaar al bekend was, met een verplicht datumveld voor het eerste
  contact en een optionele opmerking. De datum moet echt zijn en op of vóór
  de dag van doorverwijzing liggen; een latere datum betekent dat het
  bruidspaar nog niet bekend was. De link werkt tot en met de vijfde
  werkdag (Nederlandse tijd, feestdagen tellen niet mee) na de
  doorverwijsmail, daarna toont de pagina dat hij verlopen is en
  verandert er niets meer. Een tweede melding overschrijft niets. De mail
  noemt de uiterste datum erbij.
- **Wat een melding doet**: de doorverwijzing krijgt `partner_claim =
  already_known` met datum eerste contact, opmerking, tijdstip van de
  melding en herkomst "link", en het bureau krijgt een werkbanktaak én een
  mail (sinds 13 oktober, zie hieronder). De status blijft "doorverwezen". Een aparte status of "niet doorgegaan" is
  bewust niet gekozen: het bruidspaar kan gewoon bij de partner boeken, en
  "niet doorgegaan" zou dat in de aantallen per seizoen als mislukt
  tellen. De boeking telt dus mee, met vergoeding nul en de melding als
  reden. De factuurstatus blijft dan "n.v.t." (zie hieronder).
- **"Bevestigd nieuw"** blijft berekend uit de datum doorverwezen plus vijf
  werkdagen, zonder melding; dezelfde berekening bepaalt of de link nog
  werkt (`supabase/functions/_shared/weddingReferralDates.ts`, gedeeld met de
  admin). Er is dus geen cron en geen opgeslagen status die kan afwijken.
- **Zichtbaar in de admin**: onder "Melding partner" staat of de partner via
  de link of de admin het vastlegde (met tijdstip), of de link nog werkt of
  verlopen is, en beide verzonden mails zijn te lezen. Wie de doorverwijzing
  opslaat terwijl de partner net gemeld heeft, krijgt een melding en
  overschrijft niets.
- **Rechtgezet**: een boeking met vergoeding nul (al bekend) kreeg
  factuurstatus "te factureren". Nu is dat "n.v.t." en toont het scherm
  "Geen factuur: de vergoeding is nul".
- **Beperking**: meldt de partner na een al vastgelegde boeking (binnen de
  vijf werkdagen), dan past de vergoeding zich niet vanzelf aan; de
  werkbanktaak wijst daarop.

## Bureaumail bij een "al bekend"-melding (gebouwd 13 oktober)

Vraag van Erwin: een melding van de partner leverde alleen een werkbanktaak
op; geen mail, niets in het berichtencentrum en niets in de Communicatie-tab
van het project. Nu stuurt `wedding-referral-claim` na de taak ook een mail
aan het bureau (`hallo@`), naar het voorbeeld van de logies-alert
(`_shared/lodging-bureau-alert.ts`):

- Onderwerp "Al bekend gemeld — {partner} over {bruidspaar} ({projectnummer})",
  met partner, bruidspaar, klant, datum doorverwijzing, datum eerste contact
  volgens de partner, datum melding en de opmerking; knoppen naar
  Bruiloften en naar het project. In testmodus (de pagina draait niet op
  bureauvlieland.nl) gaat hij naar het testadres met [TEST].
- Gelogd in `email_log` als `wedding_referral_claim_bureau` op het project
  en de partner: daarmee staat hij in het berichtencentrum en in de
  Communicatie-tab van het dossier. Bij een project komt hij ook in
  `project_communications`, zodat de Communicatie-tab in de Werkbank (die
  alleen het dossier leest) hem ook toont. Eén mail per doorverwijzing
  (idempotentiesleutel op de doorverwijzing).
- Mislukt de mail, dan blijven de melding en de taak staan en staat de mail
  als "failed" in het e-maillog; de partner merkt er niets van.
- De werkbanktaak blijft leidend; de mail is een extra signaal.

## Werkbank: een doorverwezen dossier is stil (gebouwd 26 oktober)

Melding van Erwin: een doorverwezen bruiloft (Karlijn Smit, BV-2606-0029)
stond nog steeds in de Werkbank-inbox als "Aan zet — Werk concept uit / stel
offerte op voor klant", met de taak "Aanvraag … is inactief". De
doorverwijzing was voor de Werkbank onzichtbaar: die keek alleen naar
offertestatus, onderdelen en mails, en het projectdossier bleef gewoon een
concept zonder onderdelen. Het projectenoverzicht liet doorverwezen
projecten al wel weg (`splitReferred`).

- **Communicatiestatus "Doorverwezen"** (`resolveProjectCommunicationState`
  in `projectCommunication.ts`): heeft een project een rij in
  `wedding_referrals`, dan is de status `doorverwezen`, wat de sporen ook
  zeggen. Zo'n dossier komt niet meer als "Aan zet" of "Stilte" in de inbox
  en krijgt geen actie-hints. In de lijst Projecten van de Werkbank blijft
  het staan, met de badge "Doorverwezen"; het detailpaneel toont partner,
  datum en een link naar Bruiloften. De status van de doorverwijzing
  (geboekt, niet doorgegaan, vervallen) maakt niet uit: het bureau voert
  de bruiloft in geen van die gevallen uit.
- **Automatische taken vervallen** voor de taken die het bureau aan het
  project laten werken (de clusters "Aan zet", "Wacht op partner", "Wacht
  op klant" en "Na uitvoering" uit `projectActivity.ts`):
  `isTodoPausedByReferral` in de frontend, de gespiegelde lijst
  `REFERRAL_PAUSED_AUTO_TYPES` in `_shared/project-activity.ts`;
  `referralPause.test.ts` houdt beide gelijk. Wat blijft: handmatige taken,
  inbound (het bruidspaar kan op de doorverwijsmail antwoorden; reply-to
  staat op het project), de taken van de doorverwijzing zelf
  (`wedding_referral_claim`) en systeemtaken.
- **`check-pending-items`** slaat doorverwezen projecten over, precies zoals
  gesnoozede projecten (`isPaused`): geen nieuwe taken en geen
  herinneringsmails aan het bruidspaar namens het bureau.
- **`reconcile-admin-todos`** sluit de openstaande projecttaken van
  doorverwezen projecten met reden `referred`, naast de snooze-sweep. De
  Werkbank roept reconcile bij het openen aan, dus bestaande taken
  verdwijnen bij het eerste bezoek na de deploy; tot die tijd verbergt de
  inbox ze al (`assembleInbox`).
- Niet veranderd: de melding na het doorverwijzen ("Gaat de aanvraag niet
  verder als project? Annuleer hem dan via het menu.") blijft; annuleren
  kan, maar hoeft niet meer om de Werkbank rustig te houden.

## Evenementen doorverwijzen (gebouwd 3 november)

Aanvulling 18 december 2026: de doorverwijsregeling is bijlage C bij de
partnerregeling geworden en dekt nu ook evenementen; de evenementenstaffel
(gelijk aan de bruiloftsstaffel) komt met dezelfde migratie. Zie
`docs/plan-partnerregeling.md`.

Vraag van Erwin: een algemene aanvraag voor een evenement die via
bureauvlieland.nl binnenkomt en geen bruiloft is, ook kunnen doorzetten naar
een collega-partner (Paal 50), met een andere tekst in de mails. Gekozen:
geen tweede tabel of scherm, maar een **soort** op de bestaande
doorverwijzing. Alles wat voor bruiloften is gebouwd (partner in cc, eigen
partnermail met de "al bekend"-link, vijf werkdagen, status, staffel bij een
boeking, controlelijst, anonimiseren, Werkbank-status "Doorverwezen") geldt
ongewijzigd voor evenementen.

- **Datamodel** (migratie `20261103100000_doorverwijzing-evenementen.sql`):
  `wedding_referrals.referral_kind` met `wedding` (standaard, alle bestaande
  rijen) of `event`. De tabel- en functienamen blijven `wedding_*`; hernoemen
  zou alle code en migraties raken zonder dat een gebruiker er iets van ziet.
- **Sjablonen** `event_referral_customer` ("Uw evenement op Vlieland",
  placeholders `voornaam`, `datum`, `partner_naam`, `aantal_gasten`,
  `partner_email`) en `event_referral_partner` ("Nieuwe aanvraag evenement:
  {{naam_klant}}, {{datum}}", dezelfde gegevensregels als de bruiloftsvariant,
  knop "Deze klant was al bij ons bekend"). Beide bij Email Templates te
  bewerken; de migratie overschrijft een aangepaste tekst niet. Het
  evenementsjabloon gebruikt `datum` in plaats van `trouwdatum`; de edge
  function levert beide aan.
- **Doorverwijsknop**: het dialoog "Doorverwijzen naar…" (sales-inbox en
  projectmenu) begint met de keuze **Soort aanvraag**: Bruiloft of Evenement.
  Wisselen laadt de voorzet van het bijpassende sjabloon opnieuw; de labels
  volgen de soort ("Bruidspaar"/"Naam klant", "Verwachte trouwdatum"/
  "Gewenste datum", "Mail aan het bruidspaar"/"Mail aan de klant"). De edge
  function `send-wedding-referral` krijgt `kind` mee, kiest daarmee de
  sjablonen, logt onder `event_referral_*` en schrijft `referral_kind`; de
  notitie op een sales-inboxmail zegt "(evenement)".
- **Meldpagina en bureaumail** (`wedding-referral-claim`): de pagina achter de
  link spreekt bij een evenement van "deze klant" in plaats van "dit
  bruidspaar"; de bureaumail en de werkbanktaak zeggen "aanvrager".
- **Admin**: het menu heet nu "Doorverwijzingen" (route `/admin/bruiloften`
  blijft, zodat links in verzonden mails en taken blijven werken). In de
  lijst een filter op soort en een badge "Evenement"; de controlelijst-CSV
  heeft de kolom "Soort". In het formulier is de soort te kiezen en volgen
  de labels. Partnerpagina: de schakelaar heet "Ontvangt doorverwijzingen"
  (kolom `receives_wedding_referrals` ongewijzigd) en geldt voor beide
  soorten; Paal 50 en Seeduyn staan allebei aan, de admin kiest in het
  dialoog wie de aanvraag krijgt.
- **Vergoeding**: een geboekt evenement volgt dezelfde staffel als een
  bruiloft (gasten, meerdaags). Is voor evenementen een ander tarief
  afgesproken, dan is dat bij "geboekt" te overschrijven met een opmerking,
  of later als aparte staffel per soort te bouwen. De doorverwijsregeling
  in het portaal spreekt alleen over bruiloften; de waarschuwing in het
  dialoog blijft ook bij een evenement staan. **Te doen door Erwin:** de
  afspraak met Paal 50 over evenementen vastleggen (tarief en de vijf
  werkdagen), eventueel als nieuwe versie van de regeling.
- Tests: Deno-tests voor beide edge functions (soort standaard bruiloft,
  evenement gebruikt de evenementsjablonen en legt de soort vast, de
  meldpagina en bureaumail noemen de aanvrager; de sjabloonteksten worden uit
  de migratie gelezen), vitest voor `referralKindOf` en de CSV-kolom.

## Partnerafspraken met akkoord in het portaal (gebouwd 29 september)

Vraag van Erwin: kunnen we de afspraken met partners in het portaal
vastleggen, zodat ze er echt akkoord mee gaan? Ja. Een klik-akkoord met
tijdstip, ingelogde gebruiker, versie en een kopie van de tekst is een
geldige elektronische akkoordverklaring. Wat er is gebouwd:

- **Tabellen** `partner_agreements` (afspraak per sleutel en versie, met
  markdown-tekst, ingangsdatum, voor wie hij geldt, en status concept /
  gepubliceerd / ingetrokken) en `partner_agreement_acceptances` (het
  akkoord: partner, gebruiker, tijdstip, versie, kopie van de tekst). Een
  trigger vult de kopie, weigert een akkoord van een meekijkende admin en
  maakt na het akkoord een werkbanktaak voor het bureau.
- **Admin**: Systeem → Partnerafspraken. Concept schrijven met voorbeeld,
  publiceren (daarna niet meer wijzigen, wel een nieuwe versie),
  intrekken. Per gepubliceerde afspraak wie akkoord is, wie een eerdere
  versie accepteerde en wie nog open staat. Op de partnerpagina een kaart
  "Afspraken". Het doorverwijsdialoog waarschuwt als de partner de
  doorverwijsregeling nog niet heeft geaccepteerd (geen blokkade).
- **Partnerportaal**: Account → Afspraken, met de tekst, een leesvinkje en
  de knop Akkoord. Op de werkbank een melding zolang er iets open staat.
  Niet blokkerend.
- **Eerste afspraak** als concept: "Doorverwijsregeling bruiloften",
  versie 1, ingang 1 oktober 2026, voor partners die doorverwijzingen
  ontvangen. Erwin leest hem na (met name artikel 6 over annulering) en
  publiceert.
- Niet gebouwd: een bevestigingsmail aan de partner en een herinnering na
  twee weken. Het akkoord is voor de partner zichtbaar in het portaal en
  voor het bureau als werkbanktaak; de admin ziet hoeveel dagen een
  afspraak open staat.

## Facturatie: wat kan

Automatisch factureren blijft buiten scope, maar de bestaande
commissiefacturen sluiten er redelijk op aan. Voorstel voor een latere
fase 3, zodat de factuurstatus niet handmatig hoeft:

- `commission_invoice_lines` krijgt een nullable `wedding_referral_id`;
  `item_type = 'wedding_referral'`.
- Knop "Factuur maken" op een doorverwijzing met factuurstatus "te
  factureren": maakt een `commission_invoices`-concept voor de partner met
  één regel (basis = vergoeding, 100%, omschrijving "Doorverwijsvergoeding
  bruiloft <namen> – <trouwdatum>"), hergebruikt `renderInvoicePdf` en
  `send-commission-invoice-to-partner`. Bij versturen: factuurstatus
  "gefactureerd" met nummer en datum; de bestaande knop "Betaald" op de
  commissiefactuur zet de doorverwijzing op "betaald".
- Aanpassingen die daarvoor nodig zijn: de PDF-regel "bedrag × pct" wordt
  voor dit type een vast bedrag, de mailtekst zegt "doorverwijsvergoeding"
  in plaats van "commissie", en meerdere doorverwijzingen van één partner
  kunnen op één factuur (na het seizoen, aansluitend op de controlelijst).

Zonder fase 3 vul je factuurnummer, -datum en status met de hand in; dat
is wat fase 1 levert.

## Besluiten (28 september 2026)

1. Staffelkeuze op **datum doorverwezen**.
2. Menu-plek: "Operationeel" → "Bruiloften".
3. Anonimiseren: handmatig per doorverwijzing, met een melding op de pagina
   zodra een doorverwijzing 2 jaar afgerond is.
4. Export van de controlelijst als CSV.
5. "Island Events" is de partner WestCord Strandhotel Seeduyn; de migratie
   zet de schakelaar aan voor `paal-50` en `strandhotel-seeduyn`.

## Wat er in fase 1 is gebouwd

- Migratie `20260928120000_bruiloftsdoorverwijzingen.sql`: partnerkolommen,
  staffeltabel met de eerste staffel, doorverwijzingentabel, dagelijkse
  cron `wedding-referrals-expire-daily` (03:15 UTC) en de functie
  `expire_wedding_referrals()`.
- Logica en tests: `src/lib/weddingReferralFee.ts` en
  `src/lib/weddingReferrals.ts` met `src/lib/__tests__/*.test.ts`.
- Pagina `/admin/bruiloften` (`AdminWeddingReferrals.tsx`) met het
  formulier `WeddingReferralSheet.tsx` en de staffelkaart
  `WeddingReferralFeeSchedulesCard.tsx`; gegevens via
  `src/hooks/useWeddingReferrals.ts`.
- Partnerdetail: blok "Ontvangt bruiloftsdoorverwijzingen" met het aparte
  e-mailadres.
