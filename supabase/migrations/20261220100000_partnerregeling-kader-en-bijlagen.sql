-- Eén partnerregeling met bijlagen (docs/plan-partnerregeling.md).
--
-- De drie conceptafspraken (commissie activiteiten, commissie logies,
-- doorverwijzing bruiloften) worden bijlagen bij één kader, de
-- partnerregeling. Het kader bevat wat voor alle partners gelijk is; een
-- bijlage alleen de tarieven en de grondslag van die soort samenwerking.
-- Elk document houdt een eigen sleutel en versie, zodat een partner per
-- document en per versie akkoord geeft (bestaande module, niets nieuws).
--
-- De sleutels van de bijlagen blijven: de percentagevelden en het doorzetten
-- naar het profiel hangen aan een sleutel die met `commissie` begint, en het
-- doorverwijsdialoog controleert op `wedding_referral`.
--
-- De migratie raakt alleen rijen met status concept en versie 1; een
-- gepubliceerde versie wordt nooit overschreven. Op 17 december 2026 waren
-- alle drie concept zonder akkoorden.
--
-- Keuzes van Erwin (18 december 2026): ingang 1 januari 2027 voor alles;
-- niet zelf verrekenen tenzij schriftelijk afgesproken; onbepaalde tijd met
-- opzegtermijn twee maanden, gemaakte boekingen worden nagekomen; tariefwijziging 1 maand vooraf; meldplicht en controlerecht
-- met toerekening 18 maanden (activiteiten en doorverwijzing, niet logies);
-- niet omzeilen, privacy en geen exclusiviteit; boottochten zijn
-- zeehondentochten en soortgelijke excursies, vervoer is taxi of bus;
-- evenementen volgen de bruiloftsstaffel; bijlage C geldt ook voor
-- doorverwijzingen van voor de ingangsdatum.

-- 1. Kader -----------------------------------------------------------------------

insert into public.partner_agreements (key, version, title, summary, body_markdown, effective_from, applies_to, status)
values (
  'partnerregeling',
  1,
  'Partnerregeling Bureau Vlieland',
  'Eerste versie: het kader dat voor alle partners gelijk is. De tarieven en de grondslag per soort samenwerking staan in de bijlagen.',
  $md$
Deze partnerregeling geldt tussen Bureau Vlieland en u als partner. Zij beschrijft wat voor alle partners gelijk is. Wat per soort samenwerking verschilt, de tarieven en de grondslag, staat in een bijlage. U geeft in het partnerportaal apart akkoord op deze regeling en op elke bijlage die voor u geldt.

## 1. Opbouw en rangorde

- Deze regeling is het kader. De bijlagen zijn: bijlage A voor activiteiten, catering en vervoer; bijlage B voor logies; bijlage C voor het doorverwijzen van bruiloften en evenementen. Welke bijlagen voor u gelden, hangt af van uw soort samenwerking en ziet u in het portaal onder Afspraken.
- Spreekt een bijlage iets anders af dan deze regeling, dan gaat de bijlage voor. Een afwijkend percentage dat in uw partnerprofiel staat, gaat voor op de bijlage. Een afspraak die wij apart en schriftelijk met u maken, gaat voor op het profiel.
- Elke tekst heeft een versienummer. Een wijziging is een nieuwe versie; de versie waarop u akkoord gaf, blijft bewaard.

## 2. Definities

- **Bureau Vlieland**: de organisator die groepsprogramma's op Vlieland verkoopt en daarvoor bij partners inkoopt of aanvragen doorverwijst.
- **Partner**: het bedrijf dat via het partnerportaal met Bureau Vlieland samenwerkt.
- **Groep**: de klant van Bureau Vlieland voor wie een programma, verblijf of activiteit wordt geboekt.
- **Boeking via Bureau Vlieland**: een onderdeel, verblijf of activiteit die Bureau Vlieland voor een groep bij u inkoopt en aan de groep factureert.
- **Doorverwijzing**: een aanvraag die Bureau Vlieland niet zelf uitvoert en per e-mail aan u doorgeeft, zoals beschreven in bijlage C.
- **Grondslag**: het bedrag exclusief btw waarover de commissie of vergoeding wordt berekend. De bijlage zegt per soort welk bedrag dat is.
- **Portaal**: het partnerportaal op bureauvlieland.nl, waar u afspraken leest en accepteert en uw facturen vindt.
- **Boekingsdatum**: de dag waarop de groep het onderdeel of het verblijf goedkeurt; zonder goedkeuring de dag waarop de aanvraag is aangemaakt. Welke versie van een bijlage geldt, bepaalt de boekingsdatum.

## 3. Wat Bureau Vlieland doet

- Werving en eerste contact met de groep, voorstel en programma.
- Eén aanspreekpunt en één factuur voor de groep, inclusief betaling en de afhandeling bij annulering.
- Afstemming van aantallen, tijden en wijzigingen tot aan de uitvoering.

## 4. Akkoord in het portaal

- U leest deze regeling en de bijlagen in het portaal en geeft daar akkoord. Wij leggen vast wie akkoord gaf, wanneer, op welke versie en met welke tekst.
- Zolang een gepubliceerde tekst op uw akkoord wacht, is de rest van het portaal niet beschikbaar. Wilt u eerst overleggen, neem dan contact met ons op; wij kunnen het akkoord tijdelijk uitstellen.

## 5. Afrekening en facturatie

- Commissie en vergoedingen worden berekend over bedragen exclusief btw en op centen afgerond. Over het commissiebedrag rekenen wij btw.
- Na uitvoering stuurt Bureau Vlieland u een commissiefactuur, waar nodig gebundeld over meerdere onderdelen. De betaaltermijn is 14 dagen. U vindt de factuur in het portaal onder Facturatie, Commissiefacturen. Een correctie verloopt via een creditnota.
- Bureau Vlieland kan een onderdeel, boeking of factuur met opgave van reden buiten de commissie houden.
- U verrekent de commissie niet zelf op uw factuur aan Bureau Vlieland, tenzij wij dat schriftelijk met u hebben afgesproken. In dat geval ontvangt u daarvoor geen commissiefactuur.

## 6. Wijzigingen

- Een nieuwe versie van deze regeling of van een bijlage publiceren wij in het portaal en kondigen wij per e-mail aan. Een wijziging van tarieven kondigen wij ten minste een maand voor de ingangsdatum aan.
- Een nieuwe versie geldt voor boekingen met een boekingsdatum op of na de ingangsdatum. Lopende offertes en eerdere boekingen houden de versie die toen gold.

## 7. Looptijd en opzegging

- Deze regeling geldt voor onbepaalde tijd. Beide partijen kunnen haar schriftelijk opzeggen met een opzegtermijn van twee maanden.
- Boekingen en doorverwijzingen die vóór het einde van de regeling zijn gemaakt, worden nagekomen zoals afgesproken, ook als de uitvoering na het einde van de regeling valt. De commissie of vergoeding die daaruit volgt, blijft verschuldigd.
- Na het seizoen van 2027 evalueren wij de regeling en de bijlagen samen.

## 8. Omgang met elkaar

- Een groep die via Bureau Vlieland bij u is aangebracht, blijft klant van Bureau Vlieland. U benadert zo'n groep niet om een volgende boeking buiten Bureau Vlieland om te sluiten.
- Voor activiteiten en doorverwijzingen geldt een meldplicht: boekt een groep of klant die via Bureau Vlieland bij u is aangebracht binnen 18 maanden na de laatste boeking of doorverwijzing rechtstreeks bij u, dan meldt u dat aan Bureau Vlieland en geldt daarover de commissie of vergoeding van de bijlage. Bureau Vlieland mag daarvoor om inzage in de boekingsbevestiging vragen. De bijlagen A en C werken dit uit. Voor logies geldt geen meldplicht.
- Deze regeling geeft geen exclusiviteit. Bureau Vlieland werkt met meerdere partners en u werkt met wie u wilt. Exclusiviteit spreken wij alleen apart en schriftelijk af.
- Gegevens van groepen en gasten die u van Bureau Vlieland ontvangt, gebruikt u alleen voor de boeking of aanvraag waarvoor ze zijn gedeeld en behandelt u vertrouwelijk. Bureau Vlieland bewaart gegevens niet langer dan nodig.
$md$,
  '2027-01-01',
  'all',
  'draft'
)
on conflict (key, version) do nothing;

-- 2. Bijlage A: activiteiten, catering en vervoer ---------------------------------

update public.partner_agreements
   set title = 'Partnerregeling, bijlage A: activiteiten, catering en vervoer',
       summary = 'Eerste versie als bijlage bij de partnerregeling: de commissie en de grondslag voor activiteiten, catering en vervoer, met ingang van 1 januari 2027.',
       effective_from = '2027-01-01',
       body_markdown = $md$
Deze bijlage hoort bij de partnerregeling van Bureau Vlieland en geldt voor activiteiten, catering en vervoer die Bureau Vlieland voor een groep bij u inkoopt. Wat hier niet staat, staat in de partnerregeling.

## 1. Commissie

- Standaardcommissie: **20%** van de grondslag exclusief btw van elk onderdeel dat via Bureau Vlieland wordt geboekt. Dit geldt ook voor vervoer.
- Voor boottochten en catering geldt **15%**.
- Bij een exclusiviteitsafspraak voor een categorie activiteiten geldt **25%**. Die afspraak leggen wij apart en schriftelijk vast.
- Een afwijkend percentage in uw partnerprofiel gaat voor op deze bijlage.

Onder **boottochten** verstaan wij zeehondentochten en soortgelijke excursies per boot met de groep; de veerdienst valt er niet onder. Onder **vervoer** verstaan wij het vervoer van de groep op het eiland per taxi of bus.

## 2. Grondslag

- De grondslag is het bedrag exclusief btw van de inkoopfactuur die u voor het onderdeel bij Bureau Vlieland indient, of die Bureau Vlieland voor u registreert. Is er geen inkoopfactuur, dan geldt de verkoopprijs exclusief btw die Bureau Vlieland voor het onderdeel aan de groep rekent. Een factuur die u rechtstreeks aan de gast richt, telt op dezelfde manier mee.
- De organisatiefee die Bureau Vlieland de groep rekent, hoort niet bij de grondslag.
- Wijkt uw inkoopfactuur meer dan € 5 of meer dan 2 procent af van de verkoopprijs, dan kijkt Bureau Vlieland de regel na voordat het factureert. Bureau Vlieland kan per onderdeel de verkoopprijs als grondslag kiezen.
- Een inkoopfactuur die aan een project hangt maar niet aan een afzonderlijk onderdeel, telt voor het hele bedrag exclusief btw tegen het activiteitenpercentage.
- Afdrachten aan derden, zoals Staatsbosbeheer, blijven buiten de grondslag als ze als aparte regel op uw inkoopfactuur staan en niet aan de groep worden doorbelast.

## 3. Annulering

- Annuleert de groep en brengt u volgens uw annuleringsvoorwaarden een deel van de prijs in rekening, dan geldt de commissie naar rato over dat bedrag. Brengt u niets in rekening, dan is geen commissie verschuldigd.

## 4. Groepen die via Bureau Vlieland zijn aangebracht

- Een groep die via Bureau Vlieland is aangebracht, blijft bij herhaling een klant van Bureau Vlieland. Boekt zo'n groep binnen 18 maanden na de laatste boeking via Bureau Vlieland rechtstreeks bij u, dan valt die boeking onder deze bijlage.
- U meldt zo'n rechtstreekse boeking aan Bureau Vlieland, uiterlijk bij de bevestiging aan de groep, met datum, aantal deelnemers en bedrag. Bureau Vlieland factureert daarover de commissie van deze bijlage en mag om inzage in de bevestiging vragen.
- Voor een groep die via Bureau Vlieland is aangebracht, rekent u rechtstreeks geen lagere prijs dan de prijs die Bureau Vlieland voor hetzelfde onderdeel rekent.

## 5. Ingang

- Deze bijlage geldt voor boekingen met een boekingsdatum op of na 1 januari 2027. Lopende offertes en boekingen van voor die datum houden het oude percentage.
$md$
 where key = 'commissie-activiteiten' and version = 1 and status = 'draft';

-- 3. Bijlage B: logies --------------------------------------------------------------

update public.partner_agreements
   set title = 'Partnerregeling, bijlage B: logies',
       summary = 'Eerste versie als bijlage bij de partnerregeling: de commissie en de grondslag voor logies en f&b, met ingang van 1 januari 2027.',
       effective_from = '2027-01-01',
       body_markdown = $md$
Deze bijlage hoort bij de partnerregeling van Bureau Vlieland en geldt voor groepen met overnachting die via Bureau Vlieland bij u verblijven. Wat hier niet staat, staat in de partnerregeling.

## 1. Hoe wij samenwerken

- Bureau Vlieland brengt groepen met overnachting naar Vlieland. Bureau Vlieland vraagt bij een of meer accommodaties een offerte aan en legt die aan de groep voor; de groep kiest zelf uit die offertes.
- Kiest de groep uw offerte, dan factureert Bureau Vlieland de groep en koopt het verblijf bij u in. U factureert Bureau Vlieland en niet de groep.
- Bureau Vlieland geeft aantallen, kamerindeling en wijzigingen door volgens de afgesproken termijnen en vermeldt uw accommodatie in het programma.
- Bij ontvangst van de groep noemt u Bureau Vlieland als organisator.

## 2. Commissie

- **15%** over de logies exclusief btw.
- **8%** over de food & beverage exclusief btw die de groep in uw accommodatie afneemt: ontbijt, lunch, diner, zaalhuur en consumpties, inclusief de verplichte afname per persoon. Dit wordt achteraf berekend op basis van de definitieve rekening van de groep.
- Een afwijkend percentage in uw partnerprofiel gaat voor op deze bijlage. Voor een afzonderlijk onderdeel kan Bureau Vlieland een eigen percentage vastleggen, ook 0 procent.

## 3. Grondslag

- De commissie wordt berekend over bedragen exclusief btw, per onderdeel van de boeking. De logies worden teruggerekend tegen het btw-tarief dat voor logies geldt; elke f&b-post en elk ander extra onderdeel tegen het eigen btw-tarief. Toeristenbelasting telt niet mee.
- U stuurt Bureau Vlieland binnen 14 dagen na vertrek van de groep de definitieve rekening of een specificatie van logies en f&b.
- De grondslag is, in deze volgorde: (1) uw rekening zoals Bureau Vlieland die regel voor regel in het voorstel aan de groep heeft verwerkt; (2) is de rekening niet zo verwerkt, het bedrag exclusief btw van uw inkoopfactuur; (3) zonder inkoopfactuur het voorstel zoals Bureau Vlieland dat aan de groep rekende.
- Wijkt uw rekening meer dan € 5 of meer dan 2 procent af van het voorstel, dan kijkt Bureau Vlieland de boeking na voordat het factureert.
- Over de logies geldt het logiespercentage, over f&b het f&b-percentage en over andere extra onderdelen het percentage voor extra's.

## 4. Facturatie

- Bureau Vlieland factureert de commissie na afloop van het verblijf, met een regel per onderdeel: de logies en de afzonderlijke f&b-posten, elk met het eigen percentage. Verder geldt de partnerregeling.

## 5. Annulering

- Bij annulering van de groep geldt de commissie over het bedrag dat u volgens uw annuleringsvoorwaarden in rekening brengt en aan Bureau Vlieland factureert.
- Uw annuleringsvoorwaarden voor de groep sluiten aan op de voorwaarden die Bureau Vlieland met de groep hanteert; wijken zij af, dan stemmen wij dat bij de boeking af.

## 6. Ingang

- Deze bijlage geldt voor boekingen met een boekingsdatum op of na 1 januari 2027. Lopende offertes houden de bestaande afspraak.
$md$
 where key = 'commissie-logies' and version = 1 and status = 'draft';

-- 4. Bijlage C: doorverwijzing van bruiloften en evenementen ------------------------

update public.partner_agreements
   set title = 'Partnerregeling, bijlage C: doorverwijzing van bruiloften en evenementen',
       summary = 'Eerste versie als bijlage bij de partnerregeling: de vergoeding en de werkwijze bij doorverwezen bruiloften en evenementen, ook voor eerdere doorverwijzingen.',
       effective_from = '2027-01-01',
       body_markdown = $md$
Deze bijlage hoort bij de partnerregeling van Bureau Vlieland en geldt voor bruiloften en evenementen die Bureau Vlieland naar u doorverwijst. Wat hier niet staat, staat in de partnerregeling.

## 1. Wat wij doorverwijzen

- Bureau Vlieland organiseert zelf geen bruiloften. Een bruiloftsaanvraag die bij Bureau Vlieland binnenkomt, verwijzen wij door.
- Een aanvraag voor een **evenement** dat Bureau Vlieland niet zelf organiseert, kunnen wij ook doorverwijzen. Evenementen die Bureau Vlieland zelf organiseert, zoals de Vuurtorenloop en de Amusetour, vallen niet onder deze bijlage; daarvoor gelden de bijlagen A en B.
- De doorverwijzing gaat per e-mail aan de klant (het bruidspaar of de organisator), met u in cc. De datum van die e-mail is de **datum doorverwezen**. U neemt daarna zelf contact op met de klant.
- Deze bijlage is niet exclusief: Bureau Vlieland kan een aanvraag ook naar een andere partner doorverwijzen en bepaalt per aanvraag wie hem krijgt.

## 2. Klant al bij u bekend

- Was de klant al vóór de doorverwijzing met u in contact, dan meldt u dat **binnen vijf werkdagen** na de doorverwijsmail aan Bureau Vlieland via de link in die mail, met de datum van het eerste contact. Blijft die melding uit, dan geldt de aanvraag als doorverwijzing van Bureau Vlieland.
- Op verzoek laat u zien waaruit het eerdere contact blijkt, bijvoorbeeld een e-mail of offerte van vóór de datum doorverwezen.
- Wie het eerst aantoonbaar contact had, heeft de klant.

## 3. Vergoeding

Per geboekte bruiloft of geboekt evenement dat via Bureau Vlieland is doorverwezen, betaalt u een vaste vergoeding, exclusief btw, op basis van het aantal daggasten. Voor bruiloften en evenementen geldt dezelfde staffel:

| Daggasten | Vergoeding |
|---|---|
| tot en met 50 | € 350 |
| 51 tot en met 100 | € 550 |
| meer dan 100 | € 750 |

Voor een meerdaagse bruiloft of een meerdaags evenement komt daar € 250 bij.

- **Daggasten** zijn alle gasten die op de hoofddag aanwezig zijn, ongeacht of zij overnachten. **Meerdaags** is een bruiloft of evenement waarvan het programma bij u meer dan één kalenderdag beslaat.
- De staffel die geldt op de datum doorverwezen blijft voor die doorverwijzing gelden. Een wijziging van de staffel kondigt Bureau Vlieland vooraf aan en geldt alleen voor nieuwe doorverwijzingen.

## 4. Looptijd van een doorverwijzing

- Een doorverwijzing geldt **18 maanden** na de datum doorverwezen. Boekt de klant binnen die termijn bij u, dan is de vergoeding verschuldigd, ook als de bruiloft of het evenement zelf later plaatsvindt.

## 5. Melden en controleren

- U laat Bureau Vlieland weten wanneer een doorverwezen klant boekt, met de datum, het aantal daggasten en of het meerdaags is, uiterlijk bij de bevestiging aan de klant. Bureau Vlieland mag om inzage in de bevestiging vragen.
- Na het seizoen stuurt Bureau Vlieland een lijst van doorverwijzingen waarvan de datum voorbij is. U bevestigt binnen 14 dagen per doorverwijzing of die geboekt is, niet is doorgegaan of nog open staat. Reageert u niet binnen 14 dagen, dan geldt de doorverwijzing als geboekt met de aantallen die bij Bureau Vlieland bekend zijn.

## 6. Facturatie

- Bureau Vlieland factureert de vergoeding na de boeking, of gebundeld na het seizoen. Verder geldt de partnerregeling.
- Wordt een geboekte bruiloft of een geboekt evenement geannuleerd voordat het plaatsvindt en brengt u de klant daarvoor geen kosten in rekening, dan vervalt de vergoeding; een al betaalde vergoeding wordt gecrediteerd.

## 7. Gegevens van de klant

- U gebruikt de gegevens van de klant alleen voor deze aanvraag en behandelt ze vertrouwelijk. Bureau Vlieland bewaart de gegevens van de doorverwijzing niet langer dan nodig en anonimiseert ze na afronding. Het referentienummer van de doorverwijzing blijft bestaan, zodat beide partijen de vergoeding kunnen terugvinden.

## 8. Ingang

- Deze bijlage geldt vanaf 1 januari 2027 en ook voor alle doorverwijzingen die Bureau Vlieland vóór die datum naar u heeft gedaan, volgens de staffel die op de datum doorverwezen gold.
$md$
 where key = 'wedding_referral' and version = 1 and status = 'draft';

-- 5. Staffel evenementen: dezelfde bedragen als bruiloften --------------------------
--
-- Tot nu toe viel een geboekt evenement terug op de bruiloftsstaffel, met een
-- melding in de admin. Met een eigen staffel van de soort evenement, met
-- dezelfde ingangsdatum en bedragen als de eerste bruiloftsstaffel, verdwijnt
-- die melding en houdt elke eerdere evenementsdoorverwijzing hetzelfde bedrag.

insert into public.wedding_referral_fee_schedules (referral_kind, effective_from, tiers, multi_day_surcharge, note)
select 'event', w.effective_from, w.tiers, w.multi_day_surcharge,
       'Evenementen volgen de bruiloftsstaffel (partnerregeling, bijlage C). Bedragen excl. btw.'
  from public.wedding_referral_fee_schedules w
 where w.referral_kind = 'wedding'
   and w.effective_from = (select min(effective_from) from public.wedding_referral_fee_schedules where referral_kind = 'wedding')
   and not exists (select 1 from public.wedding_referral_fee_schedules e where e.referral_kind = 'event');
