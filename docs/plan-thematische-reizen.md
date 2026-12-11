# Plan: evenementen, tickets en arrangementen voor losse gasten

Status: besluiten genomen door Erwin op 10 december 2026 (zie "Besluiten"
achterin); klaar om fase 1 in te plannen. Nog niets gebouwd. Kern van de
besluiten: we bouwen eerst alleen model A (Bureau Vlieland verkoopt), de
vergoeding is commissie zoals bij alles, allotments tegen de commerciële
kamerprijs met commissie achteraf, de Doeksen-code is optioneel, namen pas
een week vooraf, een minimum aantal deelnemers is altijd invulbaar (ook 0),
en juridisch proberen we het niet als reis aan te vliegen zodat Bureau
Vlieland geen reisorganisator wordt. Podium Vlieland en de
Amusetour-opvolger worden gepland na oplevering voor de eigen evenementen.
Versie 1 van dezelfde dag ging over "thematische reizen met inschrijving".
Erwin heeft het doel daarna scherper gezet, en dat verandert het concept:

- Het moet de **huidige verkoopsoftware van de filmarrangementen van
  Podium Vlieland vervangen** (nu op-Vlieland.nl en BoekingsAssistent), niet
  ernaast gaan staan.
- De **Amusetour gaat waarschijnlijk onder een andere naam door**, met de
  ticketing en de arrangementen in eigen hand. Er moeten dus **losse tickets**
  verkocht kunnen worden, met **meerdere ticketsoorten en prijzen**,
  **upsells**, en **hotelkamers uit een allotment** die bij een ticket
  aangeboden worden.
- **De boot zit niet in het pakket.** Dat zou heel veel losse boekingen
  betekenen. Rederij Doeksen geeft kortingscodes uit voor evenementen, zodat
  gasten zelf boeken; wij sturen de code mee na betaling.
- **Betalen: factuur én Mollie.** Eerder op 10 december was het besluit
  "via factuur, geen betaalprovider"; na het advies hieronder heeft Erwin
  besloten Mollie erbij te bouwen. De factuur blijft de basis, Mollie
  (iDEAL) wordt een tweede manier om die factuur te voldoen, in fase 1.

De oorspronkelijke vraag blijft staan: thematische reizen (fotografieweekend,
verzorging, logies, workshops, vrije tijd) uit de bouwstenen of op maat, en
arrangementen met deelname plus verblijf rond de Vuurtorenloop. Die passen in
hetzelfde model als een evenement met één ticketsoort die logies bevat.

Schrijfregels zoals in de andere plannen: u-vorm op de site, geen
gedachtestreepjes, geen partnernamen op de publieke site behalve waar dat
al zo is (bij een arrangement is het hotel wel zichtbaar, want de gast kiest
het), geen tarieven op de site die er nu niet staan.

## Samenvatting

Wat we bouwen is een **evenementen- en ticketmodule** op het bestaande
fundament. Een organisator (Bureau Vlieland zelf, Podium Vlieland, de
opvolger van de Amusetour) zet een evenement met edities online. Per editie
zijn er ticketsoorten met een prijs en een capaciteit, opties als upsell,
kortingscodes, en hotelkamers uit allotments van logiespartners. Een gast
bestelt in één keer tickets, eventueel een kamer en opties, krijgt na
betaling e-tickets met QR-code en de bootkortingscode, en kan later zijn
bestelling in een eigen portaal bekijken. Een arrangement is in dit model
niets anders dan een ticketsoort waar een kamer bij hoort.

Onder elke editie hangt een gewoon project, zodat partners, Werkbank,
inkoopfacturen en commissies werken zoals nu. Nieuw zijn: capaciteit die
echt blokkeert, een bestelling met meer kopers per editie, allotments, een
e-ticket, een kassa voor consumenten en een afrekening per organisator.

Volgorde (besluit Erwin): eerst alleen model A, waarin Bureau Vlieland de
verkoper is, voor de eigen evenementen (de Amusetour-opvolger, het
fotografieweekend, het Vuurtorenloopweekend). De kern van de module
(tickets, bestelling, betaling met Mollie, e-ticket) komt eerst, logies en
allotments direct daarna. De organisatorlaag voor Podium Vlieland (model B)
wordt pas gepland na oplevering voor de eigen evenementen; het plan
beschrijft haar wel, zodat fase 1 en 2 er niets onmogelijk voor maken.
Podium draait per seizoen zes tot acht festivals met samen vijftien tot
twintig weekenden en midweken, zeven hotels en honderden boekingen, en
verkoopt vanaf de zomer voor het seizoen dat in december begint; dat is
de maat waar het model op gebouwd wordt. Samen circa 20 bouwdagen in vier
fasen, waarvan de eerste twee nu worden ingepland.

## Wat er nu is (inventaris 10 december 2026)

- **Eén groep per project.** `program_requests` heeft één klant, één
  `number_of_people` en `selected_dates`. Onderdelen zijn kopieën van
  bouwstenen met dag, tijd, prijs, partnerafhandeling en factuurroute.
  `program_participants` zijn de deelnemers van die ene groep.
- **Geen tickets, geen capaciteit die blokkeert, geen allotment, geen
  kassa.** "Tickets" in de code zijn boot- en fietsboekingen die het bureau
  voor een groep maakt (`src/lib/ticketItems.ts`, `/admin/tickets`).
  Capaciteit op bouwstenen en beschikbaarheid uit sluitingen en de
  MAP-agenda waarschuwen alleen.
- **Voorbeeldprogramma's** (`program_templates`) zijn vaste meerdaagse
  programma's met `duration_days`, `indicative_price_pp`, verhaaltekst en
  Product-JSON-LD; ze leiden naar de wizard of het aanvraagformulier.
- **Logies gaat per losse offerte**: uitvraag per mail, offerte van de
  partner in het portaal met kamerindeling uit `partner_room_types`
  (`price_per_night`), verzorging, extra's uit `partner_extra_presets`,
  geldigheid; de klant kiest en tekent. Geen voorraad, geen releasedatum.
- **Betalen gaat per bankoverschrijving** op een bureaufactuur
  (`bureau_invoices`: deelfactuur, eindfactuur, credit), met de betaalpagina
  `/betalen/:invoiceId` met IBAN, kenmerk en EPC-QR-code, en automatische
  koppeling van bankafschriften (`parse-bank-statement`,
  `match-bank-lines`). Geen betaalprovider. QR-codes en PDF's kunnen al:
  `qrcode` en `jspdf` zitten in de factuur-PDF (`src/lib/invoicePdfRenderer.ts`).
- **MAP (Mijnactiviteitenplanner)** is de enige stroom waarin een losse
  gast op een datum een plek koopt en direct betaalt, bij de aanbieder.
- **Commissies en partnerafspraken**: vanaf 1 januari 2027 20 procent
  activiteiten, 15 procent logies, 8 procent eten en drinken, met
  afspraken die partners in het portaal accepteren. Organisatiefee per
  groepsgrootte, bevroren per project.
- **Kortingscodes** bestaan alleen als veld dat naar MAP wordt doorgegeven
  bij direct boeken (`map-book`), niet als eigen begrip.
- **De agendapagina** `/evenementen` is handgeschreven (Amusetour 26
  september 2026, Vuurtorenloop 18 april 2027) en verwijst naar het
  aanvraagformulier en naar externe sites.
- **Voorwaarden**: "Algemene Voorwaarden groepsuitjes en arrangementen",
  één opdrachtgever, reisbureauregeling, betaling per bank.

### Wat de huidige verkoop van de voorbeelden doet (gelezen op 10 december 2026)

- **Filmarrangementen van Podium Vlieland.** Zes tot acht festivals per
  seizoen met een thema, elk één tot drie weekenden en soms een midweek, in
  Zaal 1 met twee parallelle programma's (A en B). Seizoen 2026 en 2027:
  IDFA op Vlieland (uitverkocht), Lekkere Feelgood (uitverkocht), Door Dik
  en Dun (uitverkocht), Leve de Liefde (laatste plaatsen), het Regenboog
  Filmweekend bij Fortuna (laatste plaatsen), Naar de Wildernis (26 tot 28
  februari en 3 tot 5 maart 2027, met de Waddenvereniging en Roots
  Magazine, gratis wadexcursie, rondleiding met proeverij bij Brouwerij
  Fortuna gratis voor leden van de Waddenvereniging, anders € 17,50). Het
  arrangement: zeven hotels (Het Vlielandhotel, Hotelletje de Veerman,
  Badhotel Bruin, Hotel De Wadden, Hotel Zeezicht, Donia Huys, De Kluut
  zonder ontbijt), kamer, uitgebreid ontbijt, fiets, de beste plaatsen,
  vanaf € 254 per persoon op een tweepersoonskamer, toeslag eenpersoonskamer
  € 59, verlengen op aanvraag met afwijkende prijzen voor weekend en
  midweek, 30 procent korting op de retour bij Rederij Doeksen via een code
  na betaling, € 15 boekingskosten per boeking, boeking via op-Vlieland.nl
  en BoekingsAssistent. Losse passe-partouts voor wie elders verblijft gaan
  per mail via festivals@podiumvlieland.nl. Het volledige filmprogramma is
  alleen zichtbaar voor Sleutelhouders (hun ledenprogramma).
  **Wat de vervanging dus minimaal moet kunnen:** veel edities per seizoen,
  arrangement met hotelkeuze uit zeven hotels met verschillende prijzen,
  eenpersoonstoeslag, losse passe-partouts op dezelfde zaalcapaciteit,
  programmakeuze A of B, verlengen, een lidnummer als kortingscode voor een
  gratis optie, bootkortingscode na betaling, en bevestigingen in naam van
  Podium Vlieland.
- **Amusetour Vlieland**, zaterdag 25 september 2027, 12 tot 17 uur: acht
  amuses met acht wijnen op acht locaties (in 2026 De Wadden, Trattoria
  Oliva, Gestrand, Zeezicht, Bravoure, Island Pub, Zuiver en een
  verrassingslocatie), € 79,50 per persoon. Overnachten is noodzakelijk
  (laatste boot 16.50 uur); de organisatie biedt geen combinatietickets en
  noemt drie hotels met losse prijzen en minimumverblijf. Deelnemers lopen
  of fietsen in groepen langs de locaties, dus de capaciteit zit per
  starttijd of route.
  **Wat de opvolger dus moet kunnen:** losse tickets in meer soorten
  (starttijd of route, volwassene, eventueel zonder wijn), capaciteit per
  soort, upsells (fiets, extra proeverij, diner, ontbijt), kamers uit een
  allotment als optie bij het ticket, en een deelnemerslijst per locatie.
- **Vuurtorenloop Vlieland**, zondag 18 april 2027 (Stichting Decuria
  Events, Sikkelduin 11): inschrijven sinds 17 oktober 2026 via SV
  Friesland en inschrijven.nl met iDEAL; pagina's Overnachten (verwijst naar
  de VVV en zeven losse logiesverstrekkers) en Weekend Vlieland (vrijdag
  aankomen, zaterdag eiland, zondag lopen; extra zondagnacht vaak
  voordelig). Het startbewijs blijft daar; wij verkopen het arrangement met
  verblijf en verwijzen voor het startbewijs, of nemen op termijn ook de
  inschrijving over. Een knop op hun Overnachten-pagina is het kanaal.

## Het concept

### Begrippen

1. **Organisator.** Wie het evenement organiseert en in wiens naam de gast
   bevestigingen en tickets krijgt: Bureau Vlieland, Podium Vlieland, de
   opvolger van de Amusetour, later anderen. Naam, logo, afzender,
   antwoordadres, eigen voorwaarden, en de keuze wie op de factuur staat
   (zie "Wie verkoopt"). Een organisator is gekoppeld aan een partner voor
   de afrekening.
2. **Evenement.** Het product zonder datum: titel, thema, verhaal, soort
   (festival, culinair, sportief, reis of workshop), organisator,
   afbeeldingen, veelgestelde vragen, publicatiestatus. Voorbeeld:
   "Filmfestival Naar de Wildernis", "Fotografieweekend Vlieland".
3. **Editie.** Het evenement op datums: één dag (Amusetour) of meer dagen
   (weekend, midweek), verkoop open en sluit, status (concept, open,
   laatste plaatsen, vol, gesloten, afgelast), programma per dag uit
   bouwstenen of als vrij schema (het filmprogramma A en B), minimum om
   door te gaan en besluitdatum als dat van toepassing is, en de
   bootkortingscode van Doeksen met de tekst erbij. Onder elke editie hangt
   een project (`program_requests`, herkomst `evenement`) voor de
   uitvoering.
4. **Capaciteitspool.** Een telbaar iets waar ticketsoorten uit putten:
   "plaatsen in Zaal 1" voor een filmweekend (arrangement én passe-partout
   trekken eruit), "startgroep 12.00 uur" voor de Amusetour, "plaatsen bij
   de docent" voor een workshop. Een editie heeft één of meer pools; een
   ticketsoort wijst er één aan. Dit is wat echt blokkeert.
5. **Ticketsoort.** Per editie: naam, omschrijving, prijs inclusief btw,
   btw-tarief, pool, eigen maximum (optioneel), verkoopvenster, minimum
   en maximum per bestelling, zichtbaarheid (openbaar of alleen met code),
   volgorde, en de vlag **bevat logies** met het aantal nachten en de
   standaard aankomst en vertrek. Voorbeelden: "Filmarrangement weekend"
   (bevat logies, twee nachten), "Passe-partout weekend" (zonder logies),
   "Amusetour 12.00 uur", "Amusetour 12.30 uur", "Jeugd", "Begeleider".
   Een ticketsoort met logies is een arrangement.
6. **Allotment.** Per editie per logiespartner per kamertype: aantal
   kamers, verkocht, prijs per kamer per nacht (inkoop) en de **bijdrage
   per persoon aan de arrangementsprijs** (zodat "vanaf € 254" per hotel
   kan verschillen), verzorging, eenpersoonstoeslag, releasedatum,
   status (uitgevraagd, toegezegd, aangepast, geweigerd, vrijgegeven,
   afgerekend). De prijs is de gewone commerciële kamerprijs van het hotel;
   wij factureren de logiescommissie achteraf zoals nu (besluit 7), geen
   netto-inkoop. Bij een arrangement
   kiest de gast het hotel en het kamertype uit de allotments; bij een los
   ticket is een kamer een optionele regel in dezelfde bestelling.
   Verlengen (extra nacht) komt uit hetzelfde allotment met een eigen
   prijs per nacht.
7. **Optie (upsell).** Per editie: naam, prijs, btw, per persoon of per
   bestelling, eigen pool (optioneel, bijvoorbeeld twintig plaatsen in de
   proeverij), gekoppelde bouwsteen (fiets, wadexcursie, proeverij,
   diner), moment (dag en tijd) en of de optie alleen met een code
   beschikbaar is (gratis proeverij voor leden van de Waddenvereniging).
   Een optie met bouwsteen wordt automatisch een onderdeel in het project
   met het verkochte aantal, zodat de aanbieder hem in de Werkbank ziet.
8. **Kortingscode.** Per editie of evenement: code, soort (percentage,
   bedrag, ticketsoort zichtbaar maken, optie gratis), geldig voor welke
   ticketsoorten en opties, maximum aantal keer, geldigheidsperiode. De
   Doeksen-code is iets anders: die is uitgaand en staat op de editie.
9. **Bestelling.** Eén koper (naam, e-mail, telefoon, adres voor de
   factuur), regels (ticketsoort × aantal, kamer uit allotment met
   kamertype en nachten, opties), deelnemers met naam per ticket,
   dieet en bijzonderheden, akkoord voorwaarden van de organisator én van
   Bureau Vlieland met naam als handtekening, totaal, status
   (gereserveerd, wacht op betaling, betaald, geannuleerd, terugbetaald),
   portaaltoken. Nummer `BE-JJMM-NNNN`. Een bestelling reserveert haar
   plaatsen en kamers tijdens het afrekenen (vijftien minuten) en daarna
   tot de betaaltermijn verloopt.
10. **Ticket.** Eén regel per persoon per ticketsoort met een QR-code,
    naam, status (geldig, gebruikt, geannuleerd), als PDF in de
    bevestiging en in het portaal. Scannen gebeurt met een eenvoudige
    pagina op de telefoon van de organisator (fase 4).

### Hoe het voor de gast werkt

1. **Evenementpagina** met de edities, per editie de ticketsoorten met
   prijs en plaatsen in gewone woorden ("open", "laatste plaatsen", "vol").
   Bij een arrangement staan de hotels met foto, ligging en prijs per
   persoon; bij een los ticket staat "verblijf erbij regelen?" met dezelfde
   hotels als optie.
2. **Afrekenen in drie stappen:** tickets en aantallen (en bij ticket met
   verblijf hotel en kamertype, eenpersoonskamer of delen), opties en
   kortingscode, gegevens en akkoord. Alles op één scherm per stap,
   totaalbedrag altijd zichtbaar met de prijs per regel (ticket, verblijf,
   opties apart, zie "Juridisch"), geen boekingskosten als aparte regel.
3. **Betalen.** Zie het hoofdstuk hierna; de gast ziet in elk geval direct
   een bevestiging van de bestelling met wat en hoeveel.
4. **Na betaling:** de bevestiging in naam van de organisator met de
   e-tickets (PDF met QR-code), de kamerbevestiging met het hotel en de
   aankomst- en vertrekdatum, de Doeksen-kortingscode met uitleg hoe de boot
   zelf geboekt wordt, en de link naar het portaal.
5. **Portaal per bestelling:** tickets opnieuw downloaden, namen van
   deelnemers wijzigen, dieet, opties bijbestellen zolang de verkoop open
   is, annuleren volgens de voorwaarden van de organisator, facturen, en
   het programma van de editie (het dagprogramma uit het project, zoals de
   deelnemersweergave nu).
6. **Vooraf:** praktische informatie een week voor de editie; **na afloop:**
   de beoordelingsuitnodiging in naam van de organisator.

### Hoe het voor de organisator werkt

- Podium Vlieland en de opvolger van de Amusetour krijgen een inlog in het
  bestaande partnerportaal met een extra onderdeel **Evenementen**: hun
  evenementen en edities, ticketsoorten, opties en codes beheren, de
  verkoop volgen, de deelnemerslijst en de kamerlijst, de scanpagina, en de
  afrekening. Bureau Vlieland ziet alles in de admin en kan voor hen
  inrichten (in fase 1 richt Bureau Vlieland alles in; het organisatorscherm
  komt in fase 3).
- De gast ziet de organisator: pagina en mails dragen naam en logo van de
  organisator, met "verkoop via Bureau Vlieland" eronder. Een eigen
  domein of een insluiting op podiumvlieland.nl is een optie in fase 3
  (`evenementen.bureauvlieland.nl/podium-vlieland/...` of een iframe-vrije
  link met hun huisstijlkleur).
- Het filmprogramma A en B is een vrij schema per editie met per dag de
  tijden en de titels, en kan tot een datum verborgen blijven ("programma
  volgt").

### Hoe het voor de logiespartner werkt

- Een allotmentverzoek per editie (of per reeks edities: Podium vraagt
  dezelfde zeven hotels voor het hele seizoen) in het portaal: gevraagd
  aantal per kamertype, prijs, verzorging, releasedatum. Toezeggen,
  aanpassen of weigeren. Herinnering na zeven dagen.
- De verkoopstand per allotment is zichtbaar; op de releasedatum gaan
  niet-verkochte kamers terug en krijgt de partner de definitieve
  kamerlijst (namen, kamertype, aankomst, vertrek, verzorging, dieet).
  Daarna alleen wijzigingen.
- Factuur en commissie zoals nu via het project; de kamerregels van de
  bestellingen zijn de verkoopkant.

### Hoe het voor jou werkt

- Evenement en edities inrichten, bouwstenen koppelen, pools en
  ticketsoorten, opties, codes, de Doeksen-code. Een editie kopiëren naar
  nieuwe datums (Podium: één festival, drie weekenden).
- Allotments uitvragen in bulk voor een reeks edities.
- Werkbank: alleen uitzonderingen worden taken (onbetaald na de termijn,
  minimum niet gehaald op de besluitdatum, releasedatum, allotmentverzoek
  open, annulering met terugbetaling). Verkoop zelf loopt zonder jou.
- Per editie: verkoop tegen capaciteit, omzet en marge, deelnemerslijst
  (per ticketsoort, per locatie of starttijd, per hotel), export.
- Afronden: inkoopfacturen en commissies zoals nu; een **afrekening per
  organisator** per editie of per maand: verkochte tickets en opties,
  ingehouden vergoeding, uit te betalen bedrag, als creditfactuur of
  overzicht.

### Wie verkoopt, en aan wie

Dit is de belangrijkste keuze van dit plan, want zij bepaalt facturen, btw,
voorwaarden en de pakketreisvraag.

- **Model A: Bureau Vlieland verkoopt.** De gast koopt bij Bureau Vlieland;
  de factuur komt van ons; wij betalen Podium Vlieland voor de filmplaatsen
  en de hotels voor de kamers, en houden een vergoeding in. Dat past op de
  bestaande facturen, bankkoppeling en commissie-engine. Nadeel: wij zijn
  de reisorganisator van elk arrangement (pakketreis, garantie, btw op de
  marge) en de gast ziet twee namen.
- **Model B: de organisator verkoopt, wij leveren de kassa.** De gast
  koopt bij Podium Vlieland; de bevestiging, de tickets en de factuur
  dragen hun naam; het geld komt binnen op een rekening van de organisator
  of op de onze als tussenrekening met een afrekening. Wij rekenen een
  vergoeding per bestelling of per ticket. Dit is wat BoekingsAssistent
  vandaag voor hen is. Nadeel: facturen in een andere naam vraagt een
  afzender per organisator in de factuurmodule en een gescheiden
  boekhouding; de pakketreisvraag ligt dan bij de organisator.

Besluit Erwin (10 december): **we ontwikkelen eerst alleen model A.**
Voor Podium Vlieland vermoedt hij model B, maar dat is nog niet bekend en
wordt pas na oplevering voor de eigen evenementen besproken. De
Amusetour-opvolger loopt waarschijnlijk gewoon via Bureau Vlieland, dus
model A. Het model blijft wel instelbaar per organisator, zodat model B
later zonder herbouw kan.

**Vergoeding** (besluit 3): commissie, net als al het andere. Een
percentage over de ticket- en optieomzet van de organisator, vastgelegd op
de organisator en gefactureerd via de bestaande commissiefacturen; bij
Bureau Vlieland als organisator is er geen vergoeding, de marge zit in de
prijs. Logiescommissie over de kamers zoals nu.

**Juridisch** (besluit 11): we proberen het niet als reis aan te vliegen,
zodat Bureau Vlieland geen reisorganisator wordt. Dat heeft gevolgen voor
het ontwerp, zie "Juridisch en fiscaal".

### Betalen

Besluit Erwin, 10 december: de factuur blijft de basis, en Mollie komt
erbij voor directe betaling. Zo werkt het:

- Elke bestelling maakt direct een factuur (`bureau_invoices`, type
  deelfactuur of volledig, gekoppeld aan de bestelling). Die factuur is
  het ene ding dat betaald moet worden; hoe, maakt voor de boekhouding
  niet uit.
- **Mollie** is de eerste knop op de bevestigingspagina: iDEAL, en als
  Mollie ze aan heeft staan ook creditcard, Bancontact en Apple Pay. Na
  een geslaagde betaling meldt Mollie zich bij onze webhook; de factuur
  wordt op betaald gezet, de bestelling wordt definitief en de tickets en
  de bootcode gaan direct de deur uit. Dat is de weg voor losse tickets en
  voor de meeste arrangementen.
- **Overschrijving** blijft als tweede knop met de bestaande betaalpagina
  (IBAN, kenmerk, QR-code); de bankkoppeling herkent de betaling. Dat is
  de weg voor groepen, bedrijven en gasten die geen iDEAL willen, en
  standaard bij bedragen boven een in te stellen grens (voorstel € 1.000).
- Een bestelling houdt haar plaatsen vijftien minuten vast tijdens het
  afrekenen. Kiest de gast overschrijving, dan blijft de reservering
  staan tot de betaaltermijn (twee dagen) verloopt, met een herinnering na
  één dag. Bij Mollie is de plek na de betaling binnen seconden definitief
  of na vijftien minuten weer vrij.
- Terugbetalen bij annulering of afgelasting gaat bij een Mollie-betaling
  via de terugbetaalfunctie van Mollie vanuit de admin (geheel of
  gedeeltelijk, met de staffel); bij een overschrijving blijft het een
  handmatige overboeking met een creditfactuur, zoals nu.
- Kosten: Mollie rekent geen vaste kosten en per iDEAL-transactie een
  bedrag van rond € 0,29 exclusief btw; die kosten zitten in de
  vergoeding, niet als regel bij de gast.

**Mollie en het verkoopmodel.** Bij model A (Bureau Vlieland verkoopt)
komt het geld op het Mollie-account van Bureau Vlieland en rekenen wij af
met organisator en hotels zoals in "Hoe het voor jou werkt". Bij model B
(de organisator verkoopt) zijn er twee mogelijkheden, te kiezen in fase 3:
de organisator koppelt zijn eigen Mollie-account (Mollie Connect, de
organisator logt één keer in bij Mollie en geeft ons toestemming) zodat het
geld direct bij hem binnenkomt en wij per betaling onze vergoeding als
"application fee" inhouden, of alles komt bij ons binnen en de afrekening
betaalt uit. De eerste is schoner voor de boekhouding en voor de
pakketreisvraag; de tweede is sneller gebouwd. Voor fase 1 is alleen het
account van Bureau Vlieland nodig.

**Wat er technisch komt.** Een edge function die bij Mollie een betaling
aanmaakt met het factuurbedrag, de omschrijving (bestelnummer en editie)
en de terugkeer-URL, en de gast doorstuurt; een webhook-functie die bij
elke statusmelding van Mollie de betaling ophaalt en de factuur en de
bestelling bijwerkt (betaald, mislukt, verlopen, geannuleerd, terugbetaald);
een tabel `betalingen` met provider, Mollie-id, bedrag, status, methode en
tijdstippen, zodat elke betaling herleidbaar is en de webhook meer dan één
keer mag binnenkomen zonder dubbel werk; een terugbetaalfunctie; en een
dagelijkse controle die open Mollie-betalingen naloopt voor het geval een
webhook is gemist. De Mollie-sleutels staan als secret bij de edge
functions, met een testsleutel voor previews. De terugkeer-URL toont de
stand van de bestelling, niet de betaalstatus van Mollie zelf, zodat een
gast die terugkomt vóór de webhook een nette "wij verwerken uw betaling"
ziet.

### De boot

Niet in het pakket. Per editie kan een kortingscode van Rederij Doeksen
worden ingevuld, met de tekst ("30 procent korting op uw retour, boek zelf
op doeksen.nl met deze code na betaling") in de bevestigingsmail en het
portaal. De code is optioneel (besluit 8): geeft Doeksen voor een editie
geen code, dan staat er alleen de verwijzing naar doeksen.nl met de tip om
de boot op tijd te boeken. Het kan één code per editie zijn of een lijst
unieke codes die één voor één worden uitgegeven; beide ondersteund. Geen
boeking door ons. De vraag "met welke boot komt u?" is een optioneel veld
dat per editie aan of uit kan.

### Reizen en arrangementen zonder evenement

Het fotografieweekend en het Vuurtorenloopweekend zijn in dit model een
evenement van organisator Bureau Vlieland met één editie per keer, één
ticketsoort "Arrangement" die logies bevat, de docent of gids als
bouwsteen in het programma, een pool "plaatsen bij de docent" van
bijvoorbeeld twaalf, een minimum om door te gaan met besluitdatum, en
opties (extra nacht, fiets, workshop). Het minimum is op elke editie
invulbaar, ook 0 (besluit 12); bij 0 is er geen besluitdatum en gaat de
editie altijd door. Er is dus geen apart "reis"-begrip nodig. "Deze reis op een eigen datum met uw eigen groep" blijft een knop
naar `/programma-op-maat?evenement=` voor privé-edities. Alles uit versie 1
over begeleider, verhaal, dagprogramma als tijdlijn en "gegarandeerd
vertrek" geldt onverkort voor dit type.

## De evenementpagina: wervend, maar eerlijk

De pagina is een verkooppagina. Zij staat op het landingssjabloon van
september met een eigen opbouw die van verlangen naar vertrouwen naar
handelen loopt. Alle inhoud komt per evenement uit de admin; het sjabloon
is één keer bouwwerk, en draagt naam, logo en kleur van de organisator.

1. **Kop met belofte.** Grote foto of korte video, het thema in één zin met
   gevoel, direct eronder de feiten: eerstvolgende editie, prijs
   per persoon, "nog 6 plaatsen", één knop "Tickets" of "Inschrijven". De
   Vuurtorenloop doet dit goed ("Mooi zwaar!", aftelklok); wij in de u-vorm,
   zonder uitroeptekens, met dezelfde directheid.
2. **Het verhaal.** Drie korte alinea's: waarom dit op dit eiland, wat de
   gast meemaakt, voor wie het is en voor wie niet. De velden hook, story,
   highlights, forWhom, vibe en practical van de voorbeeldprogramma's.
3. **Het programma als tijdlijn.** Per dag een kop, de onderdelen met tijd
   en een zin, vrije tijd als eigen regel met suggesties, foto per
   onderdeel. Bij Podium: de filmblokken A en B naast elkaar, titels
   zichtbaar of "programma volgt".
4. **Het gezicht.** Begeleider of gastheer met portret en drie zinnen; bij
   Podium de zaal en de programmeur.
5. **Wat is inbegrepen en wat niet.** Twee lijsten naast elkaar, zonder
   kleine lettertjes. De boot staat bij "niet inbegrepen, wel 30 procent
   korting met onze code".
6. **De hotels** (bij arrangementen): kaart per hotel met foto's, ligging
   ("1 minuut van de boot"), kamertype, prijs per persoon en de toeslag
   alleen; de keuzekaart van de logieskeuze in publieke vorm.
7. **De edities en tickets.** Een blok per editie met de ticketsoorten,
   prijs en status in gewone woorden, en de knop. Bij een eendaags
   evenement de starttijden als keuze.
8. **Wat gasten zeggen.** Beoordelingen uit de referentiemachine; tot er
   eigen zijn, die van de organisator. Geen verzonnen quotes.
9. **Praktisch en veelgestelde vragen.** Boot en code, bagage, fiets,
   minimum en wat als het niet doorgaat, annuleren, alleen reizen, dieet,
   toegankelijkheid (de Amusetour is niet rolstoelvriendelijk en zegt dat).
   FAQ-JSON-LD.
10. **Twee uitgangen.** "Tickets" en "Dit evenement met uw eigen groep",
    plus verwante evenementen.

Teksten: u-vorm, geen gedachtestreepjes, geen superlatieven zonder feit,
schaarste alleen als zij waar is (de stand komt uit de database), één
prijs per ticketsoort zonder "vanaf" tenzij het hotel de prijs bepaalt.
Mobiel: een smalle balk met datum, prijs en knop blijft in beeld.
Zoekmachines: Event met Offers per ticketsoort (datum, prijs,
beschikbaarheid), wat Google bij evenementen toont, naast de FAQ.

## Adviezen uit de praktijk

**Ticketverkoop**

- **Eén kassa voor alles.** Ticket, kamer en opties in één bestelling en
  één betaling; de gast moet nooit twee keer afrekenen. Dat is wat de
  Amusetour vandaag niet biedt en wat de klacht "zelf bij elkaar zoeken"
  oplost.
- **Starttijden als ticketsoort** met eigen capaciteit houden de groepen
  bij een culinaire tour gelijk verdeeld; toon de eerste als "bijna vol"
  pas als het waar is.
- **Namen per ticket** pas een week vooraf (besluit 9): bij de bestelling
  volstaat de koper, een week voor de editie vraagt het portaal de namen
  met een herinnering. Dat scheelt afbrekers.
- **Wachtlijst altijd aan**, met automatische uitnodiging in volgorde
  zodra een plaats vrijvalt, geldig 24 uur.
- **Verkoop vroeg open, lang open.** Podium verkoopt een halfjaar vooruit
  en raakt uitverkocht; de Vuurtorenloop opent zes maanden voor de loop.
- **Codes voor partners van de organisator** (lidnummer Waddenvereniging,
  Sleutelhouders, Roots Magazine) als kortingscode met een ontgrendelde
  ticketsoort of gratis optie, met een teller, zodat de afrekening met die
  partner uit het systeem komt.
- **Geen boekingskosten als aparte regel.** Podium rekent nu € 15 per
  boeking; stop de vergoeding in de prijs of in de afrekening met de
  organisator. Eén bedrag, geen verrassing aan het eind.
- **Upsells na de kern.** Eerst het ticket en de kamer, daarna de opties
  met één regel waarom ("De proeverij bij Fortuna past tussen de films van
  zaterdag"). Niet meer dan vijf opties per editie zichtbaar.

**Arrangementen en allotments**

- **Prijs per persoon op een tweepersoonskamer met toeslag alleen** is de
  marktstandaard (Podium: € 254 en € 59). Alleenreizenden zijn bij
  themaweekenden talrijk; bied "kamer delen" aan zonder toeslag.
- **Allotment per seizoen uitvragen** bij Podium's hotels: één verzoek met
  alle edities, één toezegging per hotel. Klein vast blok plus optie op
  meer tot de release; partners zeggen daar sneller ja op.
- **Release- en besluitdatum op dezelfde dag**, vier tot zes weken voor
  aankomst: dan weet je of de editie doorgaat, welke kamers terug gaan en
  wat de kamerlijst is.
- **Eén kamerlijst, één keer**, daarna wijzigingen; hotels willen geen
  stroom losse mails.
- **Verlengen verkopen**: extra nachten uit hetzelfde allotment met een
  eigen prijs per nacht; Podium en de Vuurtorenloop wijzen er nu alleen op.

**Voorwaarden en geld**

- **Betaaltermijn en vasthouden**: zie "Betalen". iDEAL als eerste knop,
  overschrijving als tweede; bij overschrijving nooit langer dan twee
  dagen vasthouden.
- **Annuleringsstaffel van de organisator** op de ticketsoort; tickets
  meestal niet restitueerbaar maar overdraagbaar (naam wijzigen in het
  portaal), arrangementen met staffel; adviseer een annuleringsverzekering.
- **Pakketreis: zo mogelijk vermijden** (besluit 11, nader uit te
  zoeken). Verblijf plus een andere reisdienst aan een consument voor één
  prijs, door één verkoper, is een pakketreis (Boek 7, titel 7A BW) met
  informatieplicht, garantie tegen insolventie en regels bij wijziging.
  Erwin wil dit juridisch proberen niet als reis aan te vliegen, zodat
  Bureau Vlieland geen reisorganisator wordt. De route die daar het dichtst
  bij komt: Bureau Vlieland **bemiddelt**, de kamer wordt verkocht in naam
  van het hotel en het ticket in naam van de organisator, elk met een eigen
  prijs op de bestelling, zonder één pakketprijs; de gast sluit twee
  overeenkomsten in één kassa. Dat is wat een boekingssite doet. Maar ook
  dan kan het een "gekoppeld reisarrangement" zijn, met een lichtere maar
  niet lege plicht (vooral bescherming van vooruitbetaald geld). Dit moet
  een jurist voor fase 2 beoordelen; tot die tijd ontwerpen we zo dat beide
  uitkomsten passen: prijzen per regel, verkoper per regel op de factuur,
  en geen woord "arrangement" of "pakket" op de site, wel "ticket en
  verblijf".
- **Btw.** Tickets voor een filmvoorstelling en een culinaire tour kennen
  een ander tarief dan logies; de reisbureauregeling geldt alleen voor wat
  wij als reisorganisator verkopen. Btw per ticketsoort en optie in het
  model, de opbouw met de boekhouder vastleggen voordat de factuurregels
  worden gebouwd.
- **Afrekening per organisator** met de ingehouden vergoeding als
  factuur van ons aan hen, of als creditregel: één document per editie of
  per maand, uit het systeem.

**Gast en communicatie**

- Vaste reeks per bestelling: bevestiging met factuur, betaald met
  tickets en bootcode, "gaat door" waar een minimum geldt, praktische
  informatie een week vooraf, herinnering de dag ervoor, bedankje met
  beoordeling. In naam van de organisator, via de bestaande
  notificatie-inventaris.
- Dieet en bijzonderheden via de kamerlijst en de deelnemerslijst naar
  hotels en locaties.
- Fototoestemming bij de bestelling.
- Plan B per dag in het draaiboek, niet op de site.

**Meten**

- Per editie: bezoekers, gestarte en afgeronde bestellingen, afbrekers per
  stap, tijd tot betaling, verkoop per ticketsoort tegen capaciteit,
  opties per bestelling, wachtlijst, annuleringen, omzet en marge. Eén
  overzicht in admin en organisatorportaal.

## Beoordeling tegen de koers van december

De koers van 9 december zet de site op groepen van 20 tot 150 en wil de
techniek niet ingewikkelder maken dan nodig. Deze module is een tweede
bedrijfsonderdeel: Bureau Vlieland als verkoopplatform voor evenementen op
het eiland, met de eigen reizen als eerste klant. Dat is meer dan "iets
ingewikkelder", en dat is een bewuste keuze die Erwin maakt met dit plan.
Wat we doen om het beheersbaar te houden:

- Alles achter de bestelling blijft het bestaande project: partners,
  Werkbank, inkoop, commissies, facturen.
- De module is een eigen hoofdstuk op de site en een eigen onderdeel in
  admin en partnerportaal; het groepsverhaal, de wizard en het
  aanvraagformulier veranderen niet.
- Fase 1 is net groot genoeg voor één evenement van onszelf; elke
  volgende fase wordt gebouwd voor een concrete klant op een concrete
  datum (Amusetour-opvolger in het voorjaar, Podium in de zomer).

## Principes

1. Een editie is een project. Alles achter de bestelling blijft zoals het
   is.
2. Capaciteit blokkeert. Pools zijn de waarheid; de site toont nooit meer
   plaatsen dan er zijn.
3. Een arrangement is een ticketsoort met logies. Geen apart model voor
   reizen.
4. Eén bestelling, één betaling, één bevestiging, in naam van de
   organisator.
5. De boot is van de gast; wij geven de code.
6. Eerst Bureau Vlieland als organisator en verkoper (model A), dan de
   organisatorlaag (model B) voor Podium Vlieland.
7. Alles wat buiten de software om nodig is (voorwaarden, garantie,
   afspraak met Podium Vlieland, naam en rechten van de Amusetour-opvolger)
   staat in fase 0 en gaat vóór de verkoopstart.
8. Logica in `src/lib/evenementen/` en `_shared/` met tests; schermen
   daarbovenop.

## Datamodel (één migratie per fase, Nederlandse slug)

Fase 1:

- `organisatoren`: naam, slug, logo, kleur, afzendernaam, antwoordadres,
  voorwaarden (tekst of link), verkoopmodel (bureau of organisator),
  partner_id voor de afrekening, vergoeding (percentage of bedrag per
  ticket), actief.
- `evenementen`: organisator_id, titel, slug, soort, thema, verhaal
  (hook, story, highlights, for_whom, vibe, practical), afbeeldingen, faq
  (jsonb), status, sort_order.
- `edities`: evenement_id, naam, begin, eind, verkoop_open, verkoop_sluit,
  status, min_deelnemers, besluitdatum, programma_zichtbaar_vanaf,
  schema (jsonb voor A en B), doeksen_code, doeksen_codes (lijst),
  doeksen_tekst, project_id.
- `capaciteitspools`: editie_id, naam, maximum, buffer.
- `ticketsoorten`: editie_id, naam, omschrijving, prijs, btw_tarief,
  pool_id, maximum, verkoop_open, verkoop_sluit, min_per_bestelling,
  max_per_bestelling, zichtbaarheid, bevat_logies, nachten,
  aankomst_standaard, vertrek_standaard, annuleringsregels (jsonb),
  sort_order.
- `opties`: editie_id, naam, omschrijving, prijs, btw_tarief, per
  (persoon of bestelling), pool_id, block_id, dag, tijd, alleen_met_code,
  sort_order.
- `kortingscodes`: evenement_id of editie_id, code, soort, waarde,
  geldig_voor (jsonb met ticketsoorten en opties), max_gebruik, gebruikt,
  geldig_van, geldig_tot.
- `bestellingen`: editie_id, nummer `BE-JJMM-NNNN`, koper (naam, e-mail,
  telefoon, adres), status, gereserveerd_tot, totaal, voorwaarden_akkoord_at,
  handtekening_naam, portaal_token, bron, factuur_id, organisator_snapshot.
- `bestelregels`: bestelling_id, soort (ticket, kamer, optie), verwijzing,
  aantal, prijs_per_stuk, btw_tarief, nachten, omschrijving_snapshot,
  verkoper (organisator of partner, voor de juridische route van besluit
  11).
- `tickets`: bestelling_id, bestelregel_id, naam, qr_code, status,
  gebruikt_at.
- `betalingen`: factuur_id, bestelling_id, provider (mollie of bank),
  provider_id, bedrag, methode, status, aangemaakt_at, betaald_at,
  terugbetaald_bedrag, laatste_webhook_at, ruwe_status (jsonb).
- `bureau_invoices` krijgt een nullable `bestelling_id`;
  `program_requests.origin` krijgt `evenement`; de fee-engine zet de
  organisatiefee voor die herkomst uit; `program_participants` krijgt
  `bestelling_id` zodat de deelnemersweergave werkt.

Fase 2: `allotments` (editie_id of reeks, partner_id, room_type_id,
aantal, verkocht, prijs_per_nacht, bijdrage_pp, toeslag_eenpersoons,
verzorging, verlenging_prijs_per_nacht, releasedatum, status), `allotmentverzoeken` (status en berichten), kamerlijst als view.
Fase 3: `organisator_gebruikers` (koppeling aan `auth.users`),
`afrekeningen` en regels, `organisatoren.mollie_*` voor Mollie Connect.
Fase 4: `wachtlijst`.

Logica die los van schermen wordt getest: capaciteit per pool met
reserveringen en buffer, prijsberekening van een bestelling (ticket,
kamer naar bezetting, opties, code), betaaltermijn en vervallen, de
verwerking van een Mollie-status naar factuur en bestelling (ook bij
dubbele of verlate webhooks),
status van een editie uit verkoop en datums, allotment afboeken en
vrijgeven, afrekening per organisator.

## Fasen

### Fase 0: besluiten en afspraken (Erwin, geen bouwwerk)

- De besluiten hieronder; het verkoopmodel per organisator.
- Gesprek met Podium Vlieland: overstap van BoekingsAssistent, wat zij
  minimaal nodig hebben, de overgangsdatum (vóór de verkoopstart van
  seizoen 2027 en 2028, naar verwachting zomer 2027), hun voorwaarden en
  hun hotels. Een lijst met alles wat hun huidige systeem doet, zodat we
  niets missen (de losse passe-partouts, de Sleutelhouders, de
  verlengingen, de lidnummers).
- Amusetour-opvolger: naam, rechten, datum (25 september 2027), de
  deelnemende locaties, starttijden, ticketsoorten, upsells, hotels.
- Pakketreis en garantie, consumentenvoorwaarden, btw-opbouw met de
  boekhouder.
- Mollie-account van Bureau Vlieland aanmaken en laten goedkeuren (KvK,
  bankrekening, website met voorwaarden; de goedkeuring duurt dagen, niet
  uren), iDEAL aanzetten, testsleutel en livesleutel.
- Allotmentafspraak als bijlage bij de logiesafspraak die partners in het
  portaal accepteren.
- Doeksen: afspraak over codes per editie.

### Fase 1: de kassa (circa 8 dagen)

Doel: één evenement van Bureau Vlieland verkopen met losse tickets en
opties, zonder logies. Dit is de basis voor alles erna.

- Datamodel fase 1; admin voor organisatoren (alleen Bureau Vlieland),
  evenementen, edities (met kopiëren), pools, ticketsoorten, opties,
  codes, Doeksen-code; het project ontstaat bij de editie.
- Publiek: hoofdstuk Evenementen met overzicht en evenementpagina op het
  wervende sjabloon, de kassa in drie stappen met reservering van vijftien
  minuten, bevestiging.
- Betaling: factuur direct bij de bestelling; Mollie (iDEAL) als eerste
  knop met webhook, overschrijving met de bestaande betaalpagina als
  tweede; de bankkoppeling en de webhook zetten beide dezelfde factuur op
  betaald; e-tickets (PDF met QR, op de factuur-PDF-renderer) en bootcode
  in de mail na betaling; vervallen na de termijn met herinnering;
  terugbetalen via Mollie vanuit de admin.
- Portaal per bestelling: tickets, namen, dieet, facturen.
- Admin per editie: verkoop tegen capaciteit, deelnemerslijst per
  ticketsoort met export, Werkbank-taken voor uitzonderingen.
- Agendapagina leest uit de database.
- Meten: de reeks onder "Meten".

### Fase 2: logies en allotments (circa 5 dagen)

Doel: arrangementen (ticketsoort met logies) en kamers als optie bij een
los ticket, met allotments van partners.

- Datamodel fase 2; allotmentverzoek per editie of reeks vanuit de admin;
  partnerportaal: toezeggen, aanpassen, weigeren, verkoopstand,
  kamerlijst op de releasedatum; herinneringen.
- Kassa: hotelkeuze met kamertype, eenpersoonskamer of delen, extra
  nachten; prijs per persoon per hotel.
- Release en besluitdatum als automatische stappen met taken.
- Kamerbevestiging in de mail; kamerlijst en dieet per hotel.
- Hiermee kan het Vuurtorenloopweekend (als het nog haalbaar is) of het
  fotografieweekend verkocht worden, en de Amusetour-opvolger met kamers.

### Fase 3: organisatoren (circa 4 dagen, pas na oplevering voor de eigen evenementen)

Doel: een externe organisator (Podium Vlieland) zelfstandig op het
platform. Wordt gepland na fase 1 en 2 en het gesprek met Podium (besluit
14); staat hier zodat fase 1 en 2 er rekening mee houden.

- Organisatorinlog in het partnerportaal: eigen evenementen, edities,
  ticketsoorten, opties, codes, verkoop, lijsten, afrekening.
- Verkoopmodel B: bevestigingen, tickets en facturen in naam van de
  organisator; afzender per organisator in de factuurmodule; afrekening
  per editie of maand met de vergoeding; Mollie Connect met het eigen
  account van de organisator en onze vergoeding als application fee, of
  uitbetaling vanuit ons account (besluit 5b).
- Programmaschema A en B met "programma volgt"; ticketsoort alleen met
  code (Sleutelhouders); gratis optie met lidnummer.
- Eigen pad per organisator met logo en kleur; link voor hun site.
- Import van het seizoen: edities in bulk aanmaken uit een lijst.

### Fase 4: scannen, wachtlijst en afronding (circa 3 dagen)

- Scanpagina voor de deur (telefoon, inlog organisator): ticket geldig,
  al gebruikt, onbekend; aanwezigheidslijst.
- Wachtlijst met automatische uitnodiging.
- Wijzigen en annuleren door de gast volgens de staffel; terugbetalen
  vanuit de admin (Mollie bij een Mollie-betaling, anders per bank met
  creditfactuur).
- Privé-editie via `/programma-op-maat?evenement=`; thema's als filter.

### Fase 1: gebouwd (10 december 2026, "Start Fase1")

Wat er staat, en waar het van het plan afwijkt.

- **Migratie** `20261216100000_evenementen-tickets-fase1.sql`: organisatoren
  (Bureau Vlieland als eerste), evenementen, edities, capaciteitspools,
  ticketsoorten, opties, kortingscodes, bestellingen (BE-JJMM-NNNN),
  bestelregels, tickets, betalingen; publieke views (`evenementen_publiek`,
  `edities_publiek`, `ticketsoorten_publiek`, `capaciteitspools_publiek`,
  `opties_publiek`), de verkoopstand `editie_verkoopstand`, `maak_editie_project`
  (de editie als project), `maak_bestelfactuur` (factuur uit een bestelling),
  de trigger die het aantal personen van het project bijhoudt en de cron
  `bestellingen-controle-hourly`.
- **Logica** in `src/lib/evenementen/` en de Deno-kopie
  `supabase/functions/_shared/evenementen.ts`: capaciteit met buffer, codes,
  prijs met btw per tarief, betaaltermijn, editiestatus, Mollie-overgangen,
  boottekst, inhoud van de pagina (verhaal, lijsten, FAQ, dagprogramma als
  tekst). Wie het ene wijzigt, wijzigt het andere; beide hebben tests.
- **Edge functions**: `kortingscode-controleren`, `bestelling-plaatsen`,
  `mollie-webhook`, `bestellingen-controle`, `bestelling-portaal`,
  `bestelling-beheren`; gedeeld in `_shared`: `mollie.ts`, `bestelling.ts`
  (laden, `verwerkBetaald`, mails), `mollie-verwerking.ts`, `admin-auth.ts`.
- **Beheer** onder Content → Evenementen: evenementen met pagina-inhoud,
  edities (bewerken, kopiëren met pools, tickets en extra's, project maken),
  pools met verkoopstand, ticketsoorten, extra's, codes, bestellingen met
  betaling gezien, herinneren, annuleren, terugbetalen, en de
  deelnemerslijst als csv.
- **Site**: het overzicht leest de evenementen in de verkoop uit de database
  (de statische agenda blijft eronder), `/evenementen/<slug>` op het wervende
  sjabloon met Event-JSON-LD, de kassa `/evenementen/<slug>/bestellen` in
  drie stappen, de bestelpagina `/mijn-bestelling/<token>` (noindex, in
  robots.txt) met tickets met QR, namen, overmaken met EPC-QR en de knop
  "Direct betalen". Sitemap neemt de evenementen mee.

Afwijkingen van het plan, bewust:

- **De factuur ontstaat pas bij betaling**, niet bij de bestelling. Zo
  staan er geen facturen van vervallen bestellingen in de boekhouding en
  hoeft er geen creditnota voor een niet-betaalde kaart. Bij overschrijving
  is het kenmerk daarom het bestelnummer, niet een factuurnummer; de
  bestelpagina toont IBAN, bedrag en EPC-QR. Het bureau zet een gevonden
  overschrijving op betaald met "Betaling ontvangen" bij de bestelling; de
  bankkoppeling herkent bestelnummers nog niet (fase 4).
- **E-tickets zonder PDF**: de bevestigingsmail noemt de ticketcodes en
  linkt naar de bestelpagina, waar de QR-codes staan en geprint kunnen
  worden. Deno heeft geen PDF-renderer in huis; een PDF-bijlage kan in fase 4
  alsnog, als de deur erom vraagt.
- **Geen Werkbank-taken** voor uitzonderingen; de bestellingenlijst in het
  beheer is het overzicht. Taken komen als er een echte uitzondering blijkt.
- **Capaciteit zonder databaseslot**: de controle en het wegschrijven zijn
  twee stappen; twee gasten die in dezelfde seconde de laatste plaats
  bestellen kunnen er beiden door. De buffer vangt dat op; een harde
  vergrendeling komt als de aantallen dat vragen.
- **Deno is niet installeerbaar in de bouwomgeving** (host geblokkeerd); de
  Deno-tests zijn hier gedraaid met een kleine shim onder bun en lopen in
  CI echt onder Deno.

Nog te doen voor de eerste verkoop (fase 0 en inrichting): Mollie-account
en `MOLLIE_API_KEY` als secret (een `test_`-sleutel op previews), de
voorwaardentekst van Bureau Vlieland voor tickets, het eerste evenement met
editie, pool en ticketsoorten in het beheer, en een proefbestelling met de
testsleutel.

### Fase 2: gebouwd (11 december 2026, "Begin maar met fase 2")

Gebouwd vóór het gesprek met de jurist (besluit 11), op verzoek; de
voorwaardentekst voor verblijf kan later aangepast worden zonder bouwwerk.

- **Migratie** `20261217100000_evenementen-logies-fase2.sql`:
  `allotmentverzoeken` (één verzoek per partner, voor één editie of een
  reeks edities, met berichten heen en weer) en `allotments` (per editie en
  kamertype: gevraagd, toegezegd, bijdrage per persoon per nacht, toeslag
  eenpersoons, verlenging, maximaal extra nachten, verzorging, aankomst,
  vertrek, releasedatum, status uitgevraagd → toegezegd/aangepast/geweigerd
  → vrijgegeven/afgerekend). Kamerregels in `bestelregels` (allotment,
  bezetting twee/een/delen, kamers, aankomst, vertrek). De
  annuleringsstaffel per organisator (`annuleringsstaffel`, standaard
  42 dagen 30 %, 14 dagen 60 %, daarna 100 %). `edities.besluit_gemeld_at`.
  `editie_verkoopstand` telt ook kamers per allotment; de view
  `allotments_publiek` voor de kassa; `allotment_kamerlijst` voor het hotel
  (namen, bezetting, nachten, dieet).
- **Logica** `src/lib/evenementen/logies.ts` en dezelfde functies in
  `_shared/evenementen.ts`: bezetting verdelen (wie alleen slaapt of deelt
  is gekozen, de rest per twee), kamers nodig, prijs per persoon per hotel
  (besluit 6), beschikbaarheid uit het allotment zonder buffer, de
  kamerregels in naam van de partner, vanaf-prijs, en de annuleringskosten
  per staffel (besluit 10). Beide met tests.
- **Edge functions**: `allotment-beheren` (bureau: uitvragen, herinneren,
  vrijgeven, kamerlijst sturen, sluiten) en `partner-allotments` (portaal:
  ophalen, toezeggen, aanpassen, weigeren). `bestelling-plaatsen` neemt een
  verblijf aan, controleert verdeling, release en vrije kamers, en schrijft
  kamerregels; een arrangementsticket zonder hotel wordt geweigerd. De
  bevestigingsmail krijgt een blok "Uw verblijf"; voor kamerregels komen
  geen tickets. `bestellingen-controle` doet de automatische stappen:
  herinnering aan het hotel na 7 dagen, op de releasedatum vrijgeven plus
  kamerlijst naar het hotel en een samenvatting naar het bureau, en op de
  besluitdatum een mail aan het bureau als het minimum niet is gehaald.
- **Beheer**: tab Logies per evenement: uitvraag (partner, edities,
  kamertypes uit het partnerprofiel of vrij, prijzen, releasedatum, bericht),
  status per allotment met verkoopstand, herinneren, sluiten, vrijgeven,
  kamerlijst per hotel (inline, csv, "Mail aan het hotel").
- **Partnerportaal** `/partner/allotments` (menu Allotments voor
  logiespartners): te beantwoorden, in de verkoop, afgerond; toezeggen,
  aanpassen (aantal, prijs) of weigeren met bericht; verkoopstand en, na de
  releasedatum of als het bureau de lijst stuurde, de kamerlijst.
- **Site**: de kassa krijgt een stap Verblijf zodra er kamers zijn of een
  gekozen ticket logies bevat: hotel en kamertype als kaart met prijs per
  persoon, dan tellers voor "alleen op een kamer" (toeslag), "kamer delen"
  (geen toeslag) en extra nachten ervoor en erna. De bestelpagina toont het
  verblijf; de evenementpagina een blok "Overnachten" met vanaf-prijs per
  hotel.

Afwijkingen van het plan, bewust:

- **Geen Werkbank-taken** voor herinnering, release en besluit; het zijn
  mails aan het bureau en het hotel vanuit de uurlijkse controle.
- **Verkocht per allotment wordt niet opgeslagen** maar geteld uit de
  kamerregels van lopende bestellingen, net als bij pools.
- **Kamer delen** rekent een halve kamer per persoon, naar boven afgerond;
  het bureau koppelt kamergenoten met de kamerlijst.
- **Annuleringsstaffel** zit in de logica en de staffel staat per
  organisator; het terugbetaalscherm vult er nog niet automatisch mee (fase 4,
  met wijzigen en annuleren).

## Planning tegen de kalender

| Wanneer | Wat | Waarom dan |
|---|---|---|
| december 2026, januari 2027 | Fase 0: jurist, boekhouder, voorwaarden, Mollie-account aanvragen, allotmentafspraak, Doeksen | Besluiten zijn genomen; dit zijn de afspraken buiten de software |
| gebouwd 10 december 2026 | Fase 1: de kassa met Mollie | Eerste eigen evenement verkopen; inrichting en proefbestelling in januari |
| gebouwd 11 december 2026 | Fase 2: logies en allotments | Ticket met verblijf voor de Amusetour-opvolger en het fotografieweekend; eerste allotmentuitvraag na het gesprek met de jurist |
| voorjaar 2027 | Eerste verkoop: Amusetour-opvolger (25 september 2027), fotografieweekend najaar 2027 | Model A, eigen evenementen |
| na oplevering | Gesprek met Podium Vlieland, dan fase 3 | Besluit 14; hun verkoopstart voor het seizoen ligt in de zomer |
| rond de eerste eigen editie | Fase 4: scannen, wachtlijst, wijzigen en annuleren | Nodig bij de deur en bij uitverkoop |

De Vuurtorenloop van 18 april 2027 valt vóór fase 2 en is als eerste editie
niet realistisch; het Vuurtorenloopweekend wordt een editie voor 2028.

## Besluiten (Erwin, 10 december 2026)

1. **Doel en reikwijdte.** Besloten: akkoord. Een evenementen- en
   ticketmodule waarin reizen één van de vormen zijn.
2. **Verkoopmodel.** Besloten: eerst alleen model A (Bureau Vlieland
   verkoopt). Voor Podium Vlieland vermoedelijk model B, nog niet bekend;
   instelbaar per organisator blijft in het model.
3. **Vergoeding.** Besloten: commissie, net als al het andere; via de
   bestaande commissiefacturen.
4. **Naam en plek.** Besloten: voorlopig geen eigen subdomein; hoofdstuk
   Evenementen op bureauvlieland.nl met de agendapagina als overzicht.
5. **Betaling.** Besloten: Mollie erbij in fase 1, naast de factuur met
   overschrijving. Open blijft 5b (Mollie Connect bij model B) tot fase 3.
6. **Prijsmodel verblijf.** Besloten: per persoon op een tweepersoonskamer
   met toeslag alleen en "kamer delen" zonder toeslag, bijdrage per hotel in
   het allotment.
7. **Allotmentafspraak.** Besloten: gewone commerciële kamerprijs, wij
   factureren de commissie achteraf zoals nu. Geen netto-inkoop.
   Releasedatum en uitvraag per seizoen volgen in de afspraak met partners.
8. **Boot.** Besloten: de Doeksen-code is optioneel per editie; zonder code
   alleen de verwijzing naar Doeksen.
9. **Namen per ticket.** Besloten: pas een week vooraf.
10. **Annulering.** Besloten: tickets niet restitueerbaar maar
    overdraagbaar, verblijf met staffel (tot 42 dagen 30 procent, tot 14
    dagen 60 procent, daarna 100 procent), per organisator instelbaar.
11. **Pakketreis en garantie.** Nader uit te zoeken. Koers: juridisch zo
    inrichten dat het geen reis is en Bureau Vlieland geen reisorganisator
    wordt (bemiddeling, prijs en verkoper per regel). Jurist vóór fase 2.
12. **Minimum deelnemers.** Besloten: altijd invulbaar op een editie, ook 0.
13. **Kinderen en huisdieren.** Besloten: kindertarief als ticketsoort waar
    het past; huisdieren alleen via het allotment als het hotel het toestaat.
14. **Podium Vlieland.** Nog te bepalen; gesprek en planning na oplevering
    voor de eigen evenementen.
15. **Amusetour-opvolger.** Nog te bepalen; waarschijnlijk gewoon via Bureau
    Vlieland (model A).
16. **Volgorde.** Besloten: model A bouwen; de volgorde binnen model A maakt
    Erwin niet uit. Voorstel dat we aanhouden: fase 1 de kassa zonder
    logies, direct gevolgd door fase 2 logies, zodat de Amusetour-opvolger
    met verblijf verkocht kan worden.

## Wat dit plan bewust niet doet

- Geen bootboekingen door ons; alleen de kortingscode (besluit Erwin).
- Geen verkoop via MAP of een platform van derden; MAP blijft het kanaal
  voor losse activiteiten van aanbieders.
- Geen eigen voorraad buiten allotments: wij kopen geen kamers op risico.
- Geen wijziging aan het groepsverhaal, de wizard, het aanvraagformulier
  of de doorverwijzingen.
- Geen klantaccounts; toegang per bestelling via een tokenlink.
- Geen Mollie voor de bestaande groepsprojecten; daar blijft de factuur
  met overschrijving zoals nu. Alleen bestellingen uit deze module krijgen
  de Mollie-knop.
- Geen dynamische prijzen; prijs per ticketsoort, per editie instelbaar.
- Geen zaalplattegrond met stoelkeuze; plaatsen zijn ongenummerd (Podium
  werkt zo).
- Geen eigen subdomein en geen organisatorlaag in de eerste twee fasen
  (besluiten 2 en 4); wel een datamodel dat ze later toelaat.
- Geen overname van de inschrijving van de Vuurtorenloop in dit plan; dat
  blijft bij inschrijven.nl tot een eigen besluit.
- Geen nieuwe huisstijl; de organisator krijgt logo en kleur binnen het
  ontwerpsysteem van september.

## Bijlage: wat uit versie 1 is gebleven en wat is veranderd

- Gebleven: editie als project, allotment met release, prijs per persoon
  op een tweepersoonskamer, de wervende pagina, de adviezen, de
  pakketreisvraag, het consumentenvoorwaardenpunt, "geen partnernamen"
  behalve waar de gast kiest.
- Veranderd: "reis" en "inschrijving" zijn "evenement", "ticketsoort" en
  "bestelling" geworden; betalen is factuur plus Mollie in plaats van
  alleen factuur; losse tickets, pools, opties, kortingscodes,
  e-tickets en organisatoren zijn nieuw; de boot is uit het pakket; de
  pilot verschuift van de Vuurtorenloop 2027 naar de Amusetour-opvolger en
  het fotografieweekend, met Podium Vlieland als eerste externe
  organisator in de zomer van 2027.
