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
--
-- De eigen tekst van de logiesafspraak staat nog als invulplek; een concept
-- is in de admin te bewerken.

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
  'Eerste versie: hoe Bureau Vlieland de commissie over logies berekent en factureert, met ingang van 1 januari 2027.',
  $md$
Deze afspraak geldt tussen Bureau Vlieland en de partner voor logies die Bureau Vlieland bij de partner boekt voor zijn klanten.

> [Hier komt de door Bureau Vlieland aangeleverde tekst van de afspraak. Deze ontbrak bij het aanmaken van dit concept.]

## Afrekening van de commissie

**Grondslag.** De commissie wordt berekend over bedragen exclusief btw, per onderdeel van de boeking. De kamerprijs wordt teruggerekend tegen het logiestarief van 9 procent. Elk extra onderdeel, zoals eten en drinken of faciliteiten, wordt teruggerekend tegen zijn eigen btw-tarief. Toeristenbelasting telt niet mee in de grondslag.

**Welke bedragen.** Is uw eindfactuur regel voor regel in de offerte van Bureau Vlieland verwerkt, dan is die offerte de grondslag. Anders geldt het bedrag exclusief btw van uw inkoopfactuur, en zonder inkoopfactuur de offerte zoals Bureau Vlieland die aan de klant rekende. Wijkt uw inkoopfactuur meer dan € 5 of meer dan 2 procent af van de offerte, dan merkt Bureau Vlieland dat als afwijking en kijkt het de boeking na voordat het factureert.

**Percentage.** Over de kamerprijs geldt het logiespercentage dat in uw partnerprofiel staat. Zonder afwijkende afspraak is dat 10 procent. Over extra onderdelen geldt het percentage voor extra's uit uw profiel; is dat niet apart vastgelegd, dan geldt daarvoor hetzelfde percentage als over de kamerprijs. Voor een afzonderlijk extra onderdeel kan Bureau Vlieland een eigen percentage vastleggen, ook 0 procent.

**Berekening.** De commissie wordt per onderdeel berekend en op centen afgerond. De commissiefactuur toont de onderdelen afzonderlijk als er verschillende percentages gelden.

**Commissievrij.** Bureau Vlieland kan een boeking of een factuur met opgave van reden buiten de commissie houden. Verrekent u de commissie zelf op uw factuur aan Bureau Vlieland, dan ontvangt u daarvoor geen commissiefactuur; die verrekening geldt dan als afrekening.

**Commissiefactuur.** Na het verblijf stuurt Bureau Vlieland u een commissiefactuur, waar nodig gebundeld over meerdere boekingen, met btw over het commissiebedrag. De betaaltermijn is 14 dagen. U vindt de factuur en de bijbehorende regels in het partnerportaal onder Facturatie, Commissiefacturen. Een correctie verloopt via een creditnota.
$md$,
  '2027-01-01',
  'all',
  'draft'
)
on conflict (key, version) do nothing;
