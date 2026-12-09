-- Twee partnerafspraken over de commissie, als concept
-- (docs/plan-partnerafspraken-commissie.md).
--
-- Sleutels met een liggend streepje zijn in de admin niet bruikbaar: de
-- sheet normaliseert een sleutel naar [a-z0-9_], waardoor "Nieuwe versie" van
-- een afspraak met streepje onder een andere sleutel terecht zou komen. Daarom
-- commissie_activiteiten en commissie_logies.
--
-- De afrekenparagraaf volgt wat de code doet:
-- supabase/functions/_shared/commissionReconciliation.ts (grondslag en
-- uitzonderingen), commissionRates.ts (percentages per partner) en
-- lodgingCommission.ts (logies per component). De grondslag is overal
-- exclusief btw.

insert into public.partner_agreements (key, version, title, summary, body_markdown, effective_from, applies_to, status)
values (
  'commissie_activiteiten',
  1,
  'Commissieafspraak activiteiten',
  'Eerste versie: de commissieregeling voor activiteiten, catering en vervoer, met ingang van 1 januari 2027.',
  $md$
## Waar deze afspraak over gaat

Bureau Vlieland verkoopt groepsprogramma's op Vlieland en koopt daarvoor activiteiten, catering en vervoer in bij eilandpartners. Deze regeling legt vast welke commissie Bureau Vlieland rekent over boekingen die via Bureau Vlieland bij u terechtkomen.

## Commissie

- Standaardcommissie: **20%** van de grondslag exclusief btw van elk onderdeel dat via Bureau Vlieland wordt geboekt (zie Afrekening voor de grondslag).
- Voor boottochten en catering geldt **15%**.
- Bij een exclusiviteitsafspraak voor een categorie activiteiten geldt **25%**. Die afspraak wordt apart en schriftelijk vastgelegd.
- Afwijkende percentages per partner worden vastgelegd in het partnerprofiel en gaan voor op deze regeling.

## Wat Bureau Vlieland daarvoor doet

- Werving en eerste contact met de groep, voorstel en programma.
- Eén aanspreekpunt en één factuur voor de klant, inclusief betaling en annuleringsafhandeling.
- Afstemming van aantallen, tijden en wijzigingen tot aan de uitvoering.

## Afrekening

- De commissie wordt berekend over een bedrag exclusief btw. De grondslag is het bedrag exclusief btw van de inkoopfactuur die u voor het onderdeel bij Bureau Vlieland indient, of die Bureau Vlieland voor u registreert. Is er geen inkoopfactuur, dan geldt de verkoopprijs exclusief btw die Bureau Vlieland voor het onderdeel aan de klant rekent. Een factuur die u rechtstreeks aan de gast richt, telt op dezelfde manier mee.
- Wijkt uw inkoopfactuur meer dan € 5 of meer dan 2 procent af van de verkoopprijs, dan kijkt Bureau Vlieland de regel na voordat het factureert. Bureau Vlieland kan per onderdeel de verkoopprijs als grondslag kiezen.
- Een inkoopfactuur die aan een project hangt maar niet aan een afzonderlijk onderdeel, telt voor het hele bedrag exclusief btw tegen het percentage in uw partnerprofiel.
- Afdrachten aan derden, zoals Staatsbosbeheer, blijven buiten de grondslag als ze als aparte regel op uw inkoopfactuur staan en niet aan de klant worden doorbelast.
- Bureau Vlieland kan een onderdeel of een factuur met opgave van reden buiten de commissie houden. Verrekent u de commissie zelf op uw factuur aan Bureau Vlieland, dan ontvangt u daarvoor geen commissiefactuur.
- Na uitvoering stuurt Bureau Vlieland u een commissiefactuur, waar nodig gebundeld over meerdere onderdelen, met btw over het commissiebedrag. De betaaltermijn is 14 dagen. U vindt de factuur in het partnerportaal onder Facturatie, Commissiefacturen. Een correctie verloopt via een creditnota.

## Klanten

- Een groep die via Bureau Vlieland is aangebracht, blijft bij herhaling een klant van Bureau Vlieland. Rechtstreekse boekingen van zo'n groep bij u vallen onder deze regeling.

## Looptijd

- Geldt vanaf 1 januari 2027 voor nieuwe boekingen. Lopende offertes en boekingen van voor die datum houden het oude percentage.
- Na het seizoen van 2027 evalueren we de regeling samen.
$md$,
  '2027-01-01',
  'all',
  'draft'
)
on conflict (key, version) do nothing;

insert into public.partner_agreements (key, version, title, summary, body_markdown, effective_from, applies_to, status)
values (
  'commissie_logies',
  1,
  'Commissieafspraak logies',
  'Eerste versie: de commissieregeling voor logies en f&b, met ingang van 1 januari 2027.',
  $md$
## Waar deze afspraak over gaat

Bureau Vlieland brengt groepen met overnachting naar Vlieland en kiest per groep de accommodatie die het beste past. Deze regeling legt vast welke commissie Bureau Vlieland rekent over groepen die via Bureau Vlieland bij u boeken.

## Commissie

- **15%** over de logies exclusief btw, zoals vastgelegd in het voorstel aan de groep.
- **8%** over de food & beverage exclusief btw die de groep in uw accommodatie afneemt: ontbijt, lunch, diner, zaalhuur en consumpties, inclusief de verplichte afname per persoon. Dit wordt achteraf berekend op basis van de definitieve rekening van de groep.
- Afwijkende percentages per partner worden vastgelegd in het partnerprofiel en gaan voor op deze regeling.

## Wat Bureau Vlieland daarvoor doet

- Werving van de groep, voorstel, programma en één aanspreekpunt voor de klant.
- Doorgeven van aantallen, kamerindeling en wijzigingen volgens de afgesproken termijnen.
- Vermelding van uw accommodatie in het programma en op de locatie; wij vragen u Bureau Vlieland als organisator te vermelden bij ontvangst van de groep.

## Afrekening

- De commissie wordt berekend over bedragen exclusief btw, per onderdeel van de boeking. De logies worden teruggerekend tegen het logiestarief van 9 procent; elke f&b-post en elk ander extra onderdeel tegen het eigen btw-tarief. Toeristenbelasting telt niet mee in de grondslag.
- U stuurt Bureau Vlieland binnen 14 dagen na vertrek van de groep de definitieve rekening of een specificatie van logies en f&b. Bureau Vlieland verwerkt die regel voor regel in het voorstel aan de groep; dat verwerkte voorstel is dan de grondslag. Is de rekening niet zo verwerkt, dan geldt het bedrag exclusief btw van uw inkoopfactuur, en zonder inkoopfactuur het voorstel zoals Bureau Vlieland dat aan de groep rekende.
- Wijkt uw rekening meer dan € 5 of meer dan 2 procent af van het voorstel, dan kijkt Bureau Vlieland de boeking na voordat het factureert.
- Over de logies geldt het logiespercentage uit uw partnerprofiel, over f&b en andere extra onderdelen het percentage voor extra's uit uw profiel. Voor een afzonderlijk onderdeel kan Bureau Vlieland een eigen percentage vastleggen, ook 0 procent. De commissie wordt per onderdeel berekend en op centen afgerond.
- Bureau Vlieland factureert de commissie aan u na afloop van het verblijf, in één factuur met een regel per onderdeel: de logies en de afzonderlijke f&b-posten, elk met het eigen percentage. Over het commissiebedrag wordt btw gerekend. De betaaltermijn is 14 dagen. U vindt de factuur in het partnerportaal onder Facturatie, Commissiefacturen. Een correctie verloopt via een creditnota.
- Bij annulering van de groep geldt de commissie over het bedrag dat u de groep volgens uw annuleringsvoorwaarden in rekening brengt en aan Bureau Vlieland factureert.
- Bureau Vlieland kan een boeking of een factuur met opgave van reden buiten de commissie houden. Verrekent u de commissie zelf op uw factuur aan Bureau Vlieland, dan ontvangt u daarvoor geen commissiefactuur.

## Klanten

- Een groep die via Bureau Vlieland is aangebracht, blijft bij herhaling een klant van Bureau Vlieland. Boekt zo'n groep later rechtstreeks bij u, dan geldt deze regeling ook.

## Looptijd

- Geldt vanaf 1 januari 2027 voor nieuwe boekingen. Lopende offertes houden de bestaande afspraak.
- Na het seizoen van 2027 evalueren we de regeling samen.
$md$,
  '2027-01-01',
  'all',
  'draft'
)
on conflict (key, version) do nothing;
