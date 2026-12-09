# Plan: de website en de aanvraag voor 2027

Status: voorstel, 9 december 2026, op basis van de koerswijziging van Erwin
van dezelfde dag. Niets is gebouwd. Uitvoeren per fase, elk in een eigen
pull request met preview, pas na akkoord op dit plan en antwoord op de
punten onder "Besluiten gevraagd". Het geparkeerde plan voor grote groepen
(`docs/plan-grote-groepen.md`, 22 september) is erbij gepakt; wat daarvan
nog past staat hieronder overgenomen, wat niet meer past staat benoemd.

Schrijfregels voor alle teksten in dit plan en in de uitvoering: u-vorm,
geen gedachtestreepjes, gewone interpunctie. Island Events, WestCord en
Paal 50 worden op de publieke site niet genoemd. Geen vergelijkende claims.
Geen tarieven of fees op de publieke site die er niet al staan.

## De koers (december 2026)

- Doelgroep op de site: groepen van 20 tot 150 personen. Groepen onder de
  20 worden niet geweigerd, maar de site noemt geen voorwaarden of tarieven
  voor hen.
- Grote groepen (50 of meer, met overnachting) doet Bureau Vlieland zelf.
  Aanvragen onder de 50 of zonder overnachting gaan via de bestaande
  doorverwijsfunctie (soort Evenement) naar een partner. De partner wordt
  op de site niet genoemd; de commissieafspraak is nog niet rond.
- Catering: Bureau Vlieland verzorgt catering voor grote groepen op locatie:
  de Bolder, Brouwerij Fortuna en eventueel buiten. Privéchefs op locatie,
  haute cuisine in de accommodatie en BBQ op locatie worden niet meer
  aangeboden. Geen chefs bij naam; "via vaste eilandpartners".
  Lunchpakketten blijven als dienst, zonder partnernaam of menu.
- Activiteiten: het aanbod volgt de bouwstenenconfiguratie in de admin
  (gepubliceerde bouwstenen). De site noemt geen activiteiten als eigen
  aanbod die niet als gepubliceerde bouwsteen bestaan. Het plan legt dus
  geen vaste lijst vast; het zorgt dat vaste teksten geen aanbod meer
  noemen dat buiten die configuratie valt.
- Bruiloften blijven op de site staan als dienst. Intern gaat elke
  bruiloftsaanvraag via de bestaande bruiloftsdoorverwijzing naar de
  partner; Bureau Vlieland voert zelf niets uit. De site belooft alleen
  "wij regelen het met onze partners op het eiland".
- Kern van de positionering: onafhankelijk van hotels, één aanspreekpunt,
  één factuur, referenties Kreeft, Lexence en Stedelijk Gymnasium Haarlem.

## Wat er nu is

### De publieke site (inventaris 9 december)

- 52 publieke routes: homepage, 12 doelgroeppagina's en 2
  activiteitenpagina's op het landingssjabloon (`src/content/landings/`),
  catalogus en detailpagina's uit de database (`/bouwstenen`,
  `/activiteit/:slug`), voorbeeldprogramma's uit de database
  (`program_templates`, publiceren in admin), referenties uit de
  referentiemachine, catering met eigen aanvraagformulier, logies, agenda,
  werkwijze, voor wie, samenwerken, over ons, partners, contact, FAQ,
  voorwaarden.
- Groepsgrootte staat in zeven varianten in de teksten: "van 8 tot 150"
  (hero, werkwijze), "van 10 tot 150" (voor wie, samenwerken), "van 20 tot
  200" (eilandfeiten op elke landingspagina, bedrijfsuitje, zakelijk
  evenement, logies), "vanaf 20" (FAQ, catering), "meer dan 400
  deelnemers" (FAQ), "vanaf circa 10" (`llms.txt`), en per
  voorbeeldprogramma een eigen doelgroepregel (8 tot 24, 10 tot 30, 15 tot
  80, vanaf 30).
- Catering: homepage-sectie "High-end koken op locatie. Op Vlieland
  uniek." met Robert Buurma en Roland Bakker bij naam; cateringpagina met
  vier formats (lunch, borrel, BBQ op locatie, high-end diner), de
  chefs-sectie, de galerij "Uit onze keuken", de locatiegalerij (Brouwerij
  Fortuna, De Lange Paal, De Bolder) en het aanvraagformulier
  `/catering-aanvragen` met dezelfde vier formats plus "iets anders"; BBQ
  komt daarnaast voor op acht landingspagina's, de activiteitenpagina, het
  vinkje "Eten en drinken" van het aanvraagformulier en de meta-teksten.
- Activiteiten: de catalogus, de detailpagina's en de homepage-sectie
  "Honderden mogelijkheden" lezen uit de database, maar de homepage heeft
  een vaste terugvallijst (met blokarten en surfles), de activiteitenpagina
  `/activiteiten-vlieland` een vaste linklijst (wadexcursie, blokarten,
  BBQ), de landingspagina's 143 vaste vermeldingen van activiteiten
  (wadexcursie, blokarten, powerkiten, paardrijden, zeilen), `/wadlopen-
  vlieland` is een eigen landingspagina, en `src/content/activityContent.ts`
  heeft vaste teksten per bouwsteen (ook wadloopexcursie en blokarten).
- Bruiloften: `/trouwen-op-vlieland` stuurt door naar vlieland.nl (in
  `App.tsx` en `public/_redirects`); "Bruiloft" staat als soort in het
  aanvraagformulier; `llms.txt` zegt "Bruiloften verwijzen wij door naar
  eilandpartners"; de jubileumpagina noemt huwelijksjubilea.
- Doelgroeppagina's: zeven zakelijk (bedrijfsuitje, personeelsuitje,
  meerdaags, teamuitje, heisessie, zakelijk evenement, incentive, ideeën)
  en vier privé (groepsreis, groepsweekend, familieweekend, jubileum).
  Vier mikken op kleine teams (teamuitje, ideeën "voor teams tot 12",
  heisessie voor MT's, incentive).
- Navigatie: "Wat we organiseren" (activiteiten, direct boeken,
  overnachten, catering, evenementen, zelf samenstellen), "Inspiratie",
  "Voor wie" (zakelijk en privé), "Over ons"; knop "Start uw aanvraag".
  Voettekst in dezelfde indeling, met "Snel aanvragen", "Programma
  samenstellen" en "Catering aanvragen" als populaire links.

### Het aanvraagformulier (`/programma-op-maat`)

- Eén formulier (plan klantreis, fase 2): soort uitje, vier vinkjes
  (activiteiten, eten en drinken, overnachting, boot en fietsen), aantal
  personen (standaard 20, 1 tot 500), datums of "ik weet de datum nog
  niet" met periode, contact, wensen. Geen budgetvraag; het woord staat
  alleen in de placeholder van "Uw wensen".
- Overnachting is een vinkje tussen de andere, geen vraag vooraan. Het
  wordt alleen in de geschiedenis vastgelegd (`wants_accommodation` in
  `append_customer_program_history`), niet als kolom.
- De aanvraag wordt een rij in `program_requests` met `origin`
  `maatwerk_zakelijk` of `maatwerk_prive`, de edge function
  `send-program-request` stuurt de bureaumail (`program_request_bureau`) en
  de bevestiging aan de klant (`program_request_customer`), en de
  Werkbank maakt de taak "nieuwe aanvraag" aan. Niets in de keten kijkt
  naar het aantal personen of de overnachting.
- Dezelfde edge function bedient ook de programma-bouwer
  (`/programma-samenstellen`) en "snel aanvragen" (`/snel-aanvragen`), met
  bouwstenen in de aanvraag.

### Doorverwijzingen in de admin

- Gebouwd (`docs/plan-bruiloftsdoorverwijzingen.md`): de pagina
  Operationeel → Doorverwijzingen (`/admin/bruiloften`), de knop
  "Doorverwijzen naar…" in de sales-inbox en in het projectmenu, soort
  Bruiloft of Evenement met eigen mailsjablonen
  (`wedding_referral_*`, `event_referral_*`), de partner in cc plus een
  eigen partnermail met de "al bekend"-link, status, vervallen na 18
  maanden, controlelijst met CSV, anonimiseren, Werkbank-status
  "Doorverwezen" en de partnerafspraak met akkoord in het portaal.
- Vergoeding: één staffel (`wedding_referral_fee_schedules`: t/m 50
  gasten € 350, t/m 100 € 550, daarboven € 750, meerdaagse toeslag) zonder
  soort; een geboekt evenement volgt de bruiloftsstaffel en is alleen met
  een opmerking te overschrijven.
- Facturatie: factuurnummer, datum en status met de hand invullen. "Factuur
  maken" vanuit een doorverwijzing (fase 3) is plan, niet gebouwd.
- De doorverwijzing is handwerk per aanvraag: de admin moet zelf zien dat
  een aanvraag niet bij ons past en het dialoog openen.

### Organisatiefee

- De fee-engine (`src/lib/feeEngine.ts`) rekent met staffels per
  groepsgrootte uit de actieve prijsstructuur (Instellingen →
  Organisatiefee per groepsgrootte: 1 tot 10, 11 tot 25, 26 tot 50, 51 tot
  100, 101 tot 150, 151 en meer), bevroren per project in `fee_snapshot`.
- Per project is de fee alleen uit te zetten (`excluded_fees`), niet aan
  te passen naar een ander bedrag of een andere trede.

## Beoordeling van het geparkeerde plan

Wat uit `docs/plan-grote-groepen.md` wordt overgenomen:

1. De groepsgrootte en de overnachting als eerste vragen van de aanvraag,
   en overnachting als vaste vraag in plaats van een vinkje.
2. De kernzin over onafhankelijkheid in de hero, zonder vergelijkende
   claim: wij kiezen de plek die bij uw groep past.
3. Eén set eilandfeiten op elke landingspagina met de nieuwe
   groepsgrootte.
4. De drie referenties (Kreeft, Lexence, Stedelijk Gymnasium) als bewijs
   op de homepage, de werkwijze en de doelgroeppagina's, via de bestaande
   referentiemachine.
5. De navigatie in drie groepen en de telefoon als tweede knop in plaats
   van primaire actie.
6. De meting per groepsgrootte in admin (bestaat al sinds 22 september).
7. Eén tekstronde over superlatieven en vage cijfers ("Honderden
   mogelijkheden", "High-end koken op locatie, op Vlieland uniek").

Wat niet wordt overgenomen, en waarom:

1. De harde ondergrens van 50 in het formulier (geen verzendknop eronder).
   De nieuwe koers wil geen afwijzing en geen foutmelding; de aanvraag
   wordt opgenomen en bij een partner uitgezet.
2. Een nieuw formulier op `/aanvraag-grote-groep`. Het bestaande formulier
   op `/programma-op-maat` blijft de ene voordeur en krijgt de nieuwe
   vragen vooraan.
3. De route "zelf regelen bij de eilandpartners" voor kleine groepen.
   Erwin stelde op 22 september al vast dat dat niet zonder zijn ogen kan;
   de nieuwe route is de doorverwijzing naar een partner.
4. De grote doorsturing (301) van zeven doelgroeppagina's. De pagina's
   blijven en worden herschreven; doorsturen is een aparte keuze (vraag 9).
5. Capaciteitsvelden per logiespartner en de rekenvoorbeelden op de
   logiespagina. Nuttig, maar geen voorwaarde voor deze koers; later.

## Principes

1. Eén voordeur, één regel. Elke aanvraag komt via `/programma-op-maat`
   binnen (de programma-bouwer en snel aanvragen leveren aan dezelfde
   keten). De regel "50 of meer én overnachting" wordt op één plek
   bepaald, aan de serverkant, en geldt voor alle ingangen.
2. Niemand wordt afgewezen. Een aanvraag die niet bij ons past wordt
   gewoon opgeslagen, de klant krijgt een bevestiging dat wij de aanvraag
   bij een partner op het eiland uitzetten, en de admin ziet een
   doorverwijskandidaat met één knop.
3. De site vertelt wat de kern is: grote meerdaagse programma's. Kleinere
   groepen lezen dat wij hen via partners helpen, zonder voorwaarden of
   tarieven.
4. Teksten noemen geen aanbod dat niet in de admin staat. Activiteiten
   komen uit de gepubliceerde bouwstenen; vaste teksten blijven algemeen
   ("activiteiten via onze eilandpartners") of lezen uit de database.
5. Geen namen van partners of chefs in de publieke teksten, behalve de
   twee cateringlocaties (de Bolder, Brouwerij Fortuna), die als locatie
   worden genoemd.
6. Intern blijft alles instelbaar zonder dat het op de site staat:
   organisatiefee per groepsgrootte en per project, de vergoeding per soort
   doorverwijzing, de standaardpartner voor evenementen.

## Fasen

Elke fase een eigen pull request met preview. Fase 1 en 3 raken de
database (migraties met Nederlandse slug, RLS, `types.ts`, tests).

### Fase 0: besluiten en feiten (Erwin, geen bouwwerk)

De antwoorden onder "Besluiten gevraagd", en de feiten die alleen Erwin
heeft (zie "Teksten: wat ik zelf kan en waar ik input nodig heb").

### Fase 1: het aanvraagformulier en de intake (2 tot 3 dagen)

**Het formulier (`/programma-op-maat`).** De volgorde wordt: eerst de
groep, dan de rest.

1. Aantal personen (verplicht, zoals nu).
2. Overnachting: "Ja, met overnachting" of "Nee, een dagprogramma"
   (verplicht, radioknop). Bij ja: aantal nachten (1, 2, 3 of meer;
   optioneel) en de bestaande hint "hotel, groepsaccommodatie of camping".
   Het vinkje "Overnachting" in de behoeftenlijst verdwijnt; de andere
   drie vinkjes blijven.
3. Budgetindicatie (verplicht): een keuzelijst met bandbreedtes per
   persoon, plus "weet ik nog niet, graag advies". De bandbreedtes
   komen van Erwin (vraag 3); ze zijn de vraag aan de klant, geen tarief
   van ons, en passen bij wat de FAQ al noemt (vanaf circa € 95 per
   persoon voor een dag, € 275 tot € 450 per persoon per etmaal met
   overnachting).
4. Daarna zoals nu: soort, wat heeft u nodig, datums of periode, contact,
   wensen.

Het formulier toont geen melding over de grens van 50 en niets over
groepen onder de 20; de grens van 20 bestaat alleen in de teksten, niet in
de code (besluit Erwin, 9 december). De verzendknop en de belofte ("vrijblijvend, binnen 5
werkdagen een voorstel") blijven voor iedereen gelijk; de bedankpagina en
de bevestigingsmail verschillen wel (hieronder).

**Datamodel** (één migratie, `20261215..._intake-route.sql`):

| Tabel | Kolom | Betekenis |
|---|---|---|
| `program_requests` | `wants_accommodation boolean` | De vraag vooraan; null voor oude rijen |
| `program_requests` | `nights integer` | Aantal nachten, optioneel |
| `program_requests` | `budget_band text` | De gekozen bandbreedte (sleutel), of `onbekend` |
| `program_requests` | `intake_route text` | `bureau` (wij doen het zelf) of `partner` (doorverwijskandidaat); check-constraint |
| `program_requests` | `intake_route_reason text` | Leesbare reden: "32 personen, zonder overnachting" |
| `program_requests` | `coordination_fee_override numeric`, `coordination_fee_override_note text` | Afwijking van de organisatiefee per project (zie hieronder) |
| `app_settings` | `intake_rule` | `{ "min_people": 50, "requires_accommodation": true }`, instelbaar in Instellingen zonder nieuwe release |
| `app_settings` | `event_referral_default_partner` | Standaardpartner voor doorverwezen evenementen (partner-id), leeg tot de afspraak rond is |

**De regel.** Eén pure functie `src/lib/intakeRoute.ts` (getest):
`bureau` als aantal personen ≥ `min_people` en overnachting gewenst
(of `requires_accommodation` uit staat), anders `partner`. Soort
"Bruiloft" is altijd `partner`, met soort doorverwijzing `wedding`. De
edge function `send-program-request` past de regel toe met de instelling
uit `app_settings`, schrijft `intake_route` en de reden, en kiest op basis
daarvan de mails. Het formulier rekent dezelfde functie vooraf uit voor
de bedankpagina, maar de server is de bron. De programma-bouwer en snel
aanvragen gaan door dezelfde function en volgen dus dezelfde regel; hun
bedankteksten krijgen dezelfde twee varianten.

**Mails.** Nieuw sjabloon `program_request_customer_partner`
("Uw aanvraag voor Vlieland"), bewerkbaar bij Email Templates: dank, de
samenvatting van de aanvraag, en de zin "Voor een groep van deze omvang
werken wij samen met een vaste partner op het eiland. Wij zetten uw
aanvraag bij hen uit; u hoort binnen 5 werkdagen van ons of van onze
partner." Geen partnernaam. Nieuw sjabloon
`program_request_customer_wedding` met dezelfde opbouw voor bruiloften
("wij regelen het met onze partners op het eiland"). De bureaumail krijgt
bovenaan de route en de reden, het budget en de overnachting. Het
bestaande sjabloon `program_request_customer` blijft voor `bureau`.

**Admin.**

- Werkbank: een aanvraag met `intake_route = partner` komt binnen als
  taak "Doorverwijskandidaat" (nieuw taaktype, in
  `autoTodoCreator` naast "nieuwe aanvraag", die dan niet wordt
  aangemaakt) met de reden en de knop "Doorverwijzen". Die knop opent het
  bestaande dialoog "Doorverwijzen naar…" met alles ingevuld: soort
  (Evenement, of Bruiloft bij soort bruiloft), de standaardpartner uit de
  instelling, naam, e-mail, telefoon, datum of periode, aantal gasten en
  de aanvraag als notitie. Eén controle, één klik "Verstuur". Daarna
  gebeurt wat nu al gebeurt: doorverwijzing aangemaakt, status
  "Doorverwezen", automatische taken gepauzeerd.
- Projectdossier: een badge "Doorverwijskandidaat" met de reden, en de
  knop "Toch zelf doen" die de route op `bureau` zet (met reden in de
  geschiedenis) en de gewone taak "nieuwe aanvraag" aanmaakt. Zo kan Erwin
  een groep van 45 met overnachting toch oppakken.
- Projectenoverzicht: filter en snelle weergave "Doorverwijskandidaten".
- De kaart "Aanvragen per groepsgrootte" bij Projecten krijgt de kolom
  "route" (bureau, partner, doorverwezen).

**Organisatiefee per project.** De staffel per groepsgrootte bestaat al
in Instellingen (ook treden onder de 20). Wat ontbreekt is de afwijking
per project: in de financiële kaart van het projectdossier (naast het
uitzetten van fees) een veld "Afwijkend bedrag organisatiefee" met
toelichting, dat `feeEngine` en `projectInvoiceSpec` boven de staffel
laten gaan en dat in het fee-overzicht als regel "handmatig: <reden>"
verschijnt. Daarmee kan Erwin voor een groep onder de 20 (of elke andere
uitzondering) intern afwijken zonder dat er iets op de site staat.

Tests: vitest voor `intakeRoute` en de fee-afwijking; Deno-tests voor de
edge function (route bureau, route partner, bruiloft, instelling uit
`app_settings`, de sjabloonkeuze); de bestaande formuliertests
(`requestForm.test.ts`) uitgebreid met de nieuwe velden.

### Fase 2: content (3 tot 4 dagen)

**Per publieke pagina.** "Weg" is tekst of een sectie die verdwijnt,
"aangepast" is herschreven, "blijft" staat er al goed.

| Pagina | Weg | Aangepast | Blijft |
|---|---|---|---|
| `/` homepage | Sectie "High-end koken op locatie" met de chefs bij naam en BBQ; "Honderden mogelijkheden" als kop; de vaste terugvallijst met blokarten en surfles | Hero: "Van 20 tot 150 personen, van boot tot borrel" en de kernzin over onafhankelijkheid ("Wij zijn onafhankelijk van hotels en accommodaties en kiezen de plek die bij uw groep past"); "Drie stappen" met overnachting en groepsgrootte als eerste vraag en de zin dat wij kleinere groepen bij onze eilandpartners onderbrengen; activiteitensectie heet "Activiteiten van onze eilandpartners" en leest alleen uit de database; cateringsectie wordt "Samen eten met de hele groep" (groepsdiner op locatie: de Bolder, Brouwerij Fortuna of buiten, via vaste eilandpartners; lunchpakketten voor onderweg); voorbeeldprogramma's alleen de gepubliceerde; slotblok met de telefoon als tweede knop | Testimonials, manifest van Erwin, "200+ groepen sinds 2017", de feitenband |
| `/onze-werkwijze` | "van 8 tot 150 personen" | "Voor groepen van 20 tot 150 personen"; de stappen beschrijven een meerdaags programma voor een grote groep (aanvraag, voorstel binnen 5 werkdagen, keuze van het verblijf, akkoord, één factuur, wij zijn er tijdens het verblijf); één alinea "Bent u met een kleinere groep of komt u voor een dag? Dan brengen wij uw aanvraag onder bij een van onze vaste eilandpartners" | Routekaarten (formulier voorop), referenties |
| `/voor-wie` | "Van 10 tot 150 personen"; scholen en privéjubilea als voorbeeld waar dat niet past | Vier doelgroepen met de groepsgrootte in de eerste zin: bedrijven en organisaties met de hele club mee, verenigingen en clubs, families en reünies, meerdaagse bijeenkomsten (nascholing, congres, bestuursweekend); de regel over kleinere groepen | Opbouw en kaarten |
| `/samenwerken` | "van 10 tot 150 personen"; "Onze cateringpartners leveren topkwaliteit" (naar "catering via vaste eilandpartners") | Intro op grote groepen | Rest (vraag 8) |
| `/bouwstenen`, `/activiteit/:slug` | Vaste teksten in `activityContent.ts` voor bouwstenen die niet meer gepubliceerd zijn (worden nooit getoond, maar vervuilen) | Kopregel: "Dit zijn de activiteiten die wij via onze eilandpartners in uw programma opnemen" | Lezen uit de database; prijzen zoals ze er staan |
| `/activiteiten-vlieland` | De vaste linklijst met wadexcursie, blokarten en BBQ; de seizoensalinea met blokarten en BBQ's | De linklijst leest uit de gepubliceerde bouwstenen (zelfde query als de catalogus), met vaste links alleen naar pagina's die blijven; FAQ-antwoorden zonder genoemde activiteiten | Opbouw, eilandinfo |
| `/wadlopen-vlieland`, `/zeehondentochten-vlieland` | Vraag 6: de wadlooppagina blijft alleen als er een gepubliceerde wadexcursie-bouwsteen is; anders 301 naar `/activiteiten-vlieland` | Groepsregel ("voor groepen van 20 tot 150") | Zeehondentochten |
| `/voorbeeldprogrammas` en detail | Programma's voor 8 tot 30 personen depubliceren (in admin, geen code); de doelgroepregels met kleine aantallen in `programTemplateCopy.ts` | Intro: "Meerdaagse programma's voor grote groepen, zoals wij ze eerder maakten"; de doelgroepregels op 20 tot 150 en zonder BBQ; de filter standaard op meerdaags | De machine, "Dit programma aanvragen" |
| `/referenties` | | Intro: de drie referenties voorop (vraag 5) | Referentiemachine |
| `/veelgestelde-vragen` | "meer dan 400 deelnemers"; de link naar de programma-bouwer als "direct prijzen zien" | Groepsgrootte: "Wij organiseren programma's voor groepen van 20 tot 150 personen. Kleinere groepen en dagbezoek brengen wij onder bij een van onze vaste eilandpartners." Nieuwe vraag over bruiloften (partners regelen het, wij brengen u in contact). Nieuwe vraag over catering (groepsdiners op locatie). Prijsantwoord blijft zoals het is (geen nieuwe bedragen) | Overige vragen |
| `/partners` | | Intro: "Wij zijn onafhankelijk van hotels en accommodaties: uit deze eilandpartners kiezen wij per groep" | Lijst uit de database |
| `/catering` | Formats BBQ op locatie en high-end diner door eigen chefs; de chefs-sectie met namen; de galerij "Uit onze keuken" (foto's van het plateren; vraag 7); de locatie De Lange Paal (vraag 7); de knoppen naar `?type=bbq` en `?type=maatwerk`; meta-teksten met "high-end", "koken op locatie", "BBQ" | Titel "Groepsdiners op locatie voor grote groepen"; één sectie per locatie (de Bolder, Brouwerij Fortuna, buiten in overleg); "via vaste eilandpartners"; "Lunchpakketten voor onderweg" als korte sectie zonder menu of partnernaam; feiten: "vanaf 20 personen" blijft; FAQ zonder strand-BBQ en zonder Café Boven; aanvraagknop naar `/catering-aanvragen` | De locatiefoto's van de Bolder en Fortuna, "één factuur", "minimaal 7 dagen vooraf" |
| `/catering-aanvragen` | Formats lunch, borrel, BBQ, diner, iets anders | Eén format: groepsdiner op locatie, met de locatiekeuze (de Bolder, Brouwerij Fortuna, buitenlocatie in overleg) als verplicht veld, datum, starttijd, aantal personen (vanaf 20), dieetwensen, contact; `origin` blijft `catering_only`; de mails `catering_request_*` herschreven (geen BBQ, geen chefs) | Formulierlogica, Werkbank |
| `/logies-vlieland` | "20 tot 200 personen" | "Overnachten met een grote groep": hotel, groepsaccommodatie, camping of een combinatie; "wij zijn onafhankelijk van hotels en accommodaties, wij kiezen wat bij uw groep past"; vier stappen aangepast op kiezen in plaats van vergelijken | `/logies-aanvragen` als vervolgstap |
| `/evenementen` | | Slotblok: deelnemen met een grote groep, aanvraag | Agenda |
| `/over-ons`, `/contact`, `/links`, voorwaarden, privacy | | Groepsgrootte waar die staat | Rest |
| `/trouwen-op-vlieland` | De doorsturing naar vlieland.nl (in `App.tsx` en `_redirects`) | Nieuwe korte pagina op het landingssjabloon: trouwen op Vlieland, wij regelen het met onze partners op het eiland, u vertelt ons datum en aantal gasten, wij brengen u in contact; geen styling, materialen of eigen uitvoering; knop naar het formulier met `?soort=bruiloft` | |
| 12 doelgroeppagina's | Eilandfeit "Van 20 tot 200 personen"; "BBQ op locatie" in zes pagina's; genoemde activiteiten die niet uit de bouwstenen komen (paardrijden, zeilen, kookworkshops, strandyoga, blokarten, wadexcursie: 143 vindplaatsen, vraag 6); "voor teams tot 12 personen" (ideeën), "kleine en middelgrote teams" (teamuitje) | Eilandfeit "Van 20 tot 150 personen"; eerste zin per pagina met groepsgrootte en overnachting; teamuitje, ideeën, heisessie en incentive richten zich op de hele organisatie of op meerdaagse bijeenkomsten, met de regel voor kleinere teams; activiteitenblokken lezen uit de bouwstenen (`SeeAlsoActivities`) of noemen "activiteiten via onze eilandpartners"; de catering-tegels op "groepsdiner op locatie" | Sjabloon, foto's, citaten (die zijn echt; een citaat dat een BBQ noemt blijft, want het is van de klant) |
| `llms.txt` | "vanaf circa 10", het aanbod met wadlopen en powerkiten, "Bruiloften verwijzen wij door" | Doelgroep 20 tot 150, kern meerdaagse programma's voor grote groepen, aanbod "activiteiten via eilandpartners (zie /bouwstenen)", catering als groepsdiners op locatie, bruiloften als dienst met partners, de trouwpagina in de lijst | Kerngegevens |

**Menu en voettekst.** Drie groepen in plaats van vier:

- "Programma's": meerdaags bedrijfsuitje, personeelsuitje, zakelijk
  evenement, verenigings- en groepsweekend, familieweekend, jubileum,
  trouwen op Vlieland, voorbeeldprogramma's, referenties.
- "Wat wij regelen": activiteiten (catalogus), overnachten, samen eten
  (catering), boot en fietsen (FAQ-anker), agenda.
- "Over ons": werkwijze, voor wie, over Bureau Vlieland, partners,
  samenwerken, contact, veelgestelde vragen.
- Knop rechtsboven: "Start uw aanvraag" naar het formulier. "Zelf
  samenstellen", "Direct boeken" en "Snel aanvragen" verdwijnen uit het
  menu en de populaire links; de pagina's blijven bestaan (vraag 4).
- Voettekst in dezelfde driedeling; telefoonnummer blijft bij het adres.
- `internalLinks.ts`, `RelatedLinks`, `scripts/generate-sitemap.ts`,
  `public/_redirects` en `src/pages/Sitemap.tsx` volgen.

**Teksten in één keer herschreven.** `src/content/landings/shared.ts`
(eilandfeiten), `HeroEditorial`, `HowItWorks`, `RouteCards`, `ForWho`,
`CateringHighlight` (wordt `GroupDiningHighlight`), `ActivitiesShowcase`
(terugvallijst weg), `Catering.tsx`, `CateringQuickRequest`,
`ActiviteitenVlieland.tsx`, `VeelgesteldeVragen.tsx`, `LogiesVlieland.tsx`,
`Programmas.tsx`, `programTemplateCopy.ts`, de twaalf landingsbestanden,
`requestForm.ts` (hint van "Eten en drinken" zonder BBQ), `llms.txt`,
alle `<title>`, `description` en `og:`-teksten die groepsgrootte, BBQ,
chefs of "high-end" noemen.

**Bewaking.** Een vitest-test in `src/content/landings/__tests__/` die
de landingsteksten, `llms.txt` en de homepage-componenten afzoekt op
verboden woorden (BBQ, barbecue, Buurma, Bakker, haute cuisine, high-end,
privéchef, "8 tot", "10 tot", "tot 200", "400", Island Events, WestCord,
Paal 50, "Paal50") zodat ze niet terugsluipen. Voor de activiteiten: het
script `scripts/check-activity-mentions.ts` (zelfde Supabase-verbinding
als de sitemapgenerator) dat de vaste teksten vergelijkt met de
gepubliceerde bouwstenen en afwijkingen meldt; draait in `prebuild` naast
de sitemap, meldt maar blokkeert niet.

### Fase 3: admin en doorverwijzingen (2 tot 3 dagen)

**Vergoeding per soort doorverwijzing.** Migratie
`20270105..._doorverwijsvergoeding-per-soort.sql`:

| Tabel | Kolom | Betekenis |
|---|---|---|
| `wedding_referral_fee_schedules` | `referral_kind text` | `wedding` (alle bestaande rijen) of `event`; de unieke sleutel wordt (`referral_kind`, `effective_from`) |
| `wedding_referral_fee_schedules` | `fee_mode text` | `tiers` (staffel per aantal gasten, zoals nu) of `percentage` |
| `wedding_referral_fee_schedules` | `percentage numeric` | Bij `percentage`: het percentage van de omzet van de partner |
| `wedding_referrals` | `booked_amount numeric` | Bij "geboekt" en `percentage`: de omzet excl. btw waarover gerekend wordt, ingevuld door de admin op basis van de opgave van de partner |

`pickFeeSchedule` kiest op soort en datum doorverwezen;
`calculateReferralFee` rekent staffel of percentage. In admin twee kaarten
"Staffel bruiloften" en "Vergoeding evenementen" (staffel of percentage,
met ingangsdatum), en in het dialoog "Geboekt" het veld omzet als de
regeling een percentage is. Tot Erwin de evenementenregeling invult, valt
een evenement terug op de bruiloftsstaffel met de waarschuwing die er nu
al staat. De bedragen staan nergens op de site.

**Factuur maken vanuit een doorverwijzing** (fase 3 van het
bruiloftsplan, nu nodig omdat het volume toeneemt):

- `commission_invoice_lines.wedding_referral_id` (nullable) en
  `item_type = 'wedding_referral'`.
- Knop "Factuur maken" op een doorverwijzing met factuurstatus "te
  factureren": een concept-commissiefactuur voor de partner met één regel
  (basis = vergoeding, 100 procent, omschrijving "Doorverwijsvergoeding
  bruiloft <namen>, <datum>" of "Doorverwijsvergoeding evenement <klant>,
  <datum>"), via de bestaande factuurlevenscyclus (`renderInvoicePdf`,
  `send-commission-invoice-to-partner`, Snelstart, betaald).
- Vanuit de controlelijst: "Factureer alle te factureren doorverwijzingen
  van <partner> in <seizoen>" op één factuur, één regel per
  doorverwijzing.
- De PDF-regel toont voor dit type een vast bedrag in plaats van bedrag
  × percentage; de mailtekst zegt "doorverwijsvergoeding" in plaats van
  "commissie".
- Versturen zet de doorverwijzing op "gefactureerd" met nummer en datum;
  "Betaald" op de factuur zet de doorverwijzing op "betaald". De
  handmatige velden blijven als terugval.

**Standaardpartner en één klik.** De instelling
`event_referral_default_partner` (fase 1) krijgt een plek bij Instellingen
→ Doorverwijzingen, met de waarschuwing als die partner de
doorverwijsregeling nog niet heeft geaccepteerd. Het dialoog opent met de
partner voorgekozen; wisselen blijft mogelijk.

**Partnerafspraak.** De regeling "Doorverwijsregeling bruiloften" krijgt
een versie 2 die ook evenementen dekt (tarief of percentage, de vijf
werkdagen, annulering). Tekst: voorzet door mij, inhoud van Erwin, pas
na de afspraak met Paal 50. Blijft open.

**Meten.** Op Attributie een tabblad "Routes": aanvragen per route
(bureau, partner), doorverwijskandidaten die nog niet doorverwezen zijn,
doorverwijzingen per maand per soort en partner, geboekt, vergoeding,
gefactureerd. De hoofd-KPI van het geparkeerde plan blijft: aanvragen van
50 of meer met overnachting per kwartaal, en wat daarvan doorgaat.

### Fase 4: opruimen (halve dag)

Roadmap bijwerken (dit plan, het geparkeerde plan als afgerond of
vervangen, de open regel over bruiloften fase 3 als gebouwd), de oude
cateringcomponenten en foto-imports verwijderen, `activityContent.ts`
opgeschoond, `docs/plan-grote-groepen.md` en
`docs/plan-bruiloftsdoorverwijzingen.md` met een verwijzing naar dit
plan, de concurrentieanalyse van 10 september voorzien van de notitie dat
het zelfbedieningsargument is losgelaten. Een visuele regressie van
homepage, cateringpagina, formulier en trouwpagina via de bestaande
Playwright-configuratie.

Totaal 7 tot 10 bouwdagen. Fase 1 levert het meeste op: daarna komt elke
aanvraag op de goede plek binnen en kost een kleine aanvraag Erwin één
klik.

## Teksten: wat ik zelf kan en waar ik input nodig heb

Zelf te herschrijven, zonder input (feiten staan al op de site of in de
koers):

- Alle groepsgroottes naar "20 tot 150" en de regel over kleinere groepen.
- De kernzin over onafhankelijkheid, de drie stappen, de werkwijze, voor
  wie, logies, partners, FAQ, `llms.txt`, menu en voettekst.
- De cateringpagina en het cateringformulier op basis van de twee
  locaties en "buiten in overleg", en de lunchpakketten als dienst zonder
  menu.
- De twaalf doelgroeppagina's: eerste zinnen, eilandfeiten, catering-
  tegels, activiteitenblokken uit de bouwstenen.
- De trouwpagina (algemeen: wij brengen u in contact met onze partners).
- De drie mailsjablonen (partnerroute, bruiloft, bureaumail) en de
  bedankteksten.
- Meta-teksten en structured data.

Input van Erwin nodig:

1. **Budgetbandbreedtes** voor de verplichte vraag (voorstel: tot € 100,
   € 100 tot € 250, € 250 tot € 450, meer dan € 450 per persoon, en "weet
   ik nog niet"). Ze volgen de FAQ; andere grenzen zijn even goed.
2. **Catering buiten**: welke buitenlocaties en in welk seizoen, of alleen
   "buiten in overleg". En of de foto's van het plateren en de gedekte
   tafel (de Lexence-serie) mogen blijven als sfeerbeeld van een
   groepsdiner, nu de chefs niet meer genoemd worden.
3. **Lunchpakketten**: één zin over wat erin zit is genoeg, of helemaal
   geen inhoud tot de partner bekend is.
4. **De drie referenties**: staan Kreeft, Lexence en het Stedelijk
   Gymnasium met naam, aantal en periode goedgekeurd in de
   referentiemachine, en wat deden wij precies (programma, eten, logies)?
   Zonder akkoord noemt de homepage ze niet.
5. **De tekst voor de bevestiging aan kleine groepen**: mijn voorzet staat
   in fase 1; de toon (hoe warm, hoe kort) is aan Erwin.
6. **De doelgroepregels van de voorbeeldprogramma's** die blijven: welke
   programma's publiceert hij nog, en voor welke groepsgrootte waren ze.
7. **Over ons en het manifest**: of de tekst van Erwin zelf iets zegt over
   de nieuwe koers (één alinea over grote groepen en samen zijn) of
   ongewijzigd blijft.

## Besluiten gevraagd

1. **De regel.** 50 of meer én overnachting als voorwaarde voor "zelf
   doen", instelbaar in admin (`intake_rule`). Akkoord? En telt een groep
   van precies 50 mee (ja in het voorstel)?
2. **Onder de 20.** Besloten (Erwin, 9 december): de grens van 20 is
   alleen een communicatiegrens. Technisch is er geen aparte behandeling:
   een aanvraag onder de 20 wordt gewoon ingediend, valt onder de 50 en
   is dus een doorverwijskandidaat, en Erwin bepaalt zelf met één klik of
   hij doorstuurt of toch zelf doet. De fee-afwijking per project is er
   voor dat laatste geval.
3. **Budget.** Bandbreedtes per persoon (voorstel hierboven) of een
   totaalbudget? En "weet ik nog niet" als toegestane keuze (de vraag
   blijft verplicht, het antwoord mag open zijn)?
4. **Programma-bouwer, direct boeken en snel aanvragen.** Uit het menu en
   de populaire links, pagina's blijven bestaan en volgen dezelfde
   intake-regel. Geen bouwtijd meer. Akkoord? Alternatief: de bouwer
   helemaal dicht (301 naar het formulier).
5. **Referenties op de homepage.** De drie namen met aantallen in de
   hero-omgeving, zodra het akkoord van de klanten er is. Akkoord?
6. **Activiteiten in vaste teksten.** Voorstel: vaste teksten noemen geen
   activiteiten bij naam meer; blokken lezen uit de gepubliceerde
   bouwstenen. De wadlooppagina blijft alleen als er een gepubliceerde
   wadexcursie-bouwsteen is. Akkoord? Dit maakt de site onafhankelijk van
   latere wijzigingen in het aanbod.
7. **Catering: foto's en De Lange Paal.** De Lexence-foto's van het eten
   als sfeerbeeld houden (zonder chefs te noemen) of vervangen door
   locatiefoto's? De Lange Paal uit de locatiegalerij (staat niet in de
   koers)?
8. **Samenwerken (bureaus en trainers).** Blijft de pagina, en komt ze in
   "Over ons"? White-label voor bureaus die grote groepen brengen past bij
   de koers; voor kleine trainingsgroepen niet. Voorstel: blijft, met de
   groepsgrootte in de intro.
9. **Doorsturen van kleine-teampagina's.** Teamuitje, ideeën, heisessie en
   incentive worden herschreven op de hele organisatie en meerdaagse
   bijeenkomsten. Alternatief uit het geparkeerde plan: 301 naar
   bedrijfsuitje, meerdaags en zakelijk evenement. Voorstel: herschrijven,
   na een seizoen Search Console bekijken.
10. **Vergoeding evenementen.** Staffel of percentage, en welke bedragen;
    tot die er zijn valt een evenement terug op de bruiloftsstaffel.
11. **Standaardpartner evenementen.** Paal 50, zodra de afspraak rond is;
    tot dan blijft de keuze in het dialoog handmatig. De afspraak met Paal
    50 over evenementen (tarief, de vijf werkdagen, versie 2 van de
    regeling) blijft open tot de commissieafspraak rond is.
12. **Catering-aanvragen onder de 50.** Het cateringformulier is voor
    groepsdiners op locatie, een eigen dienst. Voorstel: het formulier
    volgt de intake-regel niet (een groepsdiner voor 35 op de Bolder
    blijft een gewone aanvraag) en toont "vanaf 20 personen" zoals nu.
    Alternatief: ook hier de regel.
13. **Hub-pagina.** Een nieuwe pagina `/grote-groepen-vlieland` ("Met 50
    tot 150 personen naar Vlieland": boot, bedden, drie groepen tegelijk,
    de drie referenties, de aanvraag) uit het geparkeerde plan, als
    landingsdoel voor de kern van de koers. Voorstel: ja, in fase 2, half
    tot één dag extra.

## Wat dit plan bewust niet doet

- Geen harde ondergrens, geen afwijzing, geen foutmelding; elke aanvraag
  wordt opgenomen.
- Geen tarieven, fees of vergoedingen op de publieke site die er nu niet
  staan; de FAQ-prijsindicatie blijft zoals ze is.
- Geen partner, hotel of chef bij naam op de publieke site, behalve de twee
  cateringlocaties.
- Geen vaste lijst van activiteiten in code; het aanbod volgt de
  bouwstenen in de admin.
- Geen herbouw van het formulier, de Werkbank, de doorverwijsmodule of de
  commissiefacturen; alleen de regel vooraan, een kolom of twee, een
  sjabloon of drie en de knoppen die handwerk schelen.
- Geen capaciteitsmodel voor logies en geen prijscalculator; het voorstel
  blijft mensenwerk.
- Geen nieuwe huisstijl; alles op het ontwerpsysteem van september.
