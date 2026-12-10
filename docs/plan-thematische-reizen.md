# Plan: thematische reizen voor losse gasten

Status: concept, 10 december 2026. Nog geen besluiten, nog niets gebouwd.
Vraag van Erwin: via Bureau Vlieland thematische reizen aanbieden waarop
losse gasten kunnen inschrijven (verzorging, logies, workshops, vrije tijd
en activiteiten), samengesteld uit de bouwstenen of op maat, met
logiespartners die aanhaken met een allotment dat wij uitvragen. Voorbeelden:
een driedaags fotografieweekend, de bestaande filmweekenden van Podium
Vlieland, en arrangementen met deelname plus verblijf rond de Amusetour en
de Vuurtorenloop. Eerst het concept en het plan helemaal scherp, daarna pas
bouwen. Dit document is daarvoor de eerste versie; de open punten staan
onder "Besluiten gevraagd".

Schrijfregels zoals in de andere plannen: u-vorm op de site, geen
gedachtestreepjes, geen partnernamen op de publieke site behalve waar dat
al zo is, geen tarieven op de site die er nu niet staan.

## Samenvatting

Een thematische reis is een nieuw soort product naast het groepsprogramma.
Vandaag heeft elk project één opdrachtgever, één groepsgrootte en één set
datums. Een reis heeft één programma en veel kopers: losse gasten die elk
hun eigen plek kopen op een vaste datum. Dat vraagt vijf dingen die er nu
niet zijn: een vertrek met capaciteit, een inschrijving per gast met een
prijs per persoon, een logiesallotment per partner, betaling vooraf door een
consument, en voorwaarden voor consumenten in plaats van voor een
opdrachtgever. Alles daaronder (bouwstenen, partners, Werkbank,
inkoopfacturen, commissies, logiespartners met kamertypes en prijzen) bestaat
al en blijft het fundament.

Het voorstel: één model met vier verschijningsvormen (eigen reis, aanhaken
bij een extern evenement, deelname plus verblijf, en privé of op maat), in
vier bouwfasen van samen circa 14 bouwdagen, met een pilot op één editie in
het voorjaar van 2027. Fase 1 kan zonder betaalprovider en zonder nieuw
partnerscherm draaien, zodat de eerste editie verkocht kan worden terwijl
we leren wat de rest moet kunnen.

## Wat er nu is (inventaris 10 december 2026)

- **Eén groep per project.** `program_requests` heeft één klant
  (`customer_name`, `customer_email`), één `number_of_people` en
  `selected_dates`. Onderdelen (`program_request_items`) zijn kopieën van
  bouwstenen met dag, tijd, prijs, partnerafhandeling (offerte, bevestigen,
  informeren) en factuurroute. `program_participants` zijn de deelnemers
  van die ene groep voor de deelnemersweergave en WhatsApp, geen kopers.
- **Geen inschrijving, geen capaciteit, geen allotment.** De woorden
  allotment, contingent en inschrijving komen in code en documentatie niet
  voor. Capaciteit op een bouwsteen (`min_people`, `max_people`) en
  beschikbaarheid (sluitingen, MAP-agenda) waarschuwen alleen, ze blokkeren
  nooit. Het plan voor 2027 zegt uitdrukkelijk: "geen capaciteitsmodel voor
  logies en geen prijscalculator; het voorstel blijft mensenwerk."
- **Voorbeeldprogramma's** (`program_templates`) zijn het dichtstbijzijnde
  product: vaste meerdaagse programma's uit bouwstenen met
  `duration_days`, `indicative_price_pp`, verhaaltekst en Product-JSON-LD.
  Ze leiden naar de wizard of het aanvraagformulier, niet naar een boeking.
  Het thema wordt uit de naam afgeleid; de code zegt zelf dat dat tijdelijk
  is tot er een eigen themaveld komt.
- **Samengestelde bouwstenen** (`building_block_components`) kunnen al een
  pakket uit bouwstenen maken, met hoeveelheid vast, per groep, per n
  personen of per persoon per dag.
- **Logies gaat per losse offerte.** Een logiesaanvraag (LOG-nummer) wordt
  per mail aan gekozen partners uitgevraagd, de partner zet in het
  partnerportaal een offerte met kamerindeling (gekoppeld aan
  `partner_room_types` met `price_per_night`), verzorging, extra's en
  geldigheid; de klant kiest en tekent. Er is geen voorraad, geen
  gereserveerd blok kamers, geen releasedatum. Sluitingen staan in
  `partner_unavailability`.
- **Betalen gaat per bankoverschrijving** op een bureaufactuur
  (`bureau_invoices`, type deelfactuur, eindfactuur of credit), met de
  betaalpagina `/betalen/:invoiceId` met IBAN, kenmerk en EPC-QR-code, en
  automatische koppeling van bankafschriften. Er is geen betaalprovider.
  In de praktijk wordt na afloop gefactureerd; de voorwaarden zeggen 50
  procent bij tekenen en 50 procent zes weken voor vertrek.
- **MAP (Mijnactiviteitenplanner)** is de enige bestaande stroom waarin een
  losse gast op een vaste datum een plek koopt en direct betaalt: via
  `/activiteiten-boeken` bij circa zeven aanbieders, met betaling aan de
  aanbieder, niet aan het bureau.
- **Commissies en partnerafspraken** staan vanaf 1 januari 2027 op 20
  procent activiteiten, 15 procent logies en 8 procent eten en drinken,
  met afspraken die partners in het portaal accepteren (gebouwd 9 en 10
  december). De organisatiefee rekent per groepsgrootte en wordt per
  project bevroren.
- **De agendapagina** `/evenementen` is handgeschreven: Amusetour (zaterdag
  26 september 2026, diverse restaurants, link naar amusetour.nl) en
  Vuurtorenloop (zondag 18 april 2027, link naar vuurtorenloop.nl), met als
  knop "Organiseer met Bureau Vlieland" naar het aanvraagformulier. Er is
  geen evenement in de database. De FAQ op die pagina zegt al dat logies
  rond evenementen lastig te krijgen is.
- **Voorwaarden** zijn de "Algemene Voorwaarden groepsuitjes en
  arrangementen": één opdrachtgever voor een groep deelnemers,
  reisbureauregeling voor de btw, betaling per bank.

### De voorbeelden van buiten

- **Filmweekenden Vlieland** (Podium Vlieland): meerdere thema's per jaar
  met zes films in drie dagen, start op vrijdag met de eerste film om
  19.30 uur, als weekend en als midweek. In 2025 was "Het Spannende
  Noorden" (Scandinavische thrillers en drama's) zes weekenden en vier
  midweken van 3 oktober tot 9 november. "Naar de Wildernis" (natuurfilms)
  staat voor 26 tot 28 februari 2027 met een midweek van 3 tot 5 maart,
  samen met de Waddenvereniging, met een rondleiding en proeverij bij
  Brouwerij Fortuna tussen de films. Eerdere thema's: Leve de Liefde (met
  Zin Magazine), Aan het Hof, het Gay and Lesbian Filmfestival en het
  Nederlands Kampeerfilmfestival op Stortemelk. Tickets gaan online via
  Podium Vlieland; sommige pakketten geven korting op de retour met Rederij
  Doeksen. De kern voor ons: de inhoud en de datums zijn van een ander,
  het verblijf en wat eromheen zit niet. De eigen sites van Podium Vlieland
  en VVV Vlieland waren vanuit deze werkomgeving niet op te halen; de
  details hierboven komen uit zoekresultaten en moeten voor de pilot bij
  Podium Vlieland zelf worden nagevraagd.
- **Vuurtorenloop Vlieland**, zondag 18 april 2027: 21,1 km, 10 km en 5 km
  plus een jeugdloop, start en finish bij Sportcentrum Flidunen, elke loper
  een medaille, broodjes na afloop. Inschrijving loopt via vuurtorenloop.nl.
  Bureau Vlieland is medeorganisator.
- **Amusetour Vlieland**, een zaterdag eind september: culinaire wandeling
  langs deelnemende restaurants, kaarten via amusetour.nl. Bureau Vlieland
  is medeorganisator.
- **Fotografieweekend**: nog niet bestaand; het ijkvoorbeeld van een reis
  die wij zelf helemaal maken.

## Het concept

### Drie lagen: reis, editie, inschrijving

1. **Reis** (het product): thema en titel, verhaal, duur in dagen en
   nachten, het programma per dag uit bouwstenen (verzorging, workshops,
   activiteiten, vrije tijd als eigen regel), wat inbegrepen is en wat
   niet, voor wie, begeleiding (docent, gids, gastheer), minimum en maximum
   aantal deelnemers, prijs per persoon op basis van een tweepersoonskamer
   en de toeslag voor een eenpersoonskamer, opties (extra nacht, boot,
   fiets, upgrade kamertype), annuleringsregels, en een verkoopstatus
   (concept, gepubliceerd, gearchiveerd). Een reis is wat de bezoeker op de
   site leest; hij heeft nog geen datum.
2. **Editie** (het vertrek): een reis op datums. Aankomst en vertrek,
   inschrijving open en sluit, minimum om door te gaan en de datum waarop
   dat besluit valt, maximum, status (concept, open, gegarandeerd, vol,
   gesloten, geannuleerd), en de logiesallotments. De capaciteit van een
   editie is het kleinste van: het maximum van de reis, de som van de
   toegezegde bedden, en de kleinste capaciteit van een verplicht onderdeel.
3. **Inschrijving** (de boeking van een gast): naam, e-mail, telefoon,
   aantal personen (1 tot 4 op één inschrijving), gekozen kamertype uit het
   allotment, opties, dieet en bijzonderheden, akkoord voorwaarden met naam
   als handtekening, en een status (aangevraagd, bevestigd, betaald,
   wachtlijst, geannuleerd). Elke inschrijving krijgt een eigen
   factuur en een eigen portaallink.

Onder de editie hangt gewoon een **project** zoals nu. Dat is de kern van
het voorstel: een editie wordt bij aanmaken een `program_requests`-rij met
een nieuwe herkomst `reis`, met het programma van de reis als onderdelen.
Daardoor werken Werkbank, partnerafhandeling, aantalwijzigingen,
inkoopfacturen, doorbelasten en commissies zonder herbouw. Het verschil met
een groepsproject: `number_of_people` is de som van de bevestigde
inschrijvingen en wordt automatisch bijgehouden, en de klantkant is niet
één portaal maar één portaal per inschrijving.

### Allotment

Een allotment is een blok kamers dat een logiespartner voor een editie
vasthoudt: per kamertype een aantal, een inkoopprijs per kamer per nacht,
verzorging, en een **releasedatum** waarna niet-verkochte kamers terug
naar de partner gaan. Statussen: uitgevraagd, toegezegd, geweigerd,
vrijgegeven, afgerekend. Verkochte kamers worden per inschrijving van het
allotment afgeboekt; vrijgegeven kamers tellen niet meer mee voor de
capaciteit. Na de release kan de partner gewoon zelf verkopen; het bureau
verkoopt daarna alleen nog op aanvraag.

Twee manieren om het geld te regelen, allebei al ondersteund door de
commissie-engine:

- **Commissie** (voorstel): de partner noemt zijn gewone kamerprijs, wij
  verkopen die door in de reisprijs en factureren achteraf de
  logiescommissie (15 procent vanaf 2027) zoals bij elke andere logies.
  Dat past bij de afspraak die partners net hebben geaccepteerd en vraagt
  geen nieuw tarief.
- **Netto inkoop**: de partner geeft een nettoprijs, wij bepalen de
  verkoopprijs. Dit is gebruikelijk bij allotments in de reisbranche,
  maar het is een nieuw soort afspraak met elke partner en het verschuift
  het voorraadrisico naar ons. Niet als standaard voorstellen; wel mogelijk
  maken per allotment.

Het uitvragen loopt zoals de logiesuitvraag nu: de admin kiest partners,
de mail gaat met een knop naar het partnerportaal, de partner vult aantal,
kamertypes, prijs en voorwaarden in en zegt toe. In fase 1 doen we dit per
mail en telefoon en typt de admin de toezegging zelf in; het partnerscherm
komt in fase 2.

### Prijs en marge

De reisprijs is per persoon, inclusief btw, op basis van een
tweepersoonskamer, zoals gasten dat van reizen kennen. Opbouw per persoon:
logies gedeeld door de bezetting, plus de onderdelen per persoon, plus
groepsonderdelen (docent, zaal, gids) gedeeld door het **minimum** aantal
deelnemers, plus een marge per persoon die per reis wordt ingesteld. De
organisatiefee per groepsgrootte past hier niet en wordt voor projecten van
herkomst `reis` uitgezet; de marge vervangt hem. Toeristenbelasting en
natuurbijdrage lopen mee via de bestaande berekening. Een rekenhulp in de
admin toont de opbouw bij het minimum en bij het maximum, zodat je ziet wat
een editie oplevert als hij net doorgaat en als hij vol zit. Op de site
staat alleen de prijs per persoon en de eenpersoonstoeslag, geen opbouw.

### Vier verschijningsvormen van hetzelfde model

| Vorm | Voorbeeld | Inhoud | Datum | Logies | Deelname of ticket |
|---|---|---|---|---|---|
| Eigen reis | Fotografieweekend | Wij, met een docent als partner of bureau-onderdeel | Wij kiezen | Allotment | Niet van toepassing |
| Aanhaken bij een evenement | Filmweekend Podium Vlieland | Van een ander; wij voegen eten, een activiteit en de boot toe | Volgt het evenement | Allotment | Filmpas als partnerbouwsteen van Podium Vlieland, of de gast koopt zelf en wij verkopen "verblijf rond het filmweekend" |
| Deelname plus verblijf | Vuurtorenloop, Amusetour | Het evenement zelf, waarvan wij medeorganisator zijn | Vast | Allotment | Startbewijs of tourkaart als bouwsteen in de reis, of de gast schrijft zich apart in op de eigen site van het evenement |
| Privé of op maat | Een vriendengroep wil het fotografieweekend op een eigen datum, of een gast wil "iets met vogels" | De reis als sjabloon | Op aanvraag | Gewone logiesuitvraag | Niet van toepassing |

De vierde vorm bestaat eigenlijk al: dat is het aanvraagformulier met een
voorgevulde reis, zoals voorbeeldprogramma's nu `?template=` meegeven. De
reispagina krijgt daarom twee knoppen: "Inschrijven" op een open editie en
"Deze reis op een eigen datum" naar `/programma-op-maat?reis=`.

### Hoe het voor de gast werkt

1. Op de site een hoofdstuk **Reizen** (werktitel; alternatieven onder
   "Besluiten gevraagd"): overzicht per thema, per reis een pagina met
   verhaal, dagprogramma, inbegrepen, prijs, begeleider, de edities met
   datums, prijs en plaatsen ("nog 6 plaatsen", "gegarandeerd", "vol,
   wachtlijst").
2. Inschrijven in drie stappen: wie en met hoeveel, kamer en opties,
   gegevens en akkoord. Een plek wordt bij het verzenden voorlopig
   vastgehouden.
3. Direct een bevestiging van de inschrijving met de betaalinstructie: in
   fase 1 een deelfactuur met de bestaande betaalpagina met QR-code
   (aanbetaling, bijvoorbeeld 30 procent; rest zes weken voor vertrek, of
   alles in één keer als de editie binnen zes weken valt), in fase 3 iDEAL
   via een betaalprovider. Een plek is definitief na betaling; onbetaalde
   inschrijvingen vervallen na vijf dagen met een herinnering na drie.
4. Zodra het minimum is gehaald: de mail "uw reis gaat door" en de editie
   wordt gegarandeerd. Haalt een editie het minimum niet op de besluitdatum,
   dan beslis jij: toch doorgaan, of annuleren met volledige terugbetaling.
5. Eigen portaal per inschrijving: het dagprogramma (de bestaande
   deelnemersweergave van het project, met de eigen kamer en opties erbij),
   praktische informatie, boot en fiets, facturen, wijzigen van dieet en
   gegevens, annuleren volgens de regels.
6. Na afloop de bestaande beoordelingsuitnodiging.

### Hoe het voor de partner werkt

- Logiespartner: krijgt een allotmentverzoek in het portaal (fase 2) met
  reis, datums, gevraagd aantal per kamertype en de releasedatum; zegt toe,
  past aan of weigert; ziet het aantal verkochte kamers oplopen en krijgt
  uiterlijk op de releasedatum de definitieve kamerlijst met namen. De
  factuur en de commissie lopen zoals nu via het project.
- Activiteitenaanbieder, docent, restaurant: zien de editie als een gewoon
  project in de Werkbank met een onderdeel op hun naam, met het aantal
  dat meegroeit met de inschrijvingen. Niets nieuws te leren.
- Podium Vlieland (bij aanhaken): een partner met de filmpas als
  bouwsteen, of alleen een afspraak dat wij hun data volgen. Dat is een
  gesprek, geen bouwwerk.

### Hoe het voor jou werkt

- Reis aanmaken in de admin uit bouwstenen (zoals een voorbeeldprogramma
  nu), met prijsopbouw en marge.
- Editie aanmaken: datums, minimum, maximum, besluitdatum, allotments
  uitvragen. Het project ontstaat vanzelf.
- Werkbank: inschrijvingen komen binnen als taak (fase 1) of worden
  automatisch bevestigd bij betaling (fase 3); "minimum gehaald",
  "releasedatum nadert", "editie vol" en "onbetaald na vijf dagen" worden
  taken, geen losse mails.
- Deelnemerslijst per editie met kamerindeling, dieet, boot en fiets,
  exporteerbaar voor partners.
- Afronden: inkoopfacturen en doorbelasten zoals nu; het verschil is dat
  "doorbelasten aan de klant" hier niets doet, omdat de gasten al vooraf
  per inschrijving zijn gefactureerd. Het project toont de totale
  verkoop uit inschrijvingen naast de inkoop.

## Beoordeling tegen de koers van december

De koers van 9 december zet de site op groepen van 20 tot 150 en wil de
techniek niet ingewikkelder maken dan nodig. Thematische reizen voor losse
gasten zijn een tweede doelgroep met een eigen ingang. Drie dingen om
bewust te kiezen:

- **Positionering.** Op de site een eigen hoofdstuk, los van het
  groepsverhaal: "Reizen" of "Thema-weekenden" in de menugroep Programma's,
  en de agendapagina wordt de plek waar de edities rond evenementen staan.
  Het groepsverhaal verandert niet.
- **Techniek.** Dit plan voegt wel iets wezenlijks toe (voorraad en
  betaling vooraf), maar hangt het aan het bestaande project, zodat de
  uitvoeringskant niet verandert. Fase 1 is bewust klein genoeg om één
  editie te verkopen met wat er al is.
- **Risico.** Een allotment is een belofte aan de partner en een reis met
  een minimum is een belofte aan de gast. Het minimum, de besluitdatum en
  de releasedatum moeten op elkaar passen: besluitdatum op of vóór de
  releasedatum, zodat je nooit kamers vasthoudt voor een reis die niet
  doorgaat.

## Juridisch en fiscaal (eerst uitzoeken, daarna bouwen)

- **Pakketreis.** Een combinatie van verblijf met een andere
  reisdienst (workshop, activiteit, boot) aan een consument, voor één
  prijs, is naar alle waarschijnlijkheid een pakketreis in de zin van de
  wet (Boek 7, titel 7A BW). Dat brengt een informatieplicht vooraf, een
  verplichte garantie tegen insolventie (bijvoorbeeld via SGR, GGTO of
  een garantiefonds) en regels over prijswijziging en annulering met zich
  mee. Dit moet voor de eerste verkoop met een jurist of de brancheorganisatie
  worden nagegaan. Het kan reden zijn om de pilot als "verblijf rond het
  evenement" (alleen logies plus ontbijt, deelname apart) te doen.
- **Btw.** De reisbureauregeling staat al in de voorwaarden; voor
  consumentenverkoop van pakketten is dat ook de regeling, maar de opbouw
  van de factuur (marge versus doorbelaste componenten) moet met de
  boekhouder worden vastgelegd voordat de factuurregels worden gebouwd.
- **Consumentenvoorwaarden.** De huidige voorwaarden gaan uit van een
  opdrachtgever. Er komt een aparte set voor reizen: inschrijving,
  betaling, minimum deelnemers en annulering door ons, annulering door de
  gast met staffel, wijzigingen, aansprakelijkheid, klachten. Herroepingsrecht
  geldt niet voor reizen op een vaste datum, maar dat moet er wel staan.
- **Toeristenbelasting en natuurbijdrage** lopen zoals nu via de
  factuurberekening.
- **Persoonsgegevens.** Een deelnemerslijst met dieet gaat naar partners;
  dat staat nu ook in de praktische info, maar het wordt met reizen
  structureel. De verwerkersafspraken met partners even nalopen.

## Principes

1. Een editie is een project. Alles achter de inschrijving (partners,
   Werkbank, facturen, commissies) blijft zoals het is.
2. Capaciteit blokkeert hier wel. Anders dan bij groepen is "vol" een feit:
   geen inschrijving boven het maximum, wel een wachtlijst.
3. Prijs per persoon, inclusief btw, op basis van een tweepersoonskamer;
   één toeslag voor alleen. Geen prijsopbouw op de site.
4. Eerst verkopen met wat er is (bankbetaling met QR, handmatige
   toezegging van allotments), daarna automatiseren wat vaak voorkomt.
5. Partners zien niets nieuws totdat het hun werk scheelt (allotmentscherm
   in fase 2, kamerlijst in fase 2).
6. Geen partnernamen op de reispagina behalve de begeleider als die het
   gezicht van de reis is, en het evenement waar we bij aanhaken.
7. Alles wat buiten de site om nodig is (voorwaarden, garantie, afspraak
   met Podium Vlieland) staat in fase 0 en gaat vóór het bouwen.

## Datamodel (één migratie per fase, Nederlandse slug)

Fase 1:

- `reizen`: titel, slug, thema, verhaal, korte tekst, afbeelding,
  duur_dagen, nachten, doelgroep, begeleiding, inbegrepen (lijst), niet
  inbegrepen (lijst), prijs_pp (op tweepersoonskamer), toeslag_eenpersoons,
  marge_pp, min_deelnemers, max_deelnemers, annuleringsregels (jsonb),
  status, sort_order. Programma per dag in `reis_onderdelen`: reis_id,
  block_id, day_index, preferred_time, notitie, vrije_tijd (boolean voor
  een regel zonder bouwsteen), telt_per (persoon of groep).
- `reis_edities`: reis_id, aankomst, vertrek, inschrijving_open,
  inschrijving_sluit, besluitdatum, min, max, status, project_id
  (`program_requests`), prijs_pp en toeslag als afwijking van de reis.
- `reis_allotments`: editie_id, partner_id, room_type_id, aantal,
  verkocht, prijs_per_kamer_per_nacht, verzorging, releasedatum,
  afspraakvorm (commissie of netto), status, toelichting.
- `reis_inschrijvingen`: editie_id, nummer (`RE-JJMM-NNNN`, zie
  `docs/nummering.md`), naam, e-mail, telefoon, aantal_personen,
  allotment_id, kamertype_snapshot, opties (jsonb), dieet, opmerkingen,
  status, voorwaarden_akkoord_at, handtekening_naam, portaal_token,
  bron. Deelnemers per inschrijving in `reis_deelnemers` (naam, geboortejaar
  als dat voor een kindertarief nodig is), gespiegeld naar
  `program_participants` van het project voor de deelnemersweergave.
- `bureau_invoices` krijgt een nullable `reis_inschrijving_id`, zodat een
  deelfactuur aan een inschrijving hangt en de betaalpagina en de
  bankkoppeling meteen werken.
- `program_requests.origin` krijgt de waarde `reis`; de fee-engine zet de
  organisatiefee voor die herkomst uit.

Fase 2 voegt toe: `reis_wachtlijst`, een status- en berichtentabel voor het
allotmentverzoek, en de kamerlijst als view voor het partnerportaal.
Fase 3 voegt toe: `betalingen` (provider, bedrag, status, verwijzing) aan
een factuur.

Logica die los van schermen getest wordt (`src/lib/reizen/`): capaciteit
van een editie, prijsopbouw per persoon, betaalschema per inschrijving,
status van een editie uit inschrijvingen en datums, en het afboeken van
een allotment.

## Fasen

### Fase 0: besluiten en afspraken (Erwin, geen bouwwerk)

- De besluiten hieronder nemen; de pilot kiezen.
- Pakketreisvraag en garantie uitzoeken; consumentenvoorwaarden laten
  opstellen; btw-opbouw met de boekhouder.
- Met twee of drie logiespartners de allotmentafspraak op papier: aantal,
  prijs, releasedatum, commissie. Dat kan als bijlage bij de bestaande
  logiesafspraak, die in het portaal geaccepteerd wordt.
- Bij aanhaken: het gesprek met Podium Vlieland over data en filmpas.
- Voor het fotografieweekend: de docent en het programma.

### Fase 1: één editie verkopen (circa 5 dagen)

- Datamodel fase 1, admin: reis uit bouwstenen aanmaken met prijsopbouw,
  editie aanmaken (project ontstaat automatisch), allotments handmatig
  vastleggen na uitvraag per mail.
- Site: hoofdstuk Reizen met overzicht en reispagina (op het
  landingssjabloon van september, Product-JSON-LD, in de sitemap), de
  edities met plaatsen, het inschrijfformulier in drie stappen, de
  bevestigingspagina en mail.
- Inschrijving komt binnen als Werkbank-taak; bevestigen maakt de
  deelfactuur en stuurt de bevestiging met de bestaande betaalpagina;
  betaling wordt via de bankkoppeling herkend en zet de status op betaald.
  Headcount van het project volgt de bevestigde inschrijvingen.
- Deelnemerslijst per editie in de admin, met export.
- Agendapagina: edities rond Vuurtorenloop en Amusetour uit de database
  in plaats van de vaste tekst, met "Inschrijven" waar een editie open is.
- Meten: inschrijvingen, betaalde inschrijvingen, bezetting per editie,
  tijd tot betaling.

### Fase 2: partners en volume (circa 4 dagen)

- Partnerportaal: allotmentverzoek ontvangen, toezeggen of aanpassen,
  verkochte kamers zien, kamerlijst met namen op de releasedatum.
  Herinnering als het verzoek na zeven dagen open staat.
- Automatische statussen en taken: minimum gehaald ("uw reis gaat door"),
  besluitdatum zonder minimum (taak voor jou), releasedatum
  (kamers vrijgeven, partner informeren), vol en wachtlijst, onbetaald na
  vijf dagen (herinnering en vervallen).
- Portaal per inschrijving: programma, kamer, opties, facturen, gegevens
  wijzigen, annuleren volgens de regels.
- Opties met voorraad: extra nacht uit het allotment, boot en fiets als
  bestaande ticketonderdelen.

### Fase 3: online betalen (circa 3 dagen plus contract)

- Betaalprovider (voorstel Mollie: iDEAL, geen vaste kosten, Nederlandse
  partij) aan de deelfactuur; betaalde inschrijving wordt direct bevestigd
  zonder taak. De bankbetaling blijft als alternatief.
- Terugbetalen bij annulering door ons vanuit de admin.
- Alleen bouwen als fase 1 en 2 laten zien dat de handmatige bevestiging
  echt tijd kost; bij een handvol edities per jaar is dat niet zeker.

### Fase 4: aanhaken en op maat (circa 2 dagen)

- Reis als sjabloon naar `/programma-op-maat?reis=` voor een privé-editie.
- Externe deelname koppelen: een onderdeel "inschrijving via de organisatie
  van het evenement" met de verwijzing naar vuurtorenloop.nl of de
  ticketshop, zodat een arrangement zonder startbewijs eerlijk is over wat
  de gast zelf regelt.
- Thema's als filter op de overzichtspagina en als veld op
  voorbeeldprogramma's (de tijdelijke afleiding uit de naam kan dan weg).

## Pilotvoorstel

**Vuurtorenloop, 18 april 2027, "Lopen en logeren"**: twee nachten
(vrijdag tot zondag of zaterdag tot maandag), ontbijt, pastamaaltijd op
zaterdag, boot retour, eventueel een duinwandeling of een
vuurtorenbezoek met de wachter op zaterdag, en het startbewijs via de
eigen inschrijving van de loop of inbegrepen (besluit 7). Waarom dit als
eerste: de datum staat vast, de vraag bestaat al, logies is rond het
evenement schaars (dus het allotment heeft echte waarde), wij zijn
medeorganisator, en de inhoud kost ons niets extra. Verkoop vanaf half
januari, besluitdatum en release rond 20 maart. Daarna het fotografieweekend
als eerste eigen reis in het najaar van 2027, en een filmweekend in het
seizoen 2027 en 2028 als het gesprek met Podium Vlieland dat toelaat.

De Amusetour van september 2027 is de tweede editie van hetzelfde type
en vraagt dan geen nieuw bouwwerk.

## Besluiten gevraagd

1. **De pilot.** Vuurtorenloop in april 2027 als eerste editie, of liever
   eerst het fotografieweekend als volledig eigen reis?
2. **Naam en plek op de site.** "Reizen", "Thema-weekenden" of
   "Arrangementen"? In de menugroep Programma's, met de edities rond
   evenementen op de agendapagina?
3. **Prijsmodel.** Per persoon op een tweepersoonskamer met
   eenpersoonstoeslag (voorstel), of per kamer?
4. **Allotmentafspraak.** Gewone kamerprijs plus de logiescommissie van 15
   procent (voorstel), of netto inkoop met eigen verkoopprijs? Welke
   releasedatum is voor partners aanvaardbaar: vier, zes of acht weken voor
   aankomst?
5. **Betaling in fase 1.** Aanbetaling van 30 procent via de bestaande
   betaalpagina en de rest zes weken voor vertrek (voorstel), of alles in
   één keer bij inschrijving?
6. **Minimum en besluitdatum.** Per reis instelbaar (voorstel), met als
   regel dat de besluitdatum nooit na de releasedatum ligt?
7. **Deelname aan het evenement.** Startbewijs en tourkaart in de reisprijs
   (wij kopen in bij de organisatie, ook al zijn wij die zelf deels), of de
   gast schrijft zich zelf in en wij verkopen alleen verblijf en
   programma?
8. **Filmweekend.** Aanhaken met de filmpas als bouwsteen van Podium
   Vlieland, of alleen "verblijf rond het filmweekend"? Dat hangt af van
   het gesprek met hen.
9. **Kinderen en huisdieren.** Toestaan met kindertarief (bouwstenen kennen
   een kinderprijs), of reizen alleen voor volwassenen?
10. **Pakketreisgarantie.** Aansluiten bij een garantiefonds vóór de
    eerste verkoop, of de pilot zo inrichten dat het geen pakketreis is?
    Dit bepaalt mede besluit 7.
11. **Annuleringsstaffel voor gasten.** Bijvoorbeeld tot 42 dagen 30
    procent, tot 14 dagen 60 procent, daarna 100 procent, met het advies
    een annuleringsverzekering te nemen?
12. **Fase 3.** Betaalprovider meteen inplannen, of pas na een seizoen
    beoordelen?

## Wat dit plan bewust niet doet

- Geen kanaal naast de eigen site (geen verkoop via MAP, geen
  boekingsplatform van derden); MAP blijft het kanaal voor losse
  activiteiten van aanbieders.
- Geen eigen voorraad buiten allotments: wij kopen geen kamers op risico.
- Geen wijziging aan het groepsverhaal, de wizard, het aanvraagformulier of
  de doorverwijzingen.
- Geen klantaccounts; toegang per inschrijving via een tokenlink, zoals nu.
- Geen dynamische prijzen; één prijs per editie, afwijking per editie
  handmatig.
- Geen partnernamen op de reispagina, behalve de begeleider en het
  evenement waarbij we aanhaken.
- Geen nieuwe huisstijl; alles op het ontwerpsysteem van september.
