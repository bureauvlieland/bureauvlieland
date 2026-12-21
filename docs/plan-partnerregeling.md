# Plan: één partnerregeling met bijlagen

Status: onderzoek en voorstel 17 december 2026; keuzes van Erwin en bouw op
18 december 2026 (zie Voortgang). Publiceren blijft handwerk in Systeem,
Partnerafspraken en doet Erwin zelf.

## Voortgang

**18 december 2026.** Migratie
`20261220100000_partnerregeling-kader-en-bijlagen.sql`: voegt het kader
`partnerregeling` toe als concept (bereik alle partners, ingang 1 januari
2027) en zet de drie bestaande concepten om in de bijlagen A, B en C, met
nieuwe titel, samenvatting, tekst en ingang 1 januari 2027. De migratie
raakt alleen rijen met status concept en versie 1; sleutels blijven
`commissie-activiteiten`, `commissie-logies` en `wedding_referral`. Dezelfde
migratie maakt een staffel van de soort evenement aan met de bedragen en
ingangsdatum van de eerste bruiloftsstaffel (keuze 13), zodat de melding
"rekent met de bruiloftsstaffel" verdwijnt en eerdere
evenementsdoorverwijzingen hetzelfde bedrag houden. Geen wijziging in
`src/lib`, edge functions of triggers. Test in
`src/lib/__tests__/partnerAgreements.test.ts` ("partnerregeling met
bijlagen"): het kader sorteert op titel vóór de bijlagen, een partner ziet
het kader plus alleen de bijlagen van zijn soort, elk document heeft een
eigen akkoord en de blokkade blijft tot alles akkoord is, de percentagevelden
blijven aan de commissiesleutels hangen. De migratie is in productie in een
teruggedraaide transactie geprobeerd (vier titels, één evenementenstaffel);
productie is daarna ongewijzigd. Niet gedaan: de partnermailing
(`partnermailing-januari-2027.html`) spreekt nog van "de afspraken per
partnertype"; de waarschuwing in het doorverwijsdialoog toont de titel in
kleine letters ("partnerregeling, bijlage c: ...").

Keuzes van Erwin (18 december 2026), bij de nummers onder Vragen: (1)
migratie; (2) titels akkoord; (3) één ingangsdatum, 1 januari 2027; (4) niet
zelf verrekenen tenzij schriftelijk afgesproken; (5) onbepaalde tijd,
opzegtermijn twee maanden, en boekingen en doorverwijzingen van vóór het
einde worden nagekomen ook als de uitvoering later valt; (6) tariefwijziging een
maand vooraf; (7) meldplicht en controlerecht opnemen, toerekening 18
maanden; (8) niet omzeilen, geen exclusiviteit en privacy alle drie; (9)
definities akkoord; (10) boottochten zijn zeehondentochten en soortgelijke
excursies (15%), vervoer is taxi of bus (20%); (11) alle drie; (12) alle
vier; (13) evenementen volgen de bruiloftsstaffel, staffel via de migratie;
(14) bijlage C geldt ook voor alle eerdere doorverwijzingen; (15) alle vijf;
(16) fiscale tekst ongewijzigd.

## Wat er nu is

Stand in de productiedatabase op 17 december 2026:

| Sleutel | Titel | Status | Geldt voor | Ingang | Akkoorden |
|---|---|---|---|---|---|
| `commissie-activiteiten` | Commissieafspraak activiteiten | concept | activiteitenpartners | 1 januari 2027 | 0 |
| `commissie-logies` | Commissieafspraak logies | concept | logiespartners | 1 januari 2027 | 0 |
| `wedding_referral` | Doorverwijsregeling bruiloften | concept | partners die doorverwijzingen ontvangen | 1 oktober 2026 | 0 |

- Geen enkele afspraak is gepubliceerd, er is geen akkoord en er is geen
  publicatiemail of herinnering verstuurd. Er zijn dus geen akkoorden of
  versies die verloren kunnen gaan: alle drie de teksten zijn nog versie 1 in
  concept en mogen worden aangepast.
- De activiteitentekst in de database wijkt af van de migratie: de zin over
  zelf verrekenen is in de admin vervangen door "We vragen u niet zelf de
  commissie op uw factuuur met ons ter verrekenen." (daar staan de twee
  tikfouten). De logiestekst zegt nog het omgekeerde: "Verrekent u de
  commissie zelf op uw factuur aan Bureau Vlieland, dan ontvangt u daarvoor
  geen commissiefactuur." Dat is een keuze voor Erwin (zie Vragen).
- Partners: 13 logiespartners, 36 activiteitenaanbieders (waarvan 1
  doorverwijzingen ontvangt) en 2 met beide rollen; op 7
  activiteitenaanbieders na hebben ze allemaal een portaalaccount.
- Doorverwijsvergoeding: er is één staffel, voor bruiloften (350 / 550 / 750,
  meerdaags 250, ingang 1 januari 2026). Een staffel voor evenementen bestaat
  nog niet; een geboekt evenement rekent dan met de bruiloftsstaffel en de
  admin meldt dat. De kaart "Staffel evenementen" om er een aan te maken
  bestaat al.

### Wat de afsprakenmodule al kan (en dus niet gebouwd hoeft te worden)

- **Akkoord per document en per versie.** Een akkoord
  (`partner_agreement_acceptances`) hangt aan één rij van
  `partner_agreements`, en zo'n rij is één sleutel plus één versie. Per
  partner en per versie kan er één akkoord zijn, met kopie van de tekst,
  tijdstip, gebruiker en e-mailadres. Een kader plus drie bijlagen zijn vier
  rijen met elk een eigen sleutel en eigen versienummering. Een nieuwe versie
  van alleen de logiesbijlage raakt het kader en de andere bijlagen niet.
  Dit is precies wat gevraagd is; er hoeft niets aan het akkoordproces te
  veranderen.
- **Bereik per document.** `applies_to` kent `all`, `activity_partners`,
  `accommodation_partners` en `wedding_referral_partners`. Het kader krijgt
  `all`, de bijlagen houden hun huidige bereik.
- **Portaal.** De pagina Afspraken toont alle geldende documenten met elk een
  eigen leesvinkje en akkoordknop; de blokkade ("Voordat u verder kunt")
  blijft staan tot alle documenten akkoord zijn. De werkbankmelding noemt de
  open documenten bij titel.
- **Publiceren, mailen, herinneren** werken per document en blijven
  ongewijzigd.
- **Percentages doorzetten.** De velden voor percentages in de sheet en het
  doorzetten naar het profiel bij akkoord werken op sleutels die met
  `commissie` beginnen. Zolang de twee commissiebijlagen hun sleutel houden,
  blijft dat werken.
- **Doorverwijsdialoog.** De waarschuwing "partner heeft de regeling nog niet
  geaccepteerd" kijkt naar de sleutel `wedding_referral`. Blijft die sleutel
  de sleutel van de bijlage doorverwijzing, dan werkt de waarschuwing ook
  voor evenementen (het dialoog gebruikt dezelfde controle voor beide
  soorten).

## Voorstel: alleen wat nodig is

### 1. Teksten als data, geen nieuwe structuur

De opzet "kader plus bijlagen" past in het bestaande model: vier documenten
met elk een eigen sleutel en versie. Er komt geen koppeltabel, geen nieuw
veld en geen nieuw scherm.

- **Nieuw document** `partnerregeling` (het kader), bereik alle actieve
  partners, status concept.
- **De drie bestaande concepten worden de bijlagen.** Alleen titel, tekst en
  samenvatting veranderen; de sleutels blijven `commissie-activiteiten`,
  `commissie-logies` en `wedding_referral`. Reden: de percentagevelden en het
  doorzetten naar het profiel hangen aan een sleutel die met `commissie`
  begint, en het doorverwijsdialoog controleert op `wedding_referral`.
  Sleutels wijzigen zou code raken zonder dat iemand er iets van merkt.
- **Evenementen** komen in de bijlage doorverwijzing (sleutel
  `wedding_referral`), niet als vierde bijlage. De module kent de soort
  evenement al (`referral_kind`), met eigen mailsjablonen en een eigen
  staffel per soort.
- **Titels** zo kiezen dat het kader bovenaan komt. Portaal en admin sorteren
  op titel; "Partnerregeling" sorteert vóór "Partnerregeling, bijlage A:
  activiteiten". Dat spaart een codewijziging voor de volgorde uit.

Waarom nodig: zonder deze stap is er geen kader en staan de algemene
bepalingen drie keer, net anders geformuleerd.

### 2. Hoe de teksten in de database komen

Twee mogelijkheden; mijn voorkeur is de eerste.

- **Migratie** die het kader toevoegt en de drie concepten bijwerkt, net als
  bij de eerdere afspraken. De migratie werkt alleen rijen bij met status
  concept, zodat een gepubliceerde versie nooit wordt overschreven. Voordeel:
  de teksten staan in de repo, zijn na te lezen en reproduceerbaar, en de
  tikfouten gaan in één keer mee. Nadeel: een wijziging die u daarna in de
  admin doet, staat niet in de repo (dat is nu bij de activiteitentekst ook
  zo).
- **Plakken in de admin** via Bewerken op elk concept en Nieuwe afspraak voor
  het kader. Geen code nodig, maar vier lange teksten met de hand.

### 3. Staffel evenementen

Geen code. Zodra u de evenementsvergoeding hebt bepaald, maakt u in de admin
onder Doorverwijzingen een staffel van de soort evenement aan (de kaart
bestaat). Tot die tijd rekent een geboekt evenement met de bruiloftsstaffel
en zegt de admin dat erbij. De tekst van de bijlage verwijst naar "de staffel
voor evenementen"; de bedragen vult u in.

### 4. Wat niet verandert

Akkoordproces, blokkade in het portaal, publicatiemail, herinnering na 14
dagen, commissieberekening, grondslagen, facturatie, partnerprofielen,
standaardpercentages per periode, het doorzetten van percentages bij akkoord.
Niets in `src/lib`, de edge functions of de triggers.

### 5. Kleine dingen die wel meegaan

- `docs/plan-partnerafspraken-commissie.md` en
  `docs/plan-bruiloftsdoorverwijzingen.md` krijgen een verwijzing naar dit
  plan, zodat de documentatie klopt.
- `partnermailing-januari-2027.html` zegt "De afspraken per partnertype
  (activiteiten, catering en vervoer, logies en f&b) leest u in het portaal
  onder Afspraken." Dat kan "de partnerregeling met de bijlage voor uw soort
  samenwerking" worden. Alleen als u wilt; de mailing is nog niet verstuurd.
- Een test die vastlegt dat kader en bijlagen in de verwachte volgorde
  verschijnen en dat een partner met beide rollen kader plus twee bijlagen
  ziet. Dat is een test op bestaande logica met de nieuwe titels; geen
  nieuwe code.

### 6. Stappen na uw akkoord

1. Teksten definitief maken (uw keuzes uit de lijst hieronder verwerken).
2. Migratie schrijven, lokaal nakijken op markdown en spelling, test
   toevoegen, vitest en typecheck draaien.
3. Documentatie bijwerken, pull request, preview. Publiceren blijft handwerk
   in Systeem, Partnerafspraken en doet u zelf.

## Vragen en keuzes voor Erwin

Zonder antwoord bouw ik niets dat van het antwoord afhangt.

**Opzet**

1. Migratie of plakken in de admin (voorstel 2)? Besloten 18 december: migratie.
2. Titels. Voorstel: "Partnerregeling Bureau Vlieland" en "Partnerregeling,
   bijlage A: activiteiten, catering en vervoer", "bijlage B: logies",
   "bijlage C: doorverwijzing van bruiloften en evenementen". Akkoord, of
   andere namen?
3. Ingangsdatum van kader en bijlagen. De commissiebijlagen staan op 1
   januari 2027, de doorverwijsbijlage op 1 oktober 2026. Eén datum voor
   alles, of de doorverwijsbijlage eerder (terugwerkende kracht, zie 14)?

**Kader**

4. Verrekenen door de partner. De activiteitentekst zegt nu "wij vragen u
   niet zelf te verrekenen", de logiestekst staat het toe. De code kent beide
   wegen (vaste lijst commissievrije partners, en een veld voor wat de
   leverancier zelf verrekent). Wat wordt de regel in het kader: nooit zelf
   verrekenen, alleen na schriftelijke afspraak, of vrij?
5. Looptijd en opzegging: opnemen? En welke opzegtermijn? (De
   bruiloftstekst zegt nu een maand.)
6. Wijzigingstermijn voor tarieven: opnemen? Hoeveel dagen of maanden vooraf
   kondigt Bureau Vlieland een nieuwe bijlage aan?
7. Meldplicht en controlerecht voor rechtstreekse boekingen van via ons
   aangebrachte groepen: opnemen, alleen voor activiteiten en doorverwijzing?
   En welke toerekeningstermijn (hoelang blijft een groep "van Bureau
   Vlieland")? Nu staat er voor activiteiten geen termijn en voor
   doorverwijzingen 18 maanden.
8. Niet omzeilen, privacy, geen exclusiviteit tenzij schriftelijk: elk
   opnemen ja of nee? In de concepttekst staan ze als keuze gemarkeerd.
9. Definities: akkoord met de lijst in het concept, aanvullingen?

**Bijlage activiteiten**

10. "Vervoer" en "boottocht" uitschrijven zoals in het concept? Nu geldt 15%
    voor boottochten en catering, 20% voor de rest; welke vervoersvormen
    horen bij 15% en welke bij 20%?
11. Grondslag zonder organisatiefee, annulering naar rato, en geen prijs
    onder die van Bureau Vlieland voor via ons aangebrachte groepen: elk ja
    of nee? Dit zijn tekstbepalingen; de berekening verandert niet.

**Bijlage logies**

12. Btw-tarief niet vast in de tekst ("het verlaagde btw-tarief voor logies"
    in plaats van 9 procent), rangorde van de grondslag uitschrijven,
    aansluitende annuleringsvoorwaarden, vermelding als organisator bij
    ontvangst: elk ja of nee? De paragraaf "Klanten" (rechtstreekse
    boekingen tellen mee) vervalt volgens uw uitgangspunt; dat heb ik al
    gedaan.

**Bijlage doorverwijzing**

13. De eventsvergoeding: dezelfde staffel als bruiloften, of eigen bedragen?
    En de staffel aanmaken in de admin doet u zelf, of zal ik dat na uw
    opgave doen?
14. Terugwerkende kracht: geldt de bijlage voor doorverwijzingen van vóór de
    ingangsdatum (de bruiloften die al zijn doorverwezen)? Zo ja, vanaf welke
    datum?
15. Geen reactie op de lijst na het seizoen binnen 14 dagen geldt als
    geboekt; bewijs bij "al bekend"; definities van daggasten en meerdaags;
    niet exclusief; referentie bij anonimiseren: elk ja of nee?
16. Fiscale behandeling (btw over de vergoeding) bespreekt u met uw
    accountant; de tekst zegt nu "exclusief btw" en "met btw over het
    commissiebedrag". Laat ik dat zo staan tot u anders zegt?

## Concepttekst kader

Dit zijn de concepten van 17 december, voor de keuzes. De definitieve
teksten staan in de migratie
`20261220100000_partnerregeling-kader-en-bijlagen.sql`; bij verschil geldt
de migratie. Wat hieronder tussen [KEUZE] en [/KEUZE] staat, is volgens de
keuzes hierboven opgenomen of weggelaten; [IN TE VULLEN] is ingevuld.

Sleutel `partnerregeling`, versie 1, geldt voor alle actieve partners,
ingang [IN TE VULLEN].

Samenvatting: "Eerste versie: het kader dat voor alle partners gelijk is.
De tarieven en de grondslag per soort samenwerking staan in de bijlagen."

---

Deze partnerregeling geldt tussen Bureau Vlieland en u als partner. Zij
beschrijft wat voor alle partners gelijk is. Wat per soort samenwerking
verschilt, de tarieven en de grondslag, staat in een bijlage. U geeft in het
partnerportaal apart akkoord op deze regeling en op elke bijlage die voor u
geldt.

## 1. Opbouw en rangorde

- Deze regeling is het kader. De bijlagen zijn: bijlage A voor activiteiten,
  catering en vervoer; bijlage B voor logies; bijlage C voor het doorverwijzen
  van bruiloften en evenementen. Welke bijlagen voor u gelden, hangt af van
  uw soort samenwerking en ziet u in het portaal onder Afspraken.
- Spreekt een bijlage iets anders af dan deze regeling, dan gaat de bijlage
  voor. Een afwijkend percentage dat in uw partnerprofiel staat, gaat voor op
  de bijlage. Een afspraak die wij apart en schriftelijk met u maken, gaat
  voor op het profiel.
- Elke tekst heeft een versienummer. Een wijziging is een nieuwe versie; de
  versie waarop u akkoord gaf, blijft bewaard.

## 2. Definities

- **Bureau Vlieland**: de organisator die groepsprogramma's op Vlieland
  verkoopt en daarvoor bij partners inkoopt of aanvragen doorverwijst.
- **Partner**: het bedrijf dat via het partnerportaal met Bureau Vlieland
  samenwerkt.
- **Groep**: de klant van Bureau Vlieland voor wie een programma, verblijf of
  activiteit wordt geboekt.
- **Boeking via Bureau Vlieland**: een onderdeel, verblijf of activiteit die
  Bureau Vlieland voor een groep bij u inkoopt en aan de groep factureert.
- **Doorverwijzing**: een aanvraag die Bureau Vlieland niet zelf uitvoert en
  per e-mail aan u doorgeeft, zoals beschreven in bijlage C.
- **Grondslag**: het bedrag exclusief btw waarover de commissie of vergoeding
  wordt berekend. De bijlage zegt per soort welk bedrag dat is.
- **Portaal**: het partnerportaal op bureauvlieland.nl, waar u afspraken
  leest en accepteert en uw facturen vindt.
- **Boekingsdatum**: de dag waarop de groep het onderdeel of het verblijf
  goedkeurt; zonder goedkeuring de dag waarop de aanvraag is aangemaakt.
  Welke versie van een bijlage geldt, bepaalt de boekingsdatum.

## 3. Wat Bureau Vlieland doet

- Werving en eerste contact met de groep, voorstel en programma.
- Eén aanspreekpunt en één factuur voor de groep, inclusief betaling en de
  afhandeling bij annulering.
- Afstemming van aantallen, tijden en wijzigingen tot aan de uitvoering.

## 4. Akkoord in het portaal

- U leest deze regeling en de bijlagen in het portaal en geeft daar akkoord.
  Wij leggen vast wie akkoord gaf, wanneer, op welke versie en met welke
  tekst.
- Zolang een gepubliceerde tekst op uw akkoord wacht, is de rest van het
  portaal niet beschikbaar. Wilt u eerst overleggen, neem dan contact met ons
  op; wij kunnen het akkoord tijdelijk uitstellen.

## 5. Afrekening en facturatie

- Commissie en vergoedingen worden berekend over bedragen exclusief btw en op
  centen afgerond. Over het commissiebedrag rekenen wij btw.
- Na uitvoering stuurt Bureau Vlieland u een commissiefactuur, waar nodig
  gebundeld over meerdere onderdelen. De betaaltermijn is 14 dagen. U vindt de
  factuur in het portaal onder Facturatie, Commissiefacturen. Een correctie
  verloopt via een creditnota.
- Bureau Vlieland kan een onderdeel, boeking of factuur met opgave van reden
  buiten de commissie houden.
- [KEUZE vraag 4] Wij vragen u de commissie niet zelf te verrekenen op uw
  factuur aan Bureau Vlieland. [/KEUZE] of [KEUZE] Verrekent u de commissie
  volgens een schriftelijke afspraak zelf op uw factuur aan Bureau Vlieland,
  dan ontvangt u daarvoor geen commissiefactuur. [/KEUZE]

## 6. Wijzigingen

- Een nieuwe versie van deze regeling of van een bijlage publiceren wij in
  het portaal en kondigen wij per e-mail aan. [KEUZE vraag 6] Een wijziging
  van tarieven kondigen wij ten minste [IN TE VULLEN] vooraf aan. [/KEUZE]
- Een nieuwe versie geldt voor boekingen met een boekingsdatum op of na de
  ingangsdatum. Lopende offertes en eerdere boekingen houden de versie die
  toen gold.

## 7. Looptijd en opzegging

- [KEUZE vraag 5] Deze regeling geldt voor onbepaalde tijd. Beide partijen
  kunnen haar schriftelijk opzeggen met een termijn van [IN TE VULLEN].
  Boekingen en doorverwijzingen van vóór het einde blijven onder de regeling
  vallen. [/KEUZE]
- Na het seizoen van 2027 evalueren wij de regeling en de bijlagen samen.

## 8. Omgang met elkaar

- [KEUZE vraag 8, niet omzeilen] Een groep die via Bureau Vlieland bij u is
  aangebracht, blijft klant van Bureau Vlieland. U benadert zo'n groep niet
  om een volgende boeking buiten Bureau Vlieland om te sluiten. Wat dit
  betekent voor rechtstreekse boekingen, staat per soort in de bijlage.
  [/KEUZE]
- [KEUZE vraag 8, exclusiviteit] Deze regeling geeft geen exclusiviteit.
  Bureau Vlieland werkt met meerdere partners en u werkt met wie u wilt.
  Exclusiviteit spreken wij alleen apart en schriftelijk af. [/KEUZE]
- [KEUZE vraag 8, privacy] Gegevens van groepen en gasten die u van Bureau
  Vlieland ontvangt, gebruikt u alleen voor de boeking of aanvraag waarvoor
  ze zijn gedeeld en behandelt u vertrouwelijk. Bureau Vlieland bewaart
  gegevens niet langer dan nodig. [/KEUZE]
- [KEUZE vraag 7, meldplicht] Voor activiteiten en doorverwijzingen geldt een
  meldplicht voor rechtstreekse boekingen van via ons aangebrachte groepen
  binnen [IN TE VULLEN] na de laatste boeking of doorverwijzing. Bureau
  Vlieland mag daarvoor om inzage in de boekingsbevestiging vragen. De
  bijlage werkt dit uit. Voor logies geldt geen meldplicht. [/KEUZE]

---

## Concepttekst bijlage A: activiteiten, catering en vervoer

Sleutel `commissie-activiteiten` (blijft), versie 1, geldt voor
activiteitenpartners, ingang 1 januari 2027, percentages in de sheet:
activiteiten 20.

Samenvatting: "Eerste versie als bijlage bij de partnerregeling: de
commissie en de grondslag voor activiteiten, catering en vervoer, met ingang
van 1 januari 2027."

---

Deze bijlage hoort bij de partnerregeling van Bureau Vlieland en geldt voor
activiteiten, catering en vervoer die Bureau Vlieland voor een groep bij u
inkoopt. Wat hier niet staat, staat in de partnerregeling.

## 1. Commissie

- Standaardcommissie: **20%** van de grondslag exclusief btw van elk
  onderdeel dat via Bureau Vlieland wordt geboekt.
- Voor boottochten en catering geldt **15%**.
- Bij een exclusiviteitsafspraak voor een categorie activiteiten geldt
  **25%**. Die afspraak leggen wij apart en schriftelijk vast.
- Een afwijkend percentage in uw partnerprofiel gaat voor op deze bijlage.

[KEUZE vraag 10] Onder **vervoer** verstaan wij het vervoer van de groep op
het eiland, zoals [IN TE VULLEN: bus, huifkar, fietsen]. Onder **boottocht**
verstaan wij een vaartocht met de groep als activiteit, zoals [IN TE VULLEN:
robbentocht, zeehondentocht, vaartocht naar de Richel], en niet de
veerdienst. [/KEUZE]

## 2. Grondslag

- De grondslag is het bedrag exclusief btw van de inkoopfactuur die u voor
  het onderdeel bij Bureau Vlieland indient, of die Bureau Vlieland voor u
  registreert. Is er geen inkoopfactuur, dan geldt de verkoopprijs exclusief
  btw die Bureau Vlieland voor het onderdeel aan de groep rekent. Een factuur
  die u rechtstreeks aan de gast richt, telt op dezelfde manier mee.
- [KEUZE vraag 11] De organisatiefee die Bureau Vlieland de groep rekent,
  hoort niet bij de grondslag. [/KEUZE]
- Wijkt uw inkoopfactuur meer dan € 5 of meer dan 2 procent af van de
  verkoopprijs, dan kijkt Bureau Vlieland de regel na voordat het factureert.
  Bureau Vlieland kan per onderdeel de verkoopprijs als grondslag kiezen.
- Een inkoopfactuur die aan een project hangt maar niet aan een afzonderlijk
  onderdeel, telt voor het hele bedrag exclusief btw tegen het
  activiteitenpercentage.
- Afdrachten aan derden, zoals Staatsbosbeheer, blijven buiten de grondslag
  als ze als aparte regel op uw inkoopfactuur staan en niet aan de groep
  worden doorbelast.

## 3. Annulering

- [KEUZE vraag 11] Annuleert de groep en brengt u volgens uw
  annuleringsvoorwaarden een deel van de prijs in rekening, dan geldt de
  commissie naar rato over dat bedrag. Brengt u niets in rekening, dan is
  geen commissie verschuldigd. [/KEUZE]

## 4. Groepen die via Bureau Vlieland zijn aangebracht

- Een groep die via Bureau Vlieland is aangebracht, blijft bij herhaling een
  klant van Bureau Vlieland. Rechtstreekse boekingen van zo'n groep bij u
  vallen onder deze bijlage.
- [KEUZE vraag 7] U meldt zo'n rechtstreekse boeking aan Bureau Vlieland
  binnen [IN TE VULLEN] na de bevestiging aan de groep, met datum, aantal
  deelnemers en bedrag. Bureau Vlieland factureert daarover de commissie van
  deze bijlage en mag om inzage in de bevestiging vragen. Dit geldt tot
  [IN TE VULLEN] na de laatste boeking via Bureau Vlieland. [/KEUZE]
- [KEUZE vraag 11] Voor een groep die via Bureau Vlieland is aangebracht,
  rekent u rechtstreeks geen lagere prijs dan de prijs die Bureau Vlieland
  voor hetzelfde onderdeel rekent. [/KEUZE]

## 5. Ingang

- Deze bijlage geldt voor boekingen met een boekingsdatum op of na 1 januari
  2027. Lopende offertes en boekingen van voor die datum houden het oude
  percentage.

---

## Concepttekst bijlage B: logies

Sleutel `commissie-logies` (blijft), versie 1, geldt voor logiespartners,
ingang 1 januari 2027, percentages in de sheet: logies 15, f&b 8 (sinds
21 december versie 2 met logies 10, zie plan-partnerafspraken-commissie.md).

Samenvatting: "Eerste versie als bijlage bij de partnerregeling: de
commissie en de grondslag voor logies en f&b, met ingang van 1 januari 2027."

---

Deze bijlage hoort bij de partnerregeling van Bureau Vlieland en geldt voor
groepen met overnachting die Bureau Vlieland bij u onderbrengt. Wat hier niet
staat, staat in de partnerregeling.

## 1. Hoe wij samenwerken

- Bureau Vlieland brengt groepen met overnachting naar Vlieland. Bureau
  Vlieland vraagt bij een of meer accommodaties een offerte aan en legt die
  aan de groep voor; de groep kiest zelf uit die offertes.
- Kiest de groep uw offerte, dan factureert Bureau Vlieland de groep en
  koopt het verblijf bij u in. U factureert Bureau Vlieland en niet de groep.
- Bureau Vlieland geeft aantallen, kamerindeling en wijzigingen door volgens
  de afgesproken termijnen en vermeldt uw accommodatie in het programma.
- [KEUZE vraag 12] Bij ontvangst van de groep noemt u Bureau Vlieland als
  organisator. [/KEUZE]

## 2. Commissie

- **15%** over de logies exclusief btw.
- **8%** over de food & beverage exclusief btw die de groep in uw
  accommodatie afneemt: ontbijt, lunch, diner, zaalhuur en consumpties,
  inclusief de verplichte afname per persoon. Dit wordt achteraf berekend op
  basis van de definitieve rekening van de groep.
- Een afwijkend percentage in uw partnerprofiel gaat voor op deze bijlage.
  Voor een afzonderlijk onderdeel kan Bureau Vlieland een eigen percentage
  vastleggen, ook 0 procent.

## 3. Grondslag

- De commissie wordt berekend over bedragen exclusief btw, per onderdeel van
  de boeking. De logies worden teruggerekend tegen [KEUZE vraag 12] het
  btw-tarief dat voor logies geldt [/KEUZE] (nu: het logiestarief van 9
  procent); elke f&b-post en elk ander extra onderdeel tegen het eigen
  btw-tarief. Toeristenbelasting telt niet mee.
- U stuurt Bureau Vlieland binnen 14 dagen na vertrek van de groep de
  definitieve rekening of een specificatie van logies en f&b.
- [KEUZE vraag 12, rangorde] De grondslag is, in deze volgorde: (1) uw
  rekening zoals Bureau Vlieland die regel voor regel in het voorstel aan de
  groep heeft verwerkt; (2) is de rekening niet zo verwerkt, het bedrag
  exclusief btw van uw inkoopfactuur; (3) zonder inkoopfactuur het voorstel
  zoals Bureau Vlieland dat aan de groep rekende. [/KEUZE]
- Wijkt uw rekening meer dan € 5 of meer dan 2 procent af van het voorstel,
  dan kijkt Bureau Vlieland de boeking na voordat het factureert.
- Over de logies geldt het logiespercentage, over f&b het f&b-percentage en
  over andere extra onderdelen het percentage voor extra's.

## 4. Facturatie

- Bureau Vlieland factureert de commissie na afloop van het verblijf, met een
  regel per onderdeel: de logies en de afzonderlijke f&b-posten, elk met het
  eigen percentage. Verder geldt de partnerregeling.

## 5. Annulering

- Bij annulering van de groep geldt de commissie over het bedrag dat u
  volgens uw annuleringsvoorwaarden in rekening brengt en aan Bureau Vlieland
  factureert.
- [KEUZE vraag 12] Uw annuleringsvoorwaarden voor de groep sluiten aan op de
  voorwaarden die Bureau Vlieland met de groep hanteert; wijken zij af, dan
  stemmen wij dat bij de boeking af. [/KEUZE]

## 6. Ingang

- Deze bijlage geldt voor boekingen met een boekingsdatum op of na 1 januari
  2027. Lopende offertes houden de bestaande afspraak.

(Vervallen ten opzichte van de huidige tekst: de paragraaf "Klanten" over
rechtstreekse boekingen, volgens uw uitgangspunt dat er bij logies geen
meldplicht of toerekening is. De zin over zelf verrekenen is naar het kader
verhuisd, zie vraag 4.)

---

## Concepttekst bijlage C: doorverwijzing van bruiloften en evenementen

Sleutel `wedding_referral` (blijft), versie 1, geldt voor partners die
doorverwijzingen ontvangen, ingang [IN TE VULLEN, vraag 3 en 14].

Samenvatting: "Eerste versie als bijlage bij de partnerregeling: de
vergoeding en de werkwijze bij doorverwezen bruiloften en evenementen."

---

Deze bijlage hoort bij de partnerregeling van Bureau Vlieland en geldt voor
bruiloften en evenementen die Bureau Vlieland naar u doorverwijst. Wat hier
niet staat, staat in de partnerregeling.

## 1. Wat wij doorverwijzen

- Bureau Vlieland organiseert zelf geen bruiloften. Een bruiloftsaanvraag die
  bij Bureau Vlieland binnenkomt, verwijzen wij door.
- Een aanvraag voor een **evenement** dat Bureau Vlieland niet zelf
  organiseert, kunnen wij ook doorverwijzen. Evenementen die Bureau Vlieland
  zelf organiseert, zoals de Vuurtorenloop en de Amusetour, vallen niet onder
  deze bijlage; daarvoor gelden de bijlagen A en B.
- De doorverwijzing gaat per e-mail aan de klant (het bruidspaar of de
  organisator), met u in cc. De datum van die e-mail is de **datum
  doorverwezen**. U neemt daarna zelf contact op met de klant.
- [KEUZE vraag 15, niet exclusief] Bureau Vlieland kan een aanvraag ook naar
  een andere partner doorverwijzen en bepaalt per aanvraag wie hem krijgt.
  [/KEUZE]

## 2. Klant al bij u bekend

- Was de klant al vóór de doorverwijzing met u in contact, dan meldt u dat
  **binnen vijf werkdagen** na de doorverwijsmail aan Bureau Vlieland via de
  link in die mail, met de datum van het eerste contact. Blijft die melding
  uit, dan geldt de aanvraag als doorverwijzing van Bureau Vlieland.
- [KEUZE vraag 15, bewijs] Op verzoek laat u zien waaruit het eerdere contact
  blijkt, bijvoorbeeld een e-mail of offerte van vóór de datum doorverwezen.
  [/KEUZE]
- Wie het eerst aantoonbaar contact had, heeft de klant.

## 3. Vergoeding

Per geboekte bruiloft of geboekt evenement dat via Bureau Vlieland is
doorverwezen, betaalt u een vaste vergoeding, exclusief btw, op basis van het
aantal daggasten.

Bruiloften:

| Daggasten | Vergoeding |
|---|---|
| tot en met 50 | € 350 |
| 51 tot en met 100 | € 550 |
| meer dan 100 | € 750 |

Voor een meerdaagse bruiloft komt daar € 250 bij.

Evenementen [IN TE VULLEN, vraag 13]:

| Daggasten | Vergoeding |
|---|---|
| tot en met [..] | € [..] |
| [..] tot en met [..] | € [..] |
| meer dan [..] | € [..] |

Voor een meerdaags evenement komt daar € [..] bij.

- [KEUZE vraag 15, definities] **Daggasten** zijn alle gasten die op de
  hoofddag aanwezig zijn, ongeacht of zij overnachten. **Meerdaags** is een
  bruiloft of evenement waarvan het programma bij u meer dan één
  kalenderdag beslaat. [/KEUZE]
- De staffel die geldt op de datum doorverwezen blijft voor die
  doorverwijzing gelden. Een wijziging van de staffel kondigt Bureau Vlieland
  vooraf aan en geldt alleen voor nieuwe doorverwijzingen.

## 4. Looptijd van een doorverwijzing

- Een doorverwijzing geldt **18 maanden** na de datum doorverwezen. Boekt de
  klant binnen die termijn bij u, dan is de vergoeding verschuldigd, ook als
  de bruiloft of het evenement zelf later plaatsvindt.

## 5. Melden en controleren

- U laat Bureau Vlieland weten wanneer een doorverwezen klant boekt, met de
  datum, het aantal daggasten en of het meerdaags is, uiterlijk bij de
  bevestiging aan de klant.
- Na het seizoen stuurt Bureau Vlieland een lijst van doorverwijzingen
  waarvan de datum voorbij is. U bevestigt binnen 14 dagen per doorverwijzing
  of die geboekt is, niet is doorgegaan of nog open staat. [KEUZE vraag 15]
  Reageert u niet binnen 14 dagen, dan geldt de doorverwijzing als geboekt
  met de aantallen die bij Bureau Vlieland bekend zijn. [/KEUZE]

## 6. Facturatie

- Bureau Vlieland factureert de vergoeding na de boeking, of gebundeld na het
  seizoen. Verder geldt de partnerregeling (betaaltermijn 14 dagen, portaal,
  creditnota).
- Wordt een geboekte bruiloft of een geboekt evenement geannuleerd voordat
  het plaatsvindt en brengt u de klant daarvoor geen kosten in rekening, dan
  vervalt de vergoeding; een al betaalde vergoeding wordt gecrediteerd.

## 7. Gegevens van de klant

- U gebruikt de gegevens van de klant alleen voor deze aanvraag en behandelt
  ze vertrouwelijk. Bureau Vlieland bewaart de gegevens van de doorverwijzing
  niet langer dan nodig en anonimiseert ze na afronding. [KEUZE vraag 15]
  Het referentienummer van de doorverwijzing blijft bestaan, zodat beide
  partijen de vergoeding kunnen terugvinden. [/KEUZE]

## 8. Ingang

- Deze bijlage geldt voor doorverwijzingen met een datum doorverwezen op of
  na [IN TE VULLEN]. [KEUZE vraag 14] Doorverwijzingen van bruiloften vanaf
  [IN TE VULLEN] vallen er ook onder, volgens de staffel die op de datum
  doorverwezen gold. [/KEUZE]

(Opzegging staat niet meer in deze bijlage maar in het kader, vraag 5.)
