# Plan: de website en de aanvraag voor 2027

Status: uitgevoerd. Akkoord van Erwin op 9 december 2026 ("begin met fase
1", daarna "doorgaan"); fase 1 en 2 gebouwd op 9 december, fase 3 en 4 op
10 december (zie de secties "gebouwd" per fase hieronder). Open blijven de
evenementenstaffel (Erwin vult de bedragen in Instellingen), de
commissieafspraak met Paal 50 en, daarna, Paal 50 als standaardpartner en
versie 2 van de partnerafspraak.
Het plan is van 9 december 2026, op basis van de koerswijziging van Erwin
van dezelfde dag. Uitvoeren per fase, elk in een eigen pull request met
preview. Het geparkeerde plan voor grote groepen
(`docs/plan-grote-groepen.md`, 22 september) is erbij gepakt; wat daarvan
nog past staat hieronder overgenomen, wat niet meer past staat benoemd.

Aanvulling van Erwin (9 december, na de eerste versie): technisch niet
veel ingewikkelder maken dan de huidige opzet. Het gaat om de communicatie
richting klanten, verwachtingsmanagement. Aanvragen moeten zoveel mogelijk
gewoon binnenkomen en Erwin bepaalt wat hij ermee doet. Direct online
boeken van activiteiten blijft zeker, zelf fietsen huren ook. Dit plan is
daarop versoberd: geen automatische routering, geen nieuwe taaktypes, geen
nieuwe kolommen voor de intake; wel de vragen vooraan, één eerlijke
bevestigingstekst, en de twee adminwensen die handwerk schelen.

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
   claim. Merkwoord (besluit Erwin, 9 december): **eilandregisseur**.
   Bureau Vlieland is de onafhankelijke eilandregisseur voor groepen:
   bemiddelaar, gastheer, begeleider en regelaar die voor de klant aan het
   werk gaat. Het woord komt terug in de hero, de werkwijze, over ons,
   `llms.txt` en de meta-teksten; "onafhankelijk" staat ervoor, zonder
   vergelijking met wie dan ook.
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

1. De verandering zit in de teksten, niet in de techniek. Het formulier,
   de edge function, de Werkbank en de doorverwijsmodule blijven werken
   zoals nu; er komt geen automatische beslissing over wie een aanvraag
   krijgt.
2. Elke aanvraag komt binnen. De site weigert niets en meldt geen
   grenzen; Erwin bepaalt per aanvraag of hij zelf een voorstel maakt of
   doorverwijst, met de knop die er al is.
3. Verwachtingsmanagement in plaats van routering: de klant leest op de
   site dat grote meerdaagse programma's de kern zijn en dat kleinere
   groepen via vaste eilandpartners worden geholpen, en krijgt in de
   bevestiging dezelfde boodschap: wij laten binnen 5 werkdagen weten hoe
   wij u verder helpen, met een eigen voorstel of via een partner.
4. Teksten noemen geen aanbod dat niet in de admin staat. Activiteiten
   komen uit de gepubliceerde bouwstenen; vaste teksten blijven algemeen
   ("activiteiten via onze eilandpartners") of lezen uit de database.
5. Geen namen van partners of chefs in de publieke teksten, behalve de
   twee cateringlocaties (de Bolder, Brouwerij Fortuna), die als locatie
   worden genoemd.
6. Direct boeken van activiteiten en zelf fietsen huren blijven zichtbaar
   en bereikbaar: dat is het deel van het eiland dat de klant zonder ons
   kan regelen, en het past bij een onafhankelijke bemiddelaar.
7. Intern blijft alles instelbaar zonder dat het op de site staat: de
   organisatiefee per groepsgrootte (bestaat al) en de vergoeding per
   soort doorverwijzing (fase 3).

## Fasen

Elke fase een eigen pull request met preview. Alleen fase 3 raakt de
database (migratie met Nederlandse slug, RLS, `types.ts`, tests).

### Fase 0: besluiten en feiten (Erwin, geen bouwwerk)

De antwoorden onder "Besluiten gevraagd", en de feiten die alleen Erwin
heeft (zie "Teksten: wat ik zelf kan en waar ik input nodig heb").

### Fase 1: het aanvraagformulier en de bevestiging (1 dag)

**Het formulier (`/programma-op-maat`).** Alleen de volgorde en drie
vragen veranderen; opslag en verzending blijven zoals ze zijn.

1. Aantal personen (verplicht, zoals nu, standaard 20).
2. Overnachting: "Ja, met overnachting" of "Nee, een dagprogramma"
   (verplicht). Bij ja het aantal nachten (optioneel) en de bestaande hint
   "hotel, groepsaccommodatie of camping". Het vinkje "Overnachting" in de
   behoeftenlijst vervalt; de andere drie vinkjes blijven.
3. Budgetindicatie (verplicht): een keuzelijst met bandbreedtes per
   persoon plus "weet ik nog niet, graag advies". De bandbreedtes komen
   van Erwin (vraag 3); ze zijn de vraag aan de klant, geen tarief van
   ons, en passen bij wat de FAQ al noemt.
4. Daarna zoals nu: soort, wat heeft u nodig, datums of periode, contact,
   wensen.

Geen melding over grenzen, geen andere verzendknop. Overnachting, nachten
en budget gaan mee in de bestaande velden: als eerste regels van
`general_notes` en `program_description` (zodat ze bovenaan het
projectdossier en in de Werkbank-taak staan), in `attribution` (voor de
meting) en in de geschiedenis. Geen migratie nodig. De programma-bouwer
en snel aanvragen krijgen dezelfde twee vragen in hun basisstap (ze
leveren aan dezelfde edge function), zonder verdere wijziging.

**De bevestiging aan de klant.** Eén tekst voor iedereen, in het
bestaande sjabloon `program_request_customer` (bewerkbaar bij Email
Templates): dank, de samenvatting, en de zin "Wij bekijken uw aanvraag en
laten u binnen 5 werkdagen weten hoe wij u verder helpen: met een eigen
voorstel, of via een van onze vaste eilandpartners als dat beter bij uw
groep past." Zo belooft de mail hetzelfde als de site, en houdt Erwin de
keuze. Bij soort "Bruiloft" zegt de bedankpagina en de mail "wij regelen
het met onze partners op het eiland" (één voorwaardelijke alinea in
hetzelfde sjabloon, placeholder `{{route_zin}}`). De bureaumail krijgt
personen, overnachting en budget bovenaan.

**Admin: één klik vanaf de Werkbank.** De bestaande taak "nieuwe
aanvraag" toont de regel "32 personen, zonder overnachting, budget tot
€ 100 p.p." en krijgt naast "Openen" de knop "Doorverwijzen", die het
bestaande dialoog "Doorverwijzen naar…" opent met soort (Evenement, of
Bruiloft bij soort bruiloft), naam, e-mail, telefoon, datum of periode en
aantal gasten ingevuld uit de aanvraag. Geen nieuw taaktype, geen
markering, geen automatische keuze: Erwin ziet de aanvraag, leest de
regel en kiest. Het dialoog zelf verandert niet; alleen de voorinvulling
wordt vollediger (nu komen alleen naam en e-mail mee).

**Organisatiefee.** De staffel per groepsgrootte bestaat al in
Instellingen, ook voor treden onder de 20; de site noemt haar nergens.
Een afwijking per project (handmatig bedrag met reden, naast het uitzetten
van fees) is een klein los punt (vraag 2); zonder dat punt past Erwin de
staffel aan of zet hij de fee uit, zoals nu.

Tests: de formuliertests (`requestForm.test.ts`) uitgebreid met de
samenvatting van overnachting en budget; een Deno-test dat de
bevestigingsmail de route-zin bevat en bij een bruiloft de partnerzin.

**Fase 1: gebouwd (9 december 2026).** Wat afwijkt van het voorstel
hierboven staat hier, de rest is gebouwd zoals beschreven.

- Formulier `/programma-op-maat`: nieuwe eerste kaart "Uw groep" met
  personen, overnachting (ja of nee, bij ja het aantal nachten) en
  budgetindicatie. Het vinkje "Overnachting" in de behoeftenlijst is weg,
  `?nodig=overnachting` zet nu het antwoord op ja. Een voorbeeldprogramma
  van meer dan één dag vult overnachting en nachten vooraf in.
- Budgetvraag: gebouwd als verplichte keuzelijst met bandbreedtes, en op
  9 december weer verwijderd op besluit van Erwin (gasten weten het budget
  vaak nog niet). De edge function en het mailsjabloon accepteren het veld
  nog, zodat een aanvraag zonder budget gewoon doorloopt.
- Programma-bouwer en snel aanvragen: ongewijzigd (de overnachtingswens zit
  in de bouwer al in de basisstap; snel aanvragen stelt die vraag niet).
- Opslag zonder migratie van tabellen: eerste regels van `general_notes`
  en `program_description`, velden `wants_accommodation`, `nights` en
  `budget_band` in `attribution`, en de geschiedenis.
- Bevestiging: één migratie op het sjabloon `program_request_customer`
  met een voorwaardelijke alinea `{{#if is_wedding}}` (in plaats van de
  placeholder `{{route_zin}}`), plus regels Overnachting en
  Budgetindicatie die wegvallen als ze leeg zijn. Het bedankscherm na
  verzenden zegt hetzelfde als de mail. De bureaumail krijgt de regel
  "Groep: overnachting ja, 2 nachten · budget …" onder het aantal
  personen. De sjablonen blijven bewerkbaar bij Email Templates.
- Werkbank: het detailpaneel van een project met een aanvraag toont de
  omschrijving met die regel en krijgt de knop "Doorverwijzen", die het
  bestaande dialoog opent met soort (Bruiloft bij soort bruiloft, anders
  Evenement), naam, e-mail, telefoon, eerste datum en aantal gasten
  ingevuld. Niet bij een geannuleerd project of een project dat al
  doorverwezen is.
- Organisatiefee: niets gebouwd, blijft vraag 2.
- Tests: `requestForm.test.ts` uitgebreid; nieuwe Deno-test
  `send-program-request/index_test.ts` rendert het echte sjabloon uit de
  migratie en controleert de route-zin, de partnerzin bij een bruiloft,
  en dat geen partner bij naam in de klantmail staat.
- Na de deploy: de migratie draait mee; controleer bij Email Templates
  dat de sjablonen `program_request_customer` en `program_request_bureau`
  de nieuwe tekst tonen (een handmatig bewerkt klantsjabloon wordt door
  de migratie overschreven).

### Fase 2: content (3 tot 4 dagen)

**Per publieke pagina.** "Weg" is tekst of een sectie die verdwijnt,
"aangepast" is herschreven, "blijft" staat er al goed.

| Pagina | Weg | Aangepast | Blijft |
|---|---|---|---|
| `/` homepage | Sectie "High-end koken op locatie" met de chefs bij naam en BBQ; "Honderden mogelijkheden" als kop; de vaste terugvallijst met blokarten en surfles | Hero: "Van 20 tot 150 personen, van boot tot borrel" en de kernzin met het merkwoord (besluit Erwin, 9 december): "Bureau Vlieland is de onafhankelijke eilandregisseur voor groepen. Wij bemiddelen, regelen, begeleiden en lossen op. Eén aanspreekpunt, één factuur, ook tijdens uw verblijf."; "Drie stappen" met overnachting en groepsgrootte als eerste vraag en de zin dat wij kleinere groepen bij onze eilandpartners onderbrengen; activiteitensectie heet "Activiteiten van onze eilandpartners" en leest alleen uit de database; cateringsectie wordt "Samen eten met de hele groep" (groepsdiner op locatie: de Bolder, Brouwerij Fortuna of buiten, via vaste eilandpartners; lunchpakketten voor onderweg); voorbeeldprogramma's alleen de gepubliceerde; slotblok met de telefoon als tweede knop | Testimonials, manifest van Erwin, "200+ groepen sinds 2017", de feitenband |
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
- "Zelf regelen op Vlieland": activiteiten direct boeken
  (`/activiteiten-boeken`), fietsen huren (de bestaande externe link naar
  de fietsreservering, nu alleen in de voettekst), de catalogus van
  activiteiten, overnachten, samen eten (catering), agenda. Dit is het
  deel dat de klant zonder voorstel kan regelen; het blijft zichtbaar.
- "Over ons": werkwijze, voor wie, over Bureau Vlieland, partners,
  samenwerken, contact, veelgestelde vragen.
- Knop rechtsboven: "Start uw aanvraag" naar het formulier. De
  programma-bouwer blijft bereikbaar als tekstlink onder "Zelf regelen"
  en op de werkwijzepagina, maar niet meer als eigen menu-ingang
  (vraag 4); "Snel aanvragen" blijft als populaire link in de voettekst.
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
woorden die niet terug mogen komen (BBQ, barbecue, Buurma, Bakker, haute
cuisine, high-end, privéchef, "8 tot", "10 tot", "tot 200", "400",
Island Events, WestCord, Paal 50). Geen apart controlescript tegen de
database: de vaste teksten noemen na deze fase geen activiteiten meer bij
naam, dus er valt niets te vergelijken.

**Fase 2: gebouwd (9 december 2026).** De tabel hierboven is uitgevoerd,
met deze keuzes op de open punten (allemaal terug te draaien):

- Menu en voettekst in drie groepen: "Programma's" (meerdaags bedrijfsuitje,
  personeelsuitje, zakelijk evenement, verenigings- en groepsweekend,
  familieweekend, jubileum, trouwen op Vlieland, plus voorbeeldprogramma's,
  referenties en alle doelgroepen), "Zelf regelen op Vlieland" (activiteiten
  direct boeken, fietsen huren, alle activiteiten, overnachten, samen eten,
  agenda, met de programma-bouwer en snel aanvragen als tekstlink) en "Over
  ons". De programma-bouwer is uit het menu (vraag 4). De links naar Café
  Boven en Trattoria Oliva staan in de voettekst onder "Eten en drinken op
  het eiland", niet meer als "onze horeca" (besluit Erwin, 9 december).
- Trouwen op Vlieland: nieuwe pagina `/trouwen-op-vlieland` op het
  landingssjabloon (de doorsturing naar vlieland.nl is weg), met de knop naar
  het formulier met `?soort=bruiloft`. Het sjabloon kreeg daarvoor een
  optioneel veld `cta`.
- Catering: de pagina heet "Groepsdiners op locatie voor grote groepen" met
  één sectie per locatie en "Lunchpakketten voor onderweg" zonder inhoud. De
  foto's van het plateren, de amuses, de gedekte tafel en het dessert staan
  als sfeerbeeld in een galerij "Zo ziet een groepsdiner op locatie eruit",
  zonder chefs bij naam (besluit Erwin, 9 december); De Lange Paal is weg.
  Buiten eten blijft "in overleg": aanvragen, dan kijken wij wat kan. Het formulier
  `/catering-aanvragen` heeft één format met een verplichte locatiekeuze
  (vanaf 20 personen); de mailteksten in de edge function
  `send-catering-request` zijn herschreven, geen migratie nodig.
- Activiteiten: `/activiteiten-vlieland` leest uit de gepubliceerde
  bouwstenen; de vaste lijsten (ook `ActivityFilter` en de uitgelichte
  activiteiten op die pagina) zijn weg. `ActivityFilter`, `activityLinks.ts`
  en `activityFacets.ts` zijn nu alleen nog via `SeeAlsoActivities` of
  helemaal niet in gebruik: opruimen in fase 4. `activityContent.ts` (vaste
  teksten per bouwsteen) is niet aangeraakt; de wadlooppagina blijft
  (vraag 6).
- Voorbeeldprogramma's: de doelgroepregels in `programTemplateCopy.ts` op 20
  tot 150, filter "Meerdaags" standaard aan. De verhalen van bestaande
  programma's beschrijven nog de inhoud van die programma's; depubliceren
  van kleine programma's is admin-werk voor Erwin.
- Referenties op de homepage (besluit Erwin, 9 december): een nieuw blok
  `ReferenceHighlights` toont drie gepubliceerde referenties uit de
  referentiemachine, met Kreeft, Lexence en het Stedelijk Gymnasium voorop
  als die gepubliceerd zijn, met aantal, duur, periode en wat wij deden.
  Alleen wat de klant goedkeurde verschijnt; niets is hard in de code
  gezet.
- Dagprogramma's worden nergens uitgesloten (besluit Erwin, 9 december):
  "voor een dag of meerdere dagen" in plaats van "meerdaags is de kern",
  geen standaardfilter op meerdaags bij de voorbeeldprogramma's.
- Niet gebouwd op besluit van Erwin: de hub-pagina (vraag 12) en een
  aanpassing van het manifest (tekstvraag 7). De voorbeeldprogramma's
  blijven zoals ze zijn.
- Bewaking: `src/content/landings/__tests__/publieke-teksten.test.ts` leest
  llms.txt, de landingsteksten, de homepage, het menu en de publieke
  pagina's en faalt op BBQ, chefs bij naam, high-end, oude groepsgroottes,
  partners bij naam, gedachtestreepjes en activiteiten bij naam in vaste
  teksten (klantcitaten en de twee activiteitpagina's uitgezonderd).
- Na de deploy: in Search Console het nieuwe adres `/trouwen-op-vlieland`
  laten indexeren; de sitemap is opnieuw gegenereerd en bevat het.

### Fase 3: admin en doorverwijzingen (2 dagen)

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

**Partnerafspraak.** De regeling "Doorverwijsregeling bruiloften" krijgt
een versie 2 die ook evenementen dekt (tarief of percentage, de vijf
werkdagen, annulering). Tekst: voorzet door mij, inhoud van Erwin, pas
na de afspraak met Paal 50. Blijft open.

**Meten.** Geen nieuw tabblad. De bestaande kaart "Aanvragen per
groepsgrootte" bij Projecten krijgt de kolommen "met overnachting" (die
staat er al) en "doorverwezen" (uit `wedding_referrals.request_id`), en
de doorverwijzingenpagina heeft de filters per soort en partner al. De
hoofd-KPI van het geparkeerde plan blijft: aanvragen van 50 of meer met
overnachting per kwartaal, en wat daarvan doorgaat.

### Fase 3: gebouwd (10 december)

Gebouwd volgens de besluiten van Erwin (punt 10 en 11): een staffel voor
evenementen, geen percentage; de partnerkeuze in het dialoog blijft handmatig
tot de commissieafspraak met Paal 50 rond is.

- Migratie `20261215100000_doorverwijsvergoeding-per-soort-en-factuur.sql`:
  `wedding_referral_fee_schedules.referral_kind` (`wedding` voor alle
  bestaande staffels, of `event`), uniek per soort en ingangsdatum;
  `commission_invoice_lines.wedding_referral_id`; `save_commission_invoice_draft`
  neemt een doorverwijzing als bron (alleen geboekt, met vergoeding, bij
  dezelfde partner, niet al betaald; dubbel factureren geblokkeerd) en
  `sync_commission_sources_from_invoice` zet de doorverwijzing op
  gefactureerd (met nummer en datum) bij definitief, op betaald bij betaald
  en terug op te factureren bij crediteren. De kolommen `fee_mode`,
  `percentage` en `booked_amount` uit het plan zijn niet gebouwd.
- `pickFeeSchedule` kiest op soort en datum; `computeReferralFee` valt voor
  een evenement zonder evenementenstaffel terug op de bruiloftsstaffel en
  meldt dat (`fallback`) in het scherm. Een eerder vastgelegde staffel
  blijft gelden.
- Admin, tabblad Staffels: twee kaarten, "Staffel bruiloften" en "Staffel
  evenementen". De evenementenstaffel start leeg; Erwin vult de bedragen.
- Knop "Factuur maken" op een geboekte doorverwijzing met factuurstatus "te
  factureren", en per partner per seizoen "Factureer n doorverwijzingen"
  (alle te factureren doorverwijzingen van die partner in dat seizoen op één
  factuur). Beide openen "Commissiefactuur maken" met
  `?referralIds=`; één regel per doorverwijzing (basis = vergoeding, 100
  procent, "Doorverwijsvergoeding bruiloft <namen>, <datum>" of
  "Doorverwijsvergoeding evenement <klant>, <datum>";
  `src/lib/referralInvoiceLines.ts`, getest). Daarna de bestaande
  levenscyclus: concept, definitief, versturen, betaald, crediteren.
- PDF: een doorverwijsregel toont een vast bedrag in plaats van bedrag ×
  percentage; een factuur met alleen doorverwijsvergoedingen heet in de
  categorie en de voetnoot "Doorverwijsvergoeding". De partnermail
  (`send-commission-invoice-to-partner`) zegt dan "Factuur
  doorverwijsvergoeding" in onderwerp, kop, tekst en bestandsnaam
  (Deno-test).
- Meten: de kaart "Aanvragen per groepsgrootte" heeft de kolom
  "Doorverwezen" (aanvragen met een doorverwijzing als bron).
- De handmatige velden factuurnummer, datum en status blijven als terugval.
- Open: versie 2 van de partnerafspraak (evenementen) na de afspraak met
  Paal 50; de evenementenstaffel invullen (Erwin).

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

Totaal 6 tot 7 bouwdagen, waarvan het grootste deel teksten. Fase 1 en 2
zijn de koers; fase 3 is de administratie die bij meer doorverwijzingen
handwerk scheelt.

### Fase 4: gebouwd (10 december)

- Weg: `ActivityFilter`, `SeeAlsoActivities`, `activityLinks.ts`,
  `activityFacets.ts` (vaste activiteitenlijsten; de activiteitpagina toont
  al drie gepubliceerde bouwstenen uit dezelfde categorie), `CateringSummary`
  (oude cateringopbouw) en de foto's `cafe-boven-feest.jpg` en `oliva.jpg`.
- `activityContent.ts`: de tekst voor blokarten (geen gepubliceerde
  bouwsteen) weg, ook uit `activityFactsSource.ts`; gedachtestreepjes
  vervangen door gewone interpunctie. De overige teksten horen bij
  gepubliceerde bouwstenen en blijven.
- Roadmap: dit plan als uitgevoerd, het geparkeerde plan voor grote groepen
  als vervangen, de regel over bruiloften fase 3 als gebouwd.
  `docs/plan-grote-groepen.md`, `docs/plan-bruiloftsdoorverwijzingen.md` en
  `docs/concurrentie-positionering.md` verwijzen naar dit plan.
- Visuele regressie: het aanvraagformulier (`/programma-op-maat`) en de
  trouwpagina (`/trouwen-op-vlieland`) toegevoegd aan
  `tests/e2e/visual/paginas.spec.ts`; homepage en cateringpagina stonden er
  al in.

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

Alle punten zijn op 9 december 2026 door Erwin beslist; de uitkomst staat
per punt. Open blijft alleen de commissieafspraak met Paal 50.

1. **Geen automatische routering.** Besloten: technisch blijft de intake
   zoals hij is; de grens "50 of meer met overnachting" staat in de
   werkwijze van Erwin en in de teksten, niet in de code.
2. **Onder de 20 en de organisatiefee.** Besloten: onder de 20 geen aparte
   behandeling, de grens van 20 is alleen communicatie. De staffel in
   Instellingen plus het uitzetten van fees volstaat; geen handmatige
   afwijking per project.
3. **Budget.** Besloten: geen budgetvraag in het formulier. Gasten weten dat
   vaak nog niet. De vraag is op 9 december weer verwijderd.
4. **Programma-bouwer.** Besloten: direct boeken en fietsen huren blijven en
   staan in de menugroep "Zelf regelen op Vlieland"; de programma-bouwer is
   daar een tekstlink.
5. **Referenties op de homepage.** Besloten: ja. Het blok toont de
   gepubliceerde referenties met Kreeft, Lexence en het Stedelijk Gymnasium
   voorop.
6. **Activiteiten in vaste teksten.** Besloten: vaste teksten noemen geen
   activiteiten bij naam; blokken lezen uit de gepubliceerde bouwstenen. De
   wadlooppagina blijft: wadexcursies zijn gewoon beschikbaar.
7. **Catering: foto's en De Lange Paal.** Besloten: de foto's van het eten
   blijven als sfeerbeeld (zonder chefs bij naam); De Lange Paal is weg.
   Buiten eten kan gewoon: aanvragen, dan kijken wij wat kan.
8. **Samenwerken.** Blijft, in "Over ons", met de groepsgrootte in de intro.
9. **Kleine-teampagina's.** Besloten: herschreven op de hele organisatie,
   zonder dagprogramma's uit te sluiten; na een seizoen Search Console
   bekijken.
10. **Vergoeding evenementen.** Besloten: een staffel, zoals bij bruiloften.
    De bedragen zet Erwin in fase 3 in Instellingen.
11. **Standaardpartner evenementen.** Besloten: Paal 50. De commissieafspraak
    (tarief, de vijf werkdagen, versie 2 van de regeling) is nog niet rond;
    tot die tijd blijft de keuze in het dialoog handmatig.
12. **Hub-pagina.** Besloten: niet bouwen.
13. **Lunchpakketten.** Besloten: laten zoals het is, zonder inhoud of
    partner.
14. **Manifest en voorbeeldprogramma's.** Besloten: het manifest blijft
    ongewijzigd; de voorbeeldprogramma's blijven voorlopig zoals ze zijn.

## Wat dit plan bewust niet doet

- Geen harde ondergrens, geen afwijzing, geen foutmelding en geen
  automatische routering; elke aanvraag wordt opgenomen en Erwin kiest.
- Geen tarieven, fees of vergoedingen op de publieke site die er nu niet
  staan; de FAQ-prijsindicatie blijft zoals ze is.
- Geen partner, hotel of chef bij naam op de publieke site, behalve de twee
  cateringlocaties.
- Geen vaste lijst van activiteiten in code; het aanbod volgt de
  bouwstenen in de admin.
- Geen herbouw van het formulier, de Werkbank, de doorverwijsmodule of de
  commissiefacturen; alleen drie vragen vooraan, één bevestigingstekst,
  een vollediger voorinvulling van het doorverwijsdialoog, en in fase 3 de
  vergoeding per soort en "Factuur maken".
- Geen wijziging aan direct boeken, de kaartmodule of de fietsreservering.
- Geen capaciteitsmodel voor logies en geen prijscalculator; het voorstel
  blijft mensenwerk.
- Geen nieuwe huisstijl; alles op het ontwerpsysteem van september.
