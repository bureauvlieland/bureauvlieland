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
-- De eigen tekst van de afspraak (de onderdelen die Erwin aanlevert) staat
-- hier nog als invulplek; een concept is in de admin te bewerken.

insert into public.partner_agreements (key, version, title, summary, body_markdown, effective_from, applies_to, status)
values (
  'commissie_activiteiten',
  1,
  'Commissieafspraak activiteiten',
  'Eerste versie: hoe Bureau Vlieland de commissie over activiteiten berekent en factureert, met ingang van 1 januari 2027.',
  $md$
Deze afspraak geldt tussen Bureau Vlieland en de partner voor activiteiten en andere programmaonderdelen die Bureau Vlieland bij de partner inkoopt voor zijn klanten.

> [Hier komt de door Bureau Vlieland aangeleverde tekst van de afspraak. Deze ontbrak bij het aanmaken van dit concept.]

## Afrekening van de commissie

**Grondslag.** De commissie wordt berekend over een bedrag exclusief btw. Dat is het bedrag van de inkoopfactuur die u voor het onderdeel bij Bureau Vlieland indient, of die Bureau Vlieland voor u registreert. Is er geen inkoopfactuur, dan geldt de prijs exclusief btw die Bureau Vlieland voor het onderdeel aan de klant rekent. Een factuur die u rechtstreeks aan de gast richt, telt op dezelfde manier mee in de grondslag.

**Afwijkingen.** Wijkt uw inkoopfactuur meer dan € 5 of meer dan 2 procent af van de prijs die Bureau Vlieland aan de klant rekende, dan merkt Bureau Vlieland dat als afwijking en kijkt het de regel na voordat het factureert. Bureau Vlieland kan per onderdeel kiezen of de inkoopfactuur of de verkoopprijs de grondslag is; standaard is dat de inkoopfactuur.

**Percentage.** Het percentage is het activiteitenpercentage dat in uw partnerprofiel staat. Zonder afwijkende afspraak is dat 10 procent. Een afwijkend percentage voor uw bedrijf, of voor een afzonderlijk onderdeel, legt Bureau Vlieland vast in het profiel of op het onderdeel en gaat dan voor.

**Losse inkoopfacturen.** Een inkoopfactuur die aan een project hangt maar niet aan een afzonderlijk onderdeel, telt voor het hele bedrag exclusief btw tegen uw activiteitenpercentage.

**Commissievrij.** Bureau Vlieland kan een onderdeel of een factuur met opgave van reden buiten de commissie houden. Verrekent u de commissie zelf op uw factuur aan Bureau Vlieland, dan ontvangt u daarvoor geen commissiefactuur; die verrekening geldt dan als afrekening.

**Commissiefactuur.** Na uitvoering stuurt Bureau Vlieland u een commissiefactuur, waar nodig gebundeld over meerdere onderdelen, met btw over het commissiebedrag. De betaaltermijn is 14 dagen. U vindt de factuur en de bijbehorende regels in het partnerportaal onder Facturatie, Commissiefacturen. Een correctie verloopt via een creditnota.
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
