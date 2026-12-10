# Plan: thematische reizen voor losse gasten

Status: concept, 10 december 2026, dezelfde dag aangevuld na de eerste
reactie van Erwin: betalen blijft via factuur zoals nu (geen
betaalprovider), de pagina's moeten wervend zijn, en de sites van Podium
Vlieland, VVV Vlieland, Amusetour, Vuurtorenloop en de Waddenvereniging zijn
alsnog gelezen. Nog geen verdere besluiten, nog niets gebouwd.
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
drie bouwfasen van samen circa 11 bouwdagen, met een pilot op één editie in
het voorjaar van 2027. Betalen gaat via de bestaande factuur en
betaalpagina; fase 1 kan zonder nieuw partnerscherm draaien, zodat de eerste
editie verkocht kan worden terwijl we leren wat de rest moet kunnen.

Wat de buitenwereld ons leert: Podium Vlieland verkoopt zijn
filmarrangementen al met zeven hotels via een boekingspartner en raakt
regelmatig uitverkocht; de Amusetour verkoopt bewust geen combinatietickets
en verwijst voor overnachten naar losse hotels, terwijl overnachten
verplicht is; de Vuurtorenloop verwijst voor logies naar de VVV en losse
hotels. Rond de Amusetour en de Vuurtorenloop ligt het arrangement dus
open, bij de filmweekenden is het al bezet en gaat het om samenwerken.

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

### De voorbeelden van buiten (gelezen op 10 december 2026)

- **Filmweekenden van Podium Vlieland.** Het hele jaar door filmfestivals
  met een thema, als weekend en als midweek, in Zaal 1 met twee parallelle
  programma's (A en B) zodat gasten films met het eiland kunnen afwisselen.
  Het seizoen 2026 en 2027: IDFA op Vlieland (december, uitverkocht),
  Lekkere Feelgood (december en januari, uitverkocht), Door Dik en Dun
  (januari, uitverkocht), Leve de Liefde (februari, laatste plaatsen), het
  Regenboog Filmweekend (februari, bij Fortuna, laatste plaatsen) en Naar de
  Wildernis (26 tot 28 februari en midweek 3 tot 5 maart 2027, met de
  Waddenvereniging en Roots Magazine, met een gratis wadexcursie en een
  rondleiding met proeverij bij Brouwerij Fortuna). Het **filmarrangement**
  bestaat al: zeven hotels (Het Vlielandhotel, Hotelletje de Veerman,
  Badhotel Bruin, Hotel De Wadden, Hotel Zeezicht, Donia Huys, De Kluut),
  comfortabele kamer, uitgebreid ontbijt, fiets en de beste plaatsen bij de
  films, vanaf € 254 per persoon op basis van een tweepersoonskamer,
  toeslag eenpersoonskamer € 59, verlengen kan op aanvraag, 30 procent
  korting op de retour bij Rederij Doeksen via een code na betaling. De
  boeking loopt via op-Vlieland.nl en BoekingsAssistent met € 15
  boekingskosten per boeking. Voor wie elders op het eiland verblijft zijn
  er losse passe-partouts via festivals@podiumvlieland.nl. Kortom: dit is
  precies het product dat wij bedoelen, en het bestaat al met een andere
  boekingspartner. Aanhaken betekent hier een gesprek: wij als tweede
  verkoopkanaal, als partner voor het programma rond de films (eten,
  excursie, workshop), of als organisator van een eigen themaweekend dat
  hun zaal gebruikt.
- **Amusetour Vlieland**, zaterdag 25 september 2027, van 12 tot 17 uur:
  acht amuses met acht bijpassende wijnen op acht locaties (in 2026 De
  Wadden, Trattoria Oliva, Gestrand, Zeezicht, Bravoure, Island Pub, Zuiver
  en een verrassingslocatie), € 79,50 per persoon, gemiddeld een 9,5. De
  site zegt letterlijk dat overnachten noodzakelijk is omdat de laatste boot
  om 16.50 uur vertrekt, biedt dit jaar **geen combinatietickets** en noemt
  drie voorkeurshotels met losse prijzen (Zeezicht € 287 voor twee nachten,
  De Veerman € 435 voor drie nachten, Badhotel Bruin € 363 voor twee
  nachten, elk met minimumverblijf). Hier ligt het arrangement dus open: de
  gast moet toch blijven slapen en moet dat nu zelf bij elkaar zoeken.
- **Vuurtorenloop Vlieland**, zondag 18 april 2027 (Stichting Decuria
  Events, Sikkelduin 11, hetzelfde adres als Bureau Vlieland): 21,1 km
  (start 12.15 uur), 10 km (13.00 uur), 5 km (12.50 uur) en een jeugdloop,
  start en finish bij Sportcentrum Flidunen, startnummer ophalen vanaf
  10.00 uur. Inschrijven sinds 17 oktober 2026 via SV Friesland en
  inschrijven.nl met iDEAL; groepsinschrijvingen via hetzelfde formulier.
  De site heeft al een pagina **Overnachten** (verwijst naar de VVV en
  zeven losse logiesverstrekkers) en een pagina **Weekend Vlieland** met een
  opbouw vrijdag aankomen, zaterdag het eiland verkennen, zondag lopen, met
  de tip dat logiesverstrekkers de extra zondagnacht vaak voordelig
  aanbieden. De site is wervend geschreven ("Mooi zwaar!", "Zwaar in je
  benen. Mooi in je hoofd.", deelnemersquotes, aftelklok). Een arrangement
  met verblijf is er niet; de Overnachten-pagina is de logische plek voor
  een knop naar onze editie.
- **VVV Vlieland** presenteert de filmweekenden als "Eén eiland, drie dagen,
  zes films" en verwijst voor het arrangement naar Podium Vlieland.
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
3. Direct een bevestiging van de inschrijving met de factuur, zoals nu
   bij projecten: een deelfactuur met de bestaande betaalpagina met IBAN,
   kenmerk en QR-code (aanbetaling, bijvoorbeeld 30 procent; rest zes weken
   voor vertrek, of alles in één keer als de editie binnen zes weken valt).
   De bankkoppeling herkent de betaling. Een plek is definitief na
   betaling; onbetaalde inschrijvingen vervallen na vijf dagen met een
   herinnering na drie. Besluit Erwin 10 december: betalen blijft via
   factuur, er komt geen betaalprovider.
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
- Werkbank: inschrijvingen komen binnen als taak (fase 1) en worden vanaf
  fase 2 automatisch bevestigd zodra de bankkoppeling de betaling herkent;
  "minimum gehaald",
  "releasedatum nadert", "editie vol" en "onbetaald na vijf dagen" worden
  taken, geen losse mails.
- Deelnemerslijst per editie met kamerindeling, dieet, boot en fiets,
  exporteerbaar voor partners.
- Afronden: inkoopfacturen en doorbelasten zoals nu; het verschil is dat
  "doorbelasten aan de klant" hier niets doet, omdat de gasten al vooraf
  per inschrijving zijn gefactureerd. Het project toont de totale
  verkoop uit inschrijvingen naast de inkoop.

## De reispagina: wervend, maar eerlijk

De reispagina is een verkooppagina, geen informatiepagina. Zij staat op
het landingssjabloon van september, maar met een eigen opbouw die
van verlangen naar vertrouwen naar handelen loopt. Alles wat hieronder
staat is inhoud die per reis in de admin wordt ingevuld; het sjabloon is
één keer bouwwerk.

1. **Kop met belofte.** Grote foto of korte video, het thema in één zin
   met gevoel ("Drie dagen licht, wind en geduld. Fotograferen op
   Vlieland.") en direct onder de kop de feiten: datums van de eerstvolgende
   editie, aantal dagen en nachten, prijs per persoon, "nog 6 plaatsen".
   Eén knop: "Inschrijven". De Vuurtorenloop doet dit goed met "Mooi
   zwaar!" en de aftelklok; wij schrijven in de u-vorm en zonder
   uitroeptekens, maar met dezelfde directheid.
2. **Het verhaal.** Drie korte alinea's: waarom dit thema op dit eiland,
   wat de gast meemaakt, voor wie het is (en voor wie niet). De
   voorbeeldprogramma's hebben hiervoor al de velden hook, story,
   highlights, forWhom, vibe en practical; die structuur nemen we over.
3. **Het dagprogramma als tijdlijn.** Per dag een kop ("Vrijdag:
   aankomen en het licht leren kennen"), de onderdelen met tijd en een zin,
   vrije tijd als eigen regel met suggesties, en per onderdeel een foto van
   de bouwsteen. Dit is de klantportaaltijdlijn in een publieke vorm, dus
   dezelfde componenten.
4. **De begeleider.** Portret, naam, drie zinnen over wie het is en waarom
   deze persoon. Bij een reis is de begeleider het gezicht; dat is de
   uitzondering op "geen namen op de site".
5. **Wat is inbegrepen en wat niet.** Twee lijsten naast elkaar, zonder
   kleine lettertjes: logies met verzorging, maaltijden, de workshops, de
   boot als die erin zit, de fiets. Niet inbegrepen: reis naar Harlingen,
   overige maaltijden, verzekering.
6. **Logies.** Foto's en ligging van de accommodatie(s) uit de allotments,
   met kamertype en de eenpersoonstoeslag. De keuzekaart van de
   logieskeuze bestaat al; hier wordt zij een presentatie, geen keuze.
7. **De edities.** Een blok per editie: datums, prijs, status in gewone
   woorden ("open", "gegarandeerd", "laatste plaatsen", "vol, zet u op de
   wachtlijst"), met de knop. Bij één editie staat dit blok direct onder de
   kop; bij meer edities ook als tabel.
8. **Wat gasten zeggen.** Beoordelingen uit de referentiemachine na de
   eerste editie; tot die tijd de algemene beoordelingen van Bureau
   Vlieland. Geen verzonnen quotes.
9. **Praktisch en veelgestelde vragen.** Aankomst en vertrek met de boot,
   bagage, fiets, wat mee te nemen (voor fotografie: welke apparatuur), het
   minimum aantal deelnemers en wat er gebeurt als dat niet gehaald wordt,
   annuleren, alleen reizen, dieet, toegankelijkheid. FAQ-JSON-LD zoals op
   de andere pagina's.
10. **Twee uitgangen.** Onderaan "Inschrijven" en "Deze reis op een eigen
    datum met uw eigen groep", plus de verwante reizen.

Vaste regels voor de teksten: u-vorm, geen gedachtestreepjes, geen
superlatieven zonder feit ("de mooiste bioscoop van Nederland" zegt Podium
Vlieland; wij schrijven wat de gast ziet en doet), elke claim toetsbaar,
schaarste alleen als zij waar is (het aantal plaatsen komt uit de
database), en één prijs per persoon zonder "vanaf" als de prijs vaststaat.
Op mobiel blijft een smalle balk met datum, prijs en de knop in beeld.

Voor de zoekmachines krijgt elke editie gestructureerde data als Event met
een Offer (datum, prijs, beschikbaarheid), naast het Product dat de
voorbeeldprogramma's al hebben. Dat is wat Google bij evenementen toont.

## Adviezen uit de praktijk

Wat reisorganisaties en evenementenverkopers doen die hier van toepassing
zijn, en waar dit plan ze een plek geeft.

**Verkoop**

- **Garantie zichtbaar maken.** "Gegarandeerd vertrek" is het sterkste
  verkoopargument bij reizen met een minimum: zodra het minimum is gehaald
  stijgt de verkoop, omdat twijfelaars dan instappen. Toon het, en stel het
  minimum niet hoger dan nodig; liever een klein minimum met een
  bescheiden docentfee dan een hoog minimum dat zelden gehaald wordt.
- **Begin de verkoop vroeg en laat hem lang open.** Podium Vlieland
  verkoopt een halfjaar vooruit en raakt uitverkocht; de Vuurtorenloop
  opent zes maanden voor de loop. Voor een pilot in april 2027 moeten we
  dus in januari live zijn of de pilot verschuiven (besluit 13).
- **Vroegboek in plaats van korting.** Geen lagere prijs voor vroege
  boekers (dat ondermijnt de vaste prijs), wel een voordeel in natura:
  eerste keus kamer, een extra workshop, een boek. Past bij de regel geen
  tarieven op de site die er nu niet staan.
- **Wachtlijst altijd aan.** Een volle editie met een wachtlijst is de
  beste reden om een tweede editie te plannen; de wachtlijst is dan de
  eerste mailing.
- **Verlengen verkopen.** Podium Vlieland en de Vuurtorenloop wijzen beide
  op eerder komen of langer blijven. Een extra nacht uit het allotment als
  optie bij de inschrijving is de makkelijkste extra omzet; partners
  verkopen de zondagnacht graag.
- **De boot als onderdeel van de belofte.** Podium regelt 30 procent
  korting bij Rederij Doeksen met een code na betaling. Wij hebben de boot
  al als ticketonderdeel; voor reizen is "de boot zit erin" een
  argument dat de concurrentie niet heeft. Ga het gesprek met Doeksen aan
  over een groepstarief voor edities.
- **Herhaling inbouwen.** Een reis met edities is een jaarlijkse afspraak:
  dezelfde week, dezelfde naam. Gasten van dit jaar krijgen eerst het
  bericht voor volgend jaar, met voorrang op de inschrijving.
- **Samen verkopen met de inhoud.** Bij aanhaken is het kanaal van de
  partner (nieuwsbrief van Podium Vlieland, deelnemersmail van de
  Vuurtorenloop, de Overnachten-pagina van vuurtorenloop.nl) meer waard
  dan onze eigen site. Zet de knop daar.

**Prijs en voorwaarden**

- **Prijs per persoon op een tweepersoonskamer met toeslag voor alleen**
  is de marktstandaard (Podium: € 254 en € 59). Alleenreizenden zijn bij
  themaweekenden een grote groep; biedt "kamer delen met een andere
  deelnemer" aan als optie zonder toeslag, met een vraag over voorkeur.
- **Aanbetaling en restant** met vaste momenten (bij inschrijving en zes
  weken voor vertrek) en de annuleringsstaffel die daarop aansluit; adviseer
  een annuleringsverzekering in de bevestiging. Bij inschrijving binnen zes
  weken alles in één keer.
- **Boekingskosten niet apart.** Podium rekent € 15 per boeking; wij
  verwerken onze kosten in de marge. Eén prijs, geen verrassingen aan het
  eind, dat past bij "één factuur".
- **Pakketreisregels serieus nemen** (zie het hoofdstuk hierboven): de
  informatie vooraf (het standaardinformatieformulier), de garantie en de
  rechten bij wijziging. Een jurist een halve dag laten meekijken is
  goedkoper dan één geschil.

**Capaciteit en partners**

- **Allotment klein beginnen, met optie.** Vraag partners om een klein vast
  blok (bijvoorbeeld zes kamers) plus een optie op meer tot de
  releasedatum. Partners zeggen daar sneller ja op dan op een groot blok,
  en bij succes groeit het.
- **Releasedatum en besluitdatum op dezelfde dag**, vier tot zes weken voor
  aankomst. Op die dag weet je of de editie doorgaat, welke kamers terug
  gaan en wat de definitieve kamerlijst is.
- **Eén kamerlijst, één keer.** Partners willen op de releasedatum één
  lijst met namen, kamers, aankomst en vertrek, dieet, en daarna alleen
  wijzigingen. Dat is de export in fase 1 en het portaalscherm in fase 2.
- **Docentverhouding.** Bij workshops bepaalt de begeleider de echte
  capaciteit (fotografie: acht tot twaalf per docent). Zet dat op de
  bouwsteen als `max_people`, dan rekent de capaciteit van de editie het
  mee.
- **Plan B voor het weer.** Elke buitenreis heeft een binnenalternatief
  per dag (een zaal, een nabespreking, een museum). Zet het in het
  draaiboek, niet op de site.

**Gastreis en communicatie**

- **Vaste berichtenreeks per inschrijving:** bevestiging met factuur,
  betaald, "uw reis gaat door", praktische informatie drie weken vooraf
  (boot, bagage, wat mee te nemen, deelnemerslijst met voornamen),
  herinnering de dag voor vertrek, welkom na afloop met de beoordeling en
  de foto's. De bestaande notificatie-inventaris en de dagelijkse
  samenvatting voorkomen dat dit losse mails worden.
- **Groepsgevoel vóór de reis.** De deelnemersweergave en de
  WhatsApp-broadcast bestaan al; een korte voorstelronde per mail of een
  groepsapp vanaf twee weken vooraf verhoogt de opkomst en de sfeer.
- **Foto's en recht.** Vraag bij inschrijving toestemming voor foto's van
  de reis op de site; bij een fotografieweekend ook de afspraak over het
  tonen van werk van deelnemers.
- **Dieet en bijzonderheden** gaan naar partners via de kamerlijst en de
  praktische info, zoals nu bij groepen.
- **Beoordelingen oogsten** met de bestaande beoordelingspagina drie dagen
  na afloop; de reispagina toont ze bij de volgende editie.

**Meten**

- Per editie: bezoekers van de reispagina, gestarte en afgeronde
  inschrijvingen, tijd tot betaling, bezetting tegen minimum en maximum,
  wachtlijst, annuleringen, omzet en marge tegen de begroting bij minimum
  en maximum. Eén overzicht in de admin, geen apart dashboard.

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
4. Eerst verkopen met wat er is (factuur met betaalpagina en QR,
   handmatige toezegging van allotments), daarna automatiseren wat vaak
   voorkomt. Geen betaalprovider (besluit Erwin, 10 december).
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
- Reispagina op het wervende sjabloon hieronder, met minimaal zes goede
  foto's en een begeleidersportret per reis als inhoudelijke voorwaarde.
- Meten: inschrijvingen, betaalde inschrijvingen, bezetting per editie,
  tijd tot betaling.

### Fase 2: partners en volume (circa 4 dagen)

- Partnerportaal: allotmentverzoek ontvangen, toezeggen of aanpassen,
  verkochte kamers zien, kamerlijst met namen op de releasedatum.
  Herinnering als het verzoek na zeven dagen open staat.
- Automatische bevestiging zodra de bankkoppeling de betaling van de
  deelfactuur herkent; geen taak meer per inschrijving.
- Automatische statussen en taken: minimum gehaald ("uw reis gaat door"),
  besluitdatum zonder minimum (taak voor jou), releasedatum
  (kamers vrijgeven, partner informeren), vol en wachtlijst, onbetaald na
  vijf dagen (herinnering en vervallen).
- Portaal per inschrijving: programma, kamer, opties, facturen, gegevens
  wijzigen, annuleren volgens de regels.
- Opties met voorraad: extra nacht uit het allotment, boot en fiets als
  bestaande ticketonderdelen.

### Fase 3: aanhaken en op maat (circa 2 dagen)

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

De Amusetour van 25 september 2027 is de tweede editie van hetzelfde type
en vraagt dan geen nieuw bouwwerk. Zij is ook een goede kandidaat voor de
eerste editie als januari te krap blijkt (besluit 13): overnachten is daar
verplicht, de organisatie biedt zelf geen combinatie, en de verkoop kan in
het voorjaar open.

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
5. **Betaling.** Besloten (Erwin, 10 december): via factuur zoals nu,
   geen betaalprovider. Open blijft het schema: aanbetaling van 30 procent
   bij inschrijving en de rest zes weken voor vertrek (voorstel), of alles
   in één keer?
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
12. **Rol bij de filmweekenden.** Podium Vlieland verkoopt zijn arrangement
    al via op-Vlieland.nl en BoekingsAssistent. Willen wij tweede
    verkoopkanaal zijn, het programma rond de films leveren, of een eigen
    themaweekend in hun zaal organiseren? Dit bepaalt het gesprek met hen.
13. **Startpunt van de verkoop.** De Vuurtorenloop verkoopt startbewijzen
    al sinds 17 oktober. Een arrangement dat half januari opengaat komt
    laat; kunnen we voor de pilot in januari live zijn, of kiezen we de
    Amusetour van 25 september 2027 als eerste editie en de Vuurtorenloop
    van 2028 als tweede?

## Wat dit plan bewust niet doet

- Geen betaalprovider; betalen gaat via factuur en de bestaande
  betaalpagina (besluit Erwin, 10 december).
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
