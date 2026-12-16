# Plan: dubbele partners samenvoegen

Status: onderzoek en strijdplan 16 december 2026, besluiten van Erwin
dezelfde dag verwerkt. Stap 1 (Isla Vlieland B.V.) staat klaar als migratie
`20261219120000_partners-isla-vlieland-samenvoegen.sql`, de handelsnaam als
`20261219130000_partners-handelsnaam.sql`; beide zijn op 16 december als
generale repetitie tegen productie gedraaid in een teruggedraaide transactie.
De inventarisatie van de overige doublures staat onderaan; Stortemelk/De
Bolder blijft voorlopig apart (besluit 16 december).

## Waarom

Een partner is in het systeem één bedrijf met één portaalaccount, één
IBAN, één set commissieafspraken en één factuurreeks. Café Boven en
Trattoria Oliva zijn hetzelfde bedrijf (Isla Vlieland B.V., Dorpsstraat 83,
zelfde IBAN), maar staan als twee partners met twee accounts. Gevolg: twee
uitnodigingen voor de partnerafspraken, twee keer een akkoord nodig, twee
dashboards voor één ondernemer, en inkoopfacturen die bij de ene partner
binnenkomen terwijl het onderdeel bij de andere hangt.

## Hoe een partner in de database hangt

Het partner-id is een tekst (`cafe-boven`, `trattoria-oliva`), geen uuid. Het
staat nergens in een URL of mail: het portaal werkt via het account
(`auth_user_id`) en de token (`partner_token`), de website via de slug van de
bouwsteen. Het id komt wel op veel plekken terug:

| Waar | Kolom | Foreign key | Café Boven | Oliva |
|---|---|---|---|---|
| Bouwstenen | `building_blocks.provider_id` | ja, set null | 1 | 2 |
| Programma-onderdelen | `program_request_items.provider_id` (+ `pending_provider_id`, `pending_baseline` json) | nee | 10 | 23 |
| Inkoopfacturen | `partner_purchase_invoices.partner_id` | ja | 1 | 5 |
| Commissiefacturen | `commission_invoices.partner_id` | ja, restrict | 0 | 1 |
| Akkoord op voorwaarden | `accepted_terms_log.partner_id` | nee | 0 | 6 |
| Taken | `admin_todos.related_partner_id` | ja, set null | 0 | 16 |
| Maillog | `email_log.related_partner_id` | nee | 6 | 43 |
| Chat | `chat_conversations.source_partner_id` | nee | 0 | 7 |
| Partnerafspraken, kamertypes, sluitingen, extra's, nabelasting, MAP, bruiloften, evenementen, WhatsApp, documenten | diverse `partner_id`-kolommen | ja | 0 | 0 |
| Storage | pad `commission-invoices/trattoria-oliva/…` | n.v.t. | 0 | 1 |
| Logboek | `admin_activity_log.entity_id`, `email_log.sent_by`, `program_request_history.notes` | nee | 6 | 19 |

Tellingen van 16 december 2026. De twee accounts: Oliva heeft een werkend
account (wachtwoord gezet 13 mei, laatst ingelogd 15 december) en het
KvK-nummer 93132131; Café Boven heeft een account dat nooit een wachtwoord
heeft gekregen en één keer is aangeraakt op 11 februari (de uitnodiging).

Let op bij elke datamigratie op deze tabellen: beveiligingstriggers laten
alleen een ingelogde admin of de service-rol bepaalde velden wijzigen, en een
migratie heeft geen auth-context. Zie `docs/deployen.md`, "Valkuil:
datamigraties". Voor deze migratie gaat het om `provider_id` op bouwstenen en
`partner_id` op inkoopfacturen en logiesoffertes.

## Besluiten en aannames (stap 1)

1. **Het record `trattoria-oliva` blijft, en heet voortaan Isla Vlieland
   B.V.** Het heeft het werkende account, het KvK-nummer, de commissiefactuur
   (met pdf in storage onder dat id) en het meeste verleden. Een nieuw id
   `isla-vlieland` zou alleen verhuiswerk en risico opleveren, want het id is
   nergens zichtbaar.
2. **Het account van Café Boven verdwijnt.** Het is nooit gebruikt. Ingelogd
   wordt voortaan alleen met info@olivavlieland.nl.
3. **Het partnermailadres blijft info@olivavlieland.nl** en het KvK-nummer
   93132131 is van de B.V. (bevestigd 16 december).
4. **Lopende onderdelen van Café Boven** (één, status pending) krijgen de
   nieuwe partnernaam en het Oliva-mailadres, zodat partnermails erover bij
   het account aankomen dat ze afhandelt. Geannuleerde onderdelen houden de
   naam van toen.
5. **Bouwstenen veranderen niet van naam.** "Exclusieve feestavond in Café
   Boven" en "Pizza & Borrel bij Café Boven" blijven zo heten; alleen de
   aanbieder erachter wordt Isla Vlieland B.V.
6. **Foto en tekst**: Oliva had geen foto, Café Boven wel (het terras); die
   gaat mee. Dat is wat gasten op de partnerpagina van de website zien.
7. **Logboeken blijven staan** zoals ze zijn (activiteitenlog, `sent_by`,
   notities in de historie). Dat is geschiedenis, geen koppeling.

## Handelsnaam naast de juridische naam

Besluit 16 december: een partner krijgt een handelsnaam (publieksnaam) die,
als hij is ingevuld, overal richting gasten en klanten wordt gebruikt; anders
de juridische naam (de KvK-entiteit). Migratie
`20261219130000_partners-handelsnaam.sql`:

- `partners.trade_name` (handelsnaam, mag leeg) en de afgeleide, opgeslagen
  kolom `partners.display_name` (handelsnaam als ingevuld, anders `name`).
  `name` blijft de juridische naam: facturen, partnerportaal, admin.
- De view `partners_public` geeft `display_name` terug als `name`, en de
  juridische naam als `legal_name`. Website (`/partners`), klantportaal
  (voorwaarden, logieskeuze) en MAP-koppeling lezen via die view en hoeven
  niets te weten van het onderscheid.
- De view `allotments_publiek` (logies bij evenementen) toont `display_name`.
- Isla Vlieland B.V. krijgt handelsnaam "Café Boven & Trattoria Oliva"; aan
  te passen in admin.

In de frontend gebruiken alle plekken waar de partnernaam in een
programma-onderdeel terechtkomt (`provider_name`) voortaan `display_name`:
de aanbieder bij bouwstenen (`useBuildingBlocks`, `useBlockComponents`,
`buildingBlockColumns`, `useCustomerProgram`), de partnerkeuze in de
admin-sheets (onderdeel toevoegen, bewerken, AI-programma, sjabloon
toepassen) en de edge function `send-program-request`, die de naam op
onderdelen uit de configurator invult. De lijst in admin, Partners, zoekt ook
op handelsnaam en toont hem onder de juridische naam; het partnerformulier
heeft het veld "Handelsnaam (publieksnaam)".

Niet aangepast, bewust: partnermails (daar staat de juridische naam, die de
partner zelf kent), facturen en betaalbatches, en bestaande onderdelen
(`provider_name` is een momentopname; nieuwe onderdelen krijgen de
handelsnaam, oude houden de naam van toen).

## Wat de migratie doet

Eén `DO`-blok, in één transactie, idempotent (bestaat `cafe-boven` niet meer,
dan gebeurt er niets):

1. Hangt alle verwijzingen van `cafe-boven` over naar `trattoria-oliva`: de
   zestien tabellen met een foreign key, de tekstkolommen zonder foreign key
   (`provider_id`, `pending_provider_id`, `related_partner_id`,
   `source_partner_id`, `accepted_terms_log`) en het `provider_id` in de
   json-kopie `pending_baseline`. Een akkoord op een partnerafspraak dat de
   nieuwe partner al heeft, wordt niet dubbel overgezet.
2. Zet op de lopende onderdelen van Café Boven de nieuwe naam en het
   mailadres.
3. Hernoemt het overblijvende record en neemt foto, tekst, ligging, website
   en KvK over waar Oliva die niet had.
4. Controleert daarna met een scan over alle tekst-, array- en jsonkolommen
   in `public` dat het oude id nergens meer voorkomt (behalve het logboek).
   Staat er nog iets, dan stopt de migratie met een foutmelding die tabel en
   kolom noemt, en is er niets gewijzigd.
5. Verwijdert het partnerrecord `cafe-boven`, de partnerrol en het
   auth-account van Café Boven.

Eindstand van de generale repetitie (16 december, teruggedraaid): partner
`cafe-boven` weg, `trattoria-oliva` heet Isla Vlieland B.V. met KvK en foto,
3 bouwstenen, 33 onderdelen (het ene lopende Café Boven-onderdeel heet nu
Isla Vlieland B.V.), 6 inkoopfacturen, 49 maillogregels, account en rol van
Café Boven weg, alle vier de triggers weer aan.

## Stappenplan

**Vooraf (jij).**
- Bevestig bij Isla Vlieland dat info@olivavlieland.nl het adres is waarop
  ze partnermails willen, en dat het KvK-nummer 93132131 van de B.V. is.
- Zeg tegen Café Boven dat de uitnodiging van februari vervalt en dat ze
  met het Oliva-account inloggen.

**Uitrollen.**
- Deze branch mergen; de workflow "Deploy Supabase" past de migratie toe.
  Faalt de migratie, dan is er niets veranderd (één transactie) en noemt de
  foutmelding de plek.

**Daarna controleren (admin).**
- Partners: Isla Vlieland B.V. staat er één keer, Café Boven niet meer.
- Aanbod van Isla: drie bouwstenen (feestavond, shared dining, Pizza &
  Borrel).
- Facturatie van Isla: zes inkoopfacturen, één commissiefactuur.
- Partnerportaal (inloggen als Oliva): werkbank toont ook het lopende
  Café Boven-onderdeel.
- Website `/partners`: naam en foto zoals gewenst.

## Inventarisatie overige doublures

Gecontroleerd op 16 december 2026 op gelijke IBAN, KvK, mailadres,
maildomein en adres, over alle 53 partners.

### Rederij Doeksen en TSM Horeca BV

| | `rederij` | `tsm-horeca-bv` |
|---|---|---|
| Naam | B.V. Rederij G. Doeksen en Zonen | TSM Horeca BV |
| Mail | groepen@rederij-doeksen.nl | info@rederij-doeksen.nl |
| IBAN | NL28 INGB …3449 | NL25 INGB …3309 |
| KvK | leeg | 01090882 |
| Account | ja | nee |
| Zichtbaar op site | ja | nee |
| Bouwstenen | 22 | 0 |
| Onderdelen | 14 | 0 |
| Inkoopfacturen | 6 | 1 |
| Akkoord voorwaarden | 4 | 0 |

**Advies: niet samenvoegen.** Twee B.V.'s met een eigen IBAN en eigen KvK;
TSM Horeca factureert de catering aan boord apart. Het zijn echt twee
leveranciers, ook al zit er één groep achter. TSM heeft geen account en is
niet zichtbaar; dat is passend voor een partner die alleen factureert. Wel
op te ruimen: het adres "Waddenpromande 5" (tikfout) en het ontbrekende
KvK-nummer bij de rederij.

### WestCord: Strandhotel Seeduyn, Island Events, Hotel De Wadden

| | `hotel-seeduyn` | `island-events` | `hotel-de-wadden` |
|---|---|---|---|
| Naam | Westcord Strandhotel Seeduyn | Island Events | Hotel De Wadden |
| Mail | info@islandevents.nl | vlieland@islandevents.nl | dewadden@westcordhotels.nl |
| Adres | Badweg 3 | Badweg 3 | Dorpsstraat 61 |
| Soort | logies | activiteiten | logies |
| Account | ja | nee | ja |
| Bouwstenen | 0 | 2 | 0 |
| Logiesoffertes | 18 | 0 | 12 |
| Commissiefacturen | 2 | 0 | 0 |

**Advies: Island Events samenvoegen in Seeduyn, De Wadden apart laten.**
Seeduyn en Island Events delen adres en maildomein; Seeduyn mailt zelfs al
via het Island Events-adres. Island Events heeft geen account en twee
bouwstenen (wellness). Na samenvoegen wordt Seeduyn `partner_type = 'both'`
en krijgen de twee bouwstenen Seeduyn als aanbieder. Dat kan met dezelfde
migratievorm als stap 1 (oud `island-events`, nieuw `hotel-seeduyn`, nieuwe
naam "WestCord Strandhotel Seeduyn / Island Events" of wat je wilt).
Hotel De Wadden is een ander hotel met een eigen receptie, eigen mailadres
en eigen logiesoffertes; dat blijft een eigen partner, ook al hoort het bij
dezelfde keten. Eerst vragen: welk IBAN en KvK horen bij Seeduyn (beide
leeg), en factureert Island Events apart of via het hotel?

### Kampeerterrein Stortemelk en De Bolder

| | `kampeerterrein-stortemelk` | `de-bolder-kampeerterrein-stort` |
|---|---|---|
| Mail | groepen@stortemelk.nl | wsm@stortemelk.nl |
| Adres | Kampweg 1 | Kampweg 1 |
| IBAN | NL17 RABO …3462 | NL93 RABO …9227 |
| KvK | leeg | 41000561 |
| Soort | both | activiteiten |
| Zichtbaar | ja | nee |
| Account | ja | ja |
| Logiesoffertes | 6 | 0 |
| Inkoopfacturen | 3 | 2 |

**Besluit 16 december: vooralsnog niet samenvoegen.** Zelfde organisatie
en adres, maar twee IBAN's, twee accounts, en De Bolder (de
groepsaccommodatie) factureert apart. Mocht het later toch gewenst zijn:
samenvoegen in `kampeerterrein-stortemelk` met het KvK-nummer van De Bolder
en het tweede IBAN in `extra_ibans`.

### Zelfde adres, geen doublure

Deze delen een adres maar zijn andere bedrijven; niets doen:
Eetwinkeltje van Renee en Torenzicht (Dorpsstraat 182), Donia Huys en Taxi
van Koot (Badweg 2), Het Posthuys en Vliehors Expres (Postweg 4).

### Volgorde

1. Isla Vlieland B.V. en de handelsnaam (deze branch).
2. Island Events in Seeduyn, zodra IBAN/KvK en de factuurroute bekend zijn.
3. Doeksen/TSM: alleen het adres en het KvK-nummer rechtzetten.
4. Stortemelk/De Bolder: niet, tenzij daar later anders over wordt besloten.

Voor 2 kan de migratie van stap 1 als sjabloon dienen: dezelfde tabellen,
dezelfde triggers, dezelfde eindcontrole. Het is dan vooral een kwestie van
de drie constanten (oud id, nieuw id, nieuwe naam), het `partner_type` en
eventueel een handelsnaam.
