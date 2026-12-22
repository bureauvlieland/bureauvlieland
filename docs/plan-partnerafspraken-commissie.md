# Plan: partnerafspraken over de commissie

Status: onderzoek en plan 9 december 2026; de twee conceptafspraken staan in
migratie `20261209120000_partnerafspraken-commissie.sql` (versie 1, ingang
1 januari 2027, status concept). Alle vijf fasen gebouwd op 9 december, de
herinnering na 14 dagen op 10 december, akkoord verplicht op 16 december
(zie Voortgang). Publiceren blijft handwerk in Systeem, Partnerafspraken.

## Voortgang

**Normtarief en de ingestelde commissie geldt (22 december 2026).** Besluit
Erwin: de bijlage is de norm (20 procent, 15 voor boottochten en catering,
25 bij exclusiviteit), maar wat een partner werkelijk betaalt staat in het
profiel en de bestaande 10 procent loopt door tot het januarigesprek. De
partner moet zien "normaal betaalt u 15%, met u is 10% afgesproken".
Migratie `20261222100000_commissie-normtarief-en-ingestelde-commissie.sql`:
`partners.standard_commission_percentage` (normtarief activiteiten volgens
bijlage A, leeg = het algemene percentage; alleen een beheerder, in de
admin een keuzelijst onder "Commissie activiteiten"; rekent nergens mee),
alle actieve activiteitenpartners zonder eigen percentage krijgen 10 in
het profiel (Bureau Vlieland zelf niet; 0 en 15 blijven staan), Neptunus
krijgt normtarief 15 (overig bootvervoer), net als de boot- en
cateringpartners Zeehondentochten, Rederij Noordgat, Vliehors Expres, Isla
Vlieland, Eetwinkeltje van Renee, Havenpaviljoen De Dining, Gerrit de
Oesterman, TSM Horeca, Old Salt Gin en Brouwerij Fortuna (niet Vlieland
Outdoor Center), en de akkoordtrigger maakt geen
taak `commission_agreement_mismatch` meer: afwijken van de bijlage is nu de
regel. `compareCommissionTerms` neemt het normtarief als `agreed` voor
activiteiten (getest). Het portaal: de pagina Afspraken toont per soort
"vanaf 1 januari 2027 10% met u afgesproken; normaal betaalt u volgens deze
bijlage 15%" en, zolang de bijlage nog niet ingaat, "Tot die datum geldt
10%"; Instellingen toont "10% (afgesproken; normaal 15%)" of bij een leeg
veld "10% (standaard), vanaf 1 januari 2027 20%" (`nextCommissionPeriod`
in `commissionDefaults.ts`, getest). Daarnaast een raster in Instellingen,
Commissies, onder de standaardperiodes: `PartnerCommissionGrid` met per
actieve partner activiteiten, normtarief, logies, f&b en extra's, leeg =
standaard met de standaard van vandaag als placeholder, opslaan per
gewijzigde rij (logica in `lib/partnerCommissionGrid.ts`, getest; bekeken
met nagespeelde Supabase-antwoorden in Playwright).

**Percentages altijd zichtbaar bij de bijlage (21 december 2026).** Vraag
Erwin: bij Neptunus stond niets, omdat de notitie alleen bij een afwijking
verscheen. De pagina Afspraken toont nu onder elke commissiebijlage het
blok "Wat voor <partner> geldt" met per soort het percentage dat geldt:
"gelijk aan de bijlage" of "eigen afspraak, vastgelegd in uw partnerprofiel;
de bijlage noemt N%".

**Logies standaard 10 procent (21 december 2026).** Migratie
`20261221130000_commissie-logies-standaard-10.sql`: de periode 2027 in
`commission_defaults` gaat voor logies van 15 naar 10 (activiteiten 20 en
f&b 8 blijven), bijlage B krijgt versie 2 met 10 procent en
`commission_terms {lodging 10, fb 8}`, direct gepubliceerd zonder mail
(niemand had versie 1 geaccepteerd), en de profielen van Seeduyn en De
Wadden worden weer leeg. Reden: de vier grootste hotels (WestCord drie keer,
Badhotel Bruin) zaten al op 10, en Island Events kon bijlage B met 15 niet
accepteren. Enige afwijking die overblijft: Badhotel Bruin 0 procent f&b.

**Eigen afspraak zichtbaar vóór het akkoord (21 december 2026).** Island
Events (WestCord) kon niet akkoord gaan op bijlage B omdat daar 15 procent
logies staat terwijl hun afspraak 10 en 8 is, en het profiel achter de
akkoordpoort zit. De pagina Afspraken in het portaal vergelijkt nu de
`commission_terms` van elke afspraak met het profiel van de partner
(`compareCommissionTerms` in `src/lib/partnerAgreements.ts`, getest;
`useCurrentPartner` laadt de vier percentagevelden mee) en toont onder de
tekst de notitie "Uw eigen afspraak gaat voor" met per soort het eigen
percentage in plaats van dat uit de bijlage. De vergelijking leest voor f&b
nu `fb_commission_percentage` (fase 3) en valt pas daarna terug op extra's;
`compareAgreedCommission` in de admin en bij Account gebruikt dezelfde
functie. Profielen van WestCord (Seeduyn en De Wadden), Badhotel Bruin en
De Bazuin zijn op 20 december gezet met migratie
`20261220140000_commissie-partnerafspraken-dec-2026.sql`.

**Partnerregeling met bijlagen (18 december 2026).** De twee
commissieafspraken zijn bijlagen A en B geworden bij één kader, de
partnerregeling; zie `docs/plan-partnerregeling.md`. Sleutels, percentages
en het doorzetten bij akkoord zijn ongewijzigd.

**Fase 1 (9 december 2026).** Migratie
`20261210100000_partnerafspraken-bereik-partnertype.sql`: `applies_to` kent
`accommodation_partners` en `activity_partners`,
`partner_agreement_applies()` beslist op `partner_type` (`both` telt voor
beide, leeg als activiteitenaanbieder), en de twee concepten heten nu
`commissie-activiteiten` (activiteitenpartners) en `commissie-logies`
(logiespartners). De sleutelnormalisatie staat als `normalizeAgreementKey`
in `src/lib/partnerAgreements.ts` en laat een liggend streepje staan, zodat
"Nieuwe versie" onder dezelfde sleutel blijft; `appliesToPartner` kent de
twee nieuwe bereiken, `useAgreementPartners` en `useCurrentPartner` laden
`partner_type` mee. Tests in `partnerAgreements.test.ts`.

**Fase 2 (9 december 2026).** `send-partner-mailing` heeft een tweede
modus: met `agreementId` bepaalt de function zelf tekst en ontvangers. De
tekst komt uit `_shared/partnerAgreementMail.ts` (zuiver, met Deno-tests):
onderwerp "Nieuwe afspraak: …" of "Nieuwe versie van de afspraak: …",
titel, ingangsdatum, de samenvatting als "Wat is er veranderd", een knop
naar `/partner/afspraken`, in de u-vorm; de function wikkelt hem in
`wrapEmailHtml` en personaliseert `{{partner_name}}`. Ontvangers zijn de
actieve partners waarvoor de afspraak geldt (`agreementAppliesToPartner`,
dezelfde regel als in de database) met portaalaccount en e-mailadres;
partners zonder account komen terug als `withoutAccount`. Elke mail wordt
gelogd als `partner_agreement_published` met `related_partner_id`,
`agreement_id` in de metadata en een idempotentiesleutel per afspraak en
partner; `findRecentIdempotentSend` (venster 30 dagen) slaat partners over
die deze versie al kregen, zodat nog eens mailen veilig is. In de admin:
"Publiceren" is "Publiceren en mailen" (`usePublishPartnerAgreement`:
eerst de status, dan de mail; mislukt de mail, dan blijft de publicatie
staan en zegt de toast dat), "Opnieuw publiceren" vraagt met of zonder
mail, een gepubliceerde versie heeft de knop "Partners mailen" (of "Nog
niet gemailde partners mailen"), en onder de status staat hoeveel partners
de mail kregen (`usePartnerAgreementMailSummaries`, `agreementMailSummaries`
met test).

**Akkoord verplicht (16 december 2026).** Vraag Erwin: de partners krijgen
één eigen mailing (ontwikkelingen, visie, werkwijze, presentatie bijwerken,
afspraak inplannen) en geen aparte publicatiemail; wie inlogt, moet eerst
akkoord geven en kan het portaal anders niet gebruiken; de voorwaarden
blijven bespreekbaar in het gesprek. Gebouwd: (1) het publicatiedialoog
heeft naast "Publiceren en mailen" nu ook "Publiceren zonder mail"; mailen
kan later alsnog met "Partners mailen". (2) `agreementGate` in
`src/lib/partnerAgreements.ts` (getest): zolang een gepubliceerde afspraak
voor de partner op akkoord wacht (nieuw of nieuwe versie), stuurt
`PartnerLayout` elke portaalpagina door naar `/partner/afspraken`; die
pagina toont bovenaan "Voordat u verder kunt" met het contactadres. Een
beheerder die meekijkt wordt nooit geblokkeerd. De ingangsdatum telt niet:
een afspraak met ingang 1 januari blokkeert vanaf publicatie, zodat de
partner hem ziet zodra hij inlogt. (3) Noodroute: migratie
`20261219100000_partnerafspraken-akkoord-verplicht.sql` voegt
`partners.agreements_deferred_until` toe; in de admin staat het veld
"Akkoord op afspraken uitgesteld tot en met" onder de commissievelden van
het partnerprofiel. Tot en met die datum mag de partner zonder akkoord
verder (de pagina Afspraken meldt dat), daarna blokkeert het portaal weer.
Alleen een beheerder mag het veld zetten (uitbreiding van de bestaande
trigger `partners_protect_agreed_commission`). Niet geblokkeerd: partners
zonder portaalaccount, die krijgen ook geen mailing; de herinnering na 14
dagen blijft lopen. Volgorde voor Erwin: PR mergen en de backend-deploy
afwachten, de twee afspraken publiceren zonder mail, dan de mailing
versturen via de partnerlijst.

**Herinnering na 14 dagen (10 december 2026).** Eigen dagelijkse job, niet
via de digest: edge function `send-agreement-reminders` (service role, geen
JWT, `dryRun` mogelijk), ingepland met migratie
`20261214100000_partnerafspraken-herinnering.sql` op 07:15 UTC. De selectie
is puur en getest in `_shared/partnerAgreementMail.ts`
(`agreementRemindersDue`): per sleutel alleen de laatste gepubliceerde
versie, minimaal 14 dagen na `published_at`, alleen actieve partners in het
bereik met account en e-mailadres die deze versie nog niet accepteerden. De
mail (`buildAgreementReminderMail`, u-vorm) noemt het aantal dagen, de
versie en de ingangsdatum en linkt naar het portaal. Elke partner krijgt per
versie hooguit één herinnering: idempotentiesleutel
`partner-agreement-reminder-<afspraak>-<partner>` met een venster van een
jaar. Logging in `email_log` als `partner_agreement_reminder`; de admin telt
het mee in de rij van de afspraak ("N herinnerd"). Tests in
`send-agreement-reminders/reminders.test.ts`.

**Fase 5 (9 december 2026).** Migratie
`20261211100000_commissie-standaardpercentages.sql`: één instelling
`commission_defaults` (categorie Commissies, openbaar) met periodes
`[{from, activity, lodging, fb}]`: vanaf 2000 overal 10, vanaf 1 januari
2027 20 / 15 / 8. De twee dode instellingen zijn verwijderd. Het profielveld
`commission_percentage` mag leeg zijn (geen NOT NULL en geen kolomstandaard
meer, ook niet op `accommodation_commission_percentage`); leeg betekent
"volg de standaard". Partners op 10 zijn naar leeg gezet; actieve partners
op 15 (de oude kolomstandaard) krijgen een todo `commission_rate_review`.
`sync_item_invoice_fields` zet het percentage niet meer op 0 als profiel en
onderdeel leeg zijn: het onderdeel blijft `pending` zonder bedrag en de
rekenmodule rekent met de standaard. Logica in
`_shared/commissionDefaults.ts` (`parseCommissionDefaults`,
`commissionPeriodFor`, `defaultCommissionRate`, `isLaterPeriod`; voor de
peildatum geldt de laatste periode met ingangsdatum op of voor die dag) en
`_shared/commissionRates.ts` (`resolveCommissionRate(partner, kind, {
defaults, bookingDate })`: profiel eerst, dan de periode; zonder context de
oude 10). De reconciliatie krijgt per onderdeel de boekingsdatum
(`customer_approved_at`, anders `customer_accepted_at`), per logiesofferte
`selected_at` anders de aanvraagdatum, en voor een losse inkoopfactuur de
boekingsdatum van het project, anders de factuurdatum; elke regel draagt
`rateSource`, `bookingDate`, `ratePeriodFrom` en `newRate`. Tests in
`commissionDefaults.test.ts` en `commissionReconciliation.test.ts`
("standaardpercentage op de boekingsdatum", met een geval over de
jaargrens). Edge functions: `send-accommodation-quote-request` stempelt een
leeg profiel als leeg in plaats van 10; `apply-purchase-invoice-to-lodging`,
`register-partner-invoice` en `bulk-invite-partners` halen de terugval uit
de instelling (`_shared/commissionDefaultsLoader.ts`); `get-partner-dashboard`
geeft het effectieve percentage van vandaag terug met de bron. Schermen:
Instellingen, Commissies toont `CommissionDefaultsEditor` (tabel met
periodes, "geldt nu", toevoegen en verwijderen); het partnerprofiel in de
admin laat de twee velden leeg als standaard en toont het percentage van
vandaag als placeholder; de partnerlijst zet een sterretje achter een
standaardpercentage; het Inkoopfacturen-overzicht rekent losse facturen met
de instelling; de werklijst toont "Geboekt <datum>" met "standaardpercentage"
en de pill "Nieuw tarief" op regels waarvoor een latere periode geldt; het
portaal toont "(standaard)" bij Account en in de handleiding. Niet gebouwd:
het f&b-percentage telt pas mee met fase 3 (extra's volgen tot die tijd het
logiespercentage).

**Fase 4 (9 december 2026).** Migratie
`20261212100000_partnerafspraken-commissie-doorzetten.sql`:
`partner_agreements.commission_terms jsonb` (bv. `{"activity":20}` of
`{"lodging":15,"fb":8}`; de twee concepten hebben die waarden gekregen) en
op `partners` de velden `agreed_commission_terms`, `agreed_commission_at`
en `agreed_commission_agreement_id`. De bestaande trigger na een akkoord
maakt nog steeds de werkbanktaak "akkoord" en zet daarnaast de percentages
met het tijdstip van akkoord in het profiel. De rekenvelden veranderen
niet: het profiel blijft leidend. Wijkt een gevuld profielveld af van de
afspraak, dan komt er een taak `commission_agreement_mismatch` ("Profiel
wijkt af van afspraak") met de afwijking per soort; een leeg profielveld
volgt de standaard van fase 5 en levert geen taak op. Een trigger op
`partners` laat de drie `agreed_`-velden alleen door de akkoordtrigger (of
een beheerder) veranderen, zodat een partner ze niet zelf kan zetten.
Frontend: `isCommissionAgreementKey`, `parseCommissionTerms`,
`commissionTermsSummary` en `compareAgreedCommission` in
`src/lib/partnerAgreements.ts` (getest); de sheet toont bij een sleutel die
met `commissie` begint drie percentagevelden en slaat ze op; de lijst in
Systeem, Partnerafspraken toont de percentages achter de versie;
`AgreedCommissionSummary` staat onder de commissievelden van het
partnerprofiel in de admin ("Akkoord op <titel>, versie 1 op <datum>:
…", met in amber de afwijkingen) en in het portaal onder Commissie bij
Account in de u-vorm.

**Fase 3 (9 december 2026).** Migratie
`20261213100000_commissie-logies-fb-grondslag.sql`:
`partners.fb_commission_percentage` en op `accommodation_quotes` de velden
`fb_base_excl_vat`, `fb_base_source` (`purchase_invoice` of `manual`) en
`fb_base_note`. Geen aparte instelling: het f&b-percentage zit al in
`commission_defaults` (fase 5). `commissionRates.ts` kent de soort `fb`
(eigen f&b-percentage, anders extra's, anders kamer, anders de standaard van
de periode) en `commissionKindForExtra(category)`.
`calculateLodgingCommission` rekent een extra met categorie `fb` tegen het
f&b-percentage en levert het component `fb`; een gevulde f&b-grondslag uit
de partnerfactuur wordt één component "F&b" en de losse f&b-extra's van de
offerte vervallen dan (faciliteiten en vervoer blijven eigen componenten).
De reconciliatie geeft `fbRate` en `fb_base_excl_vat` door en zet
`fbBaseSource` op de regel; de werklijst toont de pill "F&b handmatig" bij
een correctie, "Gesplitst tarief" blijft, en de factuurregels volgen de
componenten (kamer, f&b, extra's als aparte regels bij verschillende
percentages). `apply-purchase-invoice-to-lodging` stempelt per extra het
percentage van de categorie en schrijft na het toepassen de som van alle
f&b-regels uit partnerfacturen op de offerte naar `fb_base_excl_vat` met
bron `purchase_invoice`; een handmatige correctie blijft staan.
`lodgingExtraCategory` kent de woorden uit de afspraak (consumpties,
arrangement, verplichte afname, dranken, high tea, minibar) en leest ook
het label uit het btw-overzicht van de scan ("Eten en drinken", "Food &
beverage"). In het werkblad staat bij "Extra bij: <offerte>" een keuzelijst
met de categorie, voorgevuld uit de omschrijving. De logiesofferte in de
admin toont "F&b volgens partnerfactuur (ex btw)" met de bron; corrigeren
zet de bron op `manual` met een verplichte reden. Het partnerprofiel heeft
het veld "Commissie eten en drinken (f&b)" met de terugval als placeholder;
de partnerlijst toont act. / logies / f&b / extras. Tests in
`lodgingCommission.test.ts`, `commissionRates.test.ts` en
`purchaseLineMatcher.test.ts`. Niet gebouwd: zaalhuur blijft een
faciliteit, ook als het hotel het bij f&b groepeert; de admin kiest dat per
regel in het werkblad.

## Waarom

De commissie staat nu alleen als percentage in het partnerprofiel en als
mondelinge of gemailde afspraak. Vanaf 2027 gaan de standaardpercentages
omhoog (20 procent activiteiten, 15 procent logies, 8 procent f&b) en wil
het bureau dat partners daar in het portaal akkoord op geven, zoals bij de
doorverwijsregeling bruiloften. Daarvoor moet de afsprakenmodule per
partnertype kunnen gelden, moet publiceren een mail opleveren, moet een
logiesfactuur twee grondslagen kennen, en moet een akkoord in het profiel
terechtkomen zonder dat boekingen van voor 1 januari het nieuwe percentage
krijgen.

## Wat er nu is

### Afsprakenmodule

- `partner_agreements` (sleutel, versie, markdown, ingangsdatum,
  `applies_to`, status) en `partner_agreement_acceptances` met kopie van de
  tekst; de trigger weigert een akkoord van een admin en maakt een
  werkbanktaak. `applies_to` kent `all` en `wedding_referral_partners`; de
  RLS-policy voor partners en de trigger leunen op
  `partner_agreement_applies()`.
- Logica in `src/lib/partnerAgreements.ts` (getest): `appliesToPartner`,
  `currentAgreements`, `partnerAgreementState`, matrix en dagen open.
  Hook `usePartnerAgreements.ts`: lezen, opslaan, status zetten (publiceren
  is een update van `status` en `published_at`, niets meer), verwijderen,
  en de portaalkant (accepteren).
- Publiceren stuurt geen mail. De partner ziet de afspraak bij de volgende
  keer dat hij het portaal opent (Account, Afspraken, en een melding op de
  werkbank).

### Commissieberekening (over welk bedrag)

Bronnen: `supabase/functions/_shared/commissionReconciliation.ts`,
`commissionRates.ts`, `lodgingCommission.ts`; de admin leest dezelfde modules
via `src/lib`. Overal is de grondslag exclusief btw.

- **Activiteiten.** Standaardgrondslag is de inkoopfactuur
  (`commission_basis = 'purchase'`, `amount_excl_vat`). Zonder inkoopfactuur
  de verkoopprijs: `quoted_price` is inclusief btw en wordt teruggerekend
  tegen `vat_rate` van het onderdeel. Zijn beide bekend, dan kan de admin per
  regel de verkoopprijs kiezen. Een verschil boven € 5 of 2 procent
  (`DEFAULT_RECON_SETTINGS`) geeft status afwijking; de regel blijft
  factureerbaar. Facturen aan de gast gericht (`billed_to = 'customer'`)
  tellen gewoon mee.
- **Logies.** Per component (`calculateLodgingCommission`): kamerprijs ex
  btw tegen 9 procent, elke extra ex btw tegen het eigen tarief,
  toeristenbelasting buiten de grondslag. Is de eindfactuur met
  `apply-purchase-invoice-to-lodging` op de offerte gezet
  (`purchase_invoice_applied`), dan is de offerte de grondslag en is een
  afwijking uitgesloten. Extra's hebben een categorie (`fb`, `facilities`,
  `transport`, `other`) en elk een eigen `commission_percentage`.
- **Losse inkoopfacturen** zonder onderdeel: activiteitenpercentage over het
  hele bedrag ex btw; bij een verdeelde factuur alleen het verdeelde deel.

### Uitzonderingen in de code

- **Afwijkend percentage per partner.** Drie profielvelden:
  `commission_percentage` (activiteiten), `accommodation_commission_percentage`
  (kamer), `extras_commission_percentage` (extra's, terugval op het
  kamerpercentage). Alles valt terug op 10 (`DEFAULT_RATE`). Een onderdeel
  kan een eigen `commission_percentage` hebben, een extra ook (Badhotel
  Bruin: 10 procent kamer, 0 procent extra's).
- **Instellingen Commissies** (`default_partner_commission`, in de database
  15, en `default_accommodation_commission`, 10) worden door geen enkele
  rekenmodule gelezen. `getCommissionRate` in `src/lib/appSettings.ts`
  heeft geen aanroepers meer. Ze zijn dus nu zonder gevolg; fase 5 geeft ze
  weer een rol.
- **SBB-afdracht komt niet als begrip voor.** Geen kolom, instelling of
  berekening. Het enige dat een afdracht buiten de grondslag houdt is de
  verdeling van een inkoopfactuur: alleen toegewezen regels tellen, een
  niet-doorbelaste regel valt erbuiten. Een onverdeelde factuur telt
  volledig. De activiteitenafspraak is zo geformuleerd.
- **Netto factureren versus commissiefactuur.** Er is geen
  partnerinstelling "verrekent zelf". Wel: de vaste lijst
  `COMMISSION_FREE_PARTNER_IDS` (`rederij`, `bureau`), in de werklijst
  "Verrekend door partner", en `supplier_commission_excl_vat` op de
  inkoopfactuur voor wat de leverancier zelf verrekent (Doeksen). Verder
  `commission_exempt` met reden (edge function `set-commission-exempt`) en
  een percentage van 0.
- **Commissiefactuur.** Per partner gebundeld, btw over de commissie,
  vervaldatum `bureau_payment_term_days` (14) na factuurdatum, in het
  portaal onder Facturatie, Commissiefacturen; correctie via creditnota
  (`docs/plan-commissiefacturen.md`).

### Wat er in de aangeleverde teksten is aangepast

- Activiteiten: "20% van de verkoopprijs" werd "20% van de grondslag
  exclusief btw" met verwijzing naar Afrekening, omdat de code standaard de
  inkoopfactuur neemt. De afrekenparagraaf beschrijft inkoopfactuur,
  terugval op verkoopprijs, afwijkingsgrens, losse facturen, commissievrij
  en de commissiefactuur. De zin over Staatsbosbeheer kreeg de voorwaarde
  "als aparte regel op de inkoopfactuur en niet doorbelast".
- Logies: "één factuur met twee regels" werd "een regel per onderdeel",
  omdat de code een regel per component maakt. De grondslag is uitgeschreven
  (verwerkte rekening in het voorstel, anders inkoopfactuur, anders
  voorstel), met 9 procent voor de kamer en eigen tarieven voor f&b,
  toeristenbelasting erbuiten, en de afwijkingsgrens. Annulering kreeg
  "en aan Bureau Vlieland factureert".
- De percentages 20, 15, 25 en 8 staan nergens in de code; alleen het
  profiel telt. Fase 4 en 5 regelen dat.

## Fase 1: bereik per partnertype

Partners hebben `partner_type` (`activity_provider`, `accommodation`,
`both`). Twee nieuwe waarden voor `applies_to`.

Gebouwd op 9 december, zie Voortgang.

### Datamodel (één migratie)

- Check op `partner_agreements.applies_to` uitbreiden met
  `accommodation_partners` en `activity_partners`.
- `partner_agreement_applies()`: `accommodation_partners` geldt voor
  `accommodation` en `both`, `activity_partners` voor `activity_provider`
  en `both`. De RLS-policy en de akkoordtrigger volgen mee.
- De twee concepten omzetten: `commissie_logies` naar
  `accommodation_partners`, `commissie_activiteiten` naar
  `activity_partners`. Zolang ze concept zijn kan dat met een update in
  dezelfde migratie.

### Logica in `src/lib/` (getest)

- `AgreementAppliesTo` en `APPLIES_TO_LABEL` ("Logiespartners",
  "Activiteitenpartners"); `AgreementPartnerLike` krijgt `partner_type`;
  `appliesToPartner` beslist erop. Tests voor `both` en voor inactieve
  partners.

### Schermen

- `useAgreementPartners` selecteert `partner_type` mee; de sheet toont de
  keuzes via `APPLIES_TO_LABEL`; de matrix op de partnerpagina en in de
  admin volgt automatisch.

## Fase 2: mail bij publiceren

`send-partner-mailing` doet al wat nodig is: admincontrole, actieve
partners met e-mailadres, Mailjet, `logEmail`, `{{variabelen}}` per partner
via `partnerVariables`, en een voorbeeld naar het bureau. Hergebruik dus
die function in plaats van een nieuwe.

Gebouwd op 9 december, zie Voortgang.

### Wat erbij moet

- `send-partner-mailing` krijgt een optionele `agreementId`. Daarmee bepaalt
  de function zelf de ontvangers (dezelfde regel als
  `partner_agreement_applies`, alleen actieve partners met e-mailadres) en
  logt het e-mailtype `partner_agreement_published` met
  `related_partner_id`, zodat de rij van de afspraak later kan tonen wie
  gemaild is. Idempotent op (afspraak, partner) zoals
  `findRecentIdempotentSend` bij commissiefacturen, zodat "Opnieuw
  publiceren" niet dubbel mailt.
- Vaste tekst in `src/content/` met variabelen `{{titel}}`,
  `{{samenvatting}}`, `{{ingangsdatum}}` en een link naar het portaal
  (Account, Afspraken); onderwerp "Nieuwe afspraak: {{titel}}". U-vorm.
- Admin: na een geslaagde publicatie in `useSetPartnerAgreementStatus` de
  function aanroepen; de toast meldt het aantal gemailde partners en wie is
  overgeslagen. Bij "Opnieuw publiceren" eerst de vraag of de mail opnieuw
  moet. In de rij van de afspraak het aantal verstuurde mails uit
  `email_log`.
- Gebouwd op 10 december 2026 (zie Voortgang): een herinnering na 14 dagen
  aan partners die nog open staan, als eigen dagelijkse job in plaats van
  via de digest.

## Fase 3: twee grondslagen voor logiespartners

Gebouwd op 9 december 2026, zie Voortgang. Het oorspronkelijke plan (de
instelling `default_fb_commission` is vervangen door `commission_defaults.fb`
uit fase 5):

De berekening per component bestaat al. Wat ontbreekt is een f&b-grondslag
die niet uit offerte-extra's komt maar uit de definitieve rekening van de
partner, een eigen standaardpercentage ervoor, en een factuur die altijd
twee regels toont.

### Datamodel (één migratie)

- `app_settings`: derde instelling `default_fb_commission` (categorie
  `commission`, "Standaard f&b-commissie logies", 8). `AppSettingsMap`,
  `FALLBACK_SETTINGS` en het instellingenscherm volgen.
- `partners.fb_commission_percentage numeric null`, naast
  `extras_commission_percentage`. F&b is één van de extra-categorieën; de
  terugval wordt: eigen percentage van de extra, anders
  `fb_commission_percentage` voor categorie `fb`, anders
  `extras_commission_percentage`, anders het kamerpercentage.
- `accommodation_quotes.fb_base_excl_vat numeric null` en
  `fb_base_source text` (`purchase_invoice`, `manual`): de f&b-grondslag
  uit de definitieve rekening van de partner. Bron is de partnerfactuur
  (besluit 9 december); handmatig alleen als correctie wanneer de factuur
  geen bruikbare regels heeft.

### Logica (getest)

- `commissionRates.ts`: `getCommissionRate(partner, "fb")` met de terugval
  hierboven; `lodgingCommission.ts` kiest per extra op categorie.
- `calculateLodgingCommission` krijgt een optionele f&b-grondslag; die telt
  als één component `fb` tegen het f&b-percentage en vervangt de losse
  f&b-extra's als hij is ingevuld (anders dubbel). Zonder toegepaste
  partnerfactuur blijft de huidige berekening over de offerte-extra's
  gelden, met de status "Verwacht".
- `commissionInvoiceLines.ts`: voor logies altijd twee regels, "Logies" en
  "F&b", elk met grondslag ex btw en percentage; overige extra's
  (faciliteiten, transport) als derde regel alleen als ze er zijn.

### Schermen

- De partner registreert niets. De logiesfactuur gaat als pdf naar de
  inkoop-inbox, zoals elke inkoopfactuur (`docs/plan-inkoopfacturen-via-inbox.md`).
  De scanner (`scan-purchase-invoice`, `purchaseInvoiceScan.ts`) levert nu al
  regels met omschrijving en btw-tarief, en een btw-overzicht met de labels
  die hotels zelf gebruiken ("Accommodatie", "Eten en drinken"). In het
  werkblad van het project (`ProformaWorksheetCard`) zet de admin de regels
  op de logiesofferte als kamer of extra; de categorie komt uit
  `lodgingExtraCategory` op de omschrijving en gaat mee naar
  `apply-purchase-invoice-to-lodging`, dat per extra al een categorie
  kent.
- Wat erbij moet: `lodgingExtraCategory` gebruikt naast de omschrijving ook
  het label uit het btw-overzicht van de scan en kent de woorden uit de
  afspraak (consumpties, zaalhuur als f&b wanneer het hotel het zo
  groepeert, arrangement, verplichte afname). In het werkblad is de
  categorie per regel zichtbaar en aan te passen voordat de admin toepast;
  tests op de hotelfacturen die er al zijn (Zeezicht, Seeduyn, Badhotel
  Bruin).
- Bij het toepassen somt de function de extra's met categorie `fb` ex btw
  op en schrijft die som naar `fb_base_excl_vat` met bron
  `purchase_invoice`. De f&b-extra's uit de offerte tellen dan niet meer
  apart mee; faciliteiten en transport blijven eigen componenten.
- Logiesaanvraag in de admin: het veld "F&b volgens partnerfactuur (ex
  btw)" toont de som en de regels waaruit hij komt. Overschrijven kan en zet
  de bron op `manual` met een verplichte reden; de werklijst toont dan de
  pill "F&b handmatig".
- Partnerprofiel: percentage f&b naast logies en extra's.
- Werklijst: de pill "Gesplitst tarief" blijft; de factuurpagina toont de
  twee regels.

## Fase 4: percentage doorzetten bij akkoord

Gebouwd op 9 december 2026, zie Voortgang. Het oorspronkelijke plan:

Een akkoord moet in het profiel zichtbaar worden, met datum, zonder een
bewust afwijkend profiel te overschrijven.

### Datamodel

- `partner_agreements`: optioneel `commission_terms jsonb`
  (`{activity: 20, lodging: 15, fb: 8}`); leeg betekent geen doorwerking.
  De sheet toont de velden alleen bij een sleutel die met `commissie_`
  begint.
- `partners`: `agreed_commission_terms jsonb`, `agreed_commission_at
  timestamptz`, `agreed_commission_agreement_id uuid`. Dit zijn de
  percentages uit de afspraak; de bestaande profielvelden blijven wat de
  code gebruikt.

### Logica

- De trigger `partner_agreement_acceptance_after_insert` kopieert
  `commission_terms` naar het profiel met het tijdstip van akkoord.
- Het profiel blijft leidend: de rekenmodules veranderen niet. Wijkt een
  profielveld af van het geaccepteerde percentage, dan toont het profiel
  "Afspraak: 15 procent, profiel: 10 procent" en maakt de trigger een
  werkbanktaak, zodat het bureau bewust kiest. Zijn ze gelijk, dan alleen de
  regel "Akkoord op commissieafspraak, versie 1, 12 januari 2027".

### Schermen

- Partnerdetail in de admin: kaart Commissie toont de profielpercentages
  en daaronder de geaccepteerde afspraak met datum en versie.
- Portaal, Account: de partner ziet dezelfde regel bij zijn afspraken.

## Fase 5: standaardpercentages met ingangsdatum

Gebouwd op 9 december 2026, zie Voortgang. Het oorspronkelijke plan:

De instellingen onder Commissies rekenen nu niet mee. Ze krijgen een
ingangsdatum en worden de terugval in `getCommissionRate`, zodat boekingen
van voor 1 januari 2027 het oude percentage houden.

### Datamodel

- `app_settings`: de drie commissie-instellingen krijgen een waarde per
  periode: `commission_defaults jsonb`, bijvoorbeeld
  `[{from: "2020-01-01", activity: 10, lodging: 10, fb: 10}, {from:
  "2027-01-01", activity: 20, lodging: 15, fb: 8}]`. De oude losse
  instellingen blijven voor de overgang en worden daarna opgeruimd.
- De peildatum is de boekingsdatum (besluit 9 december): het moment
  waarop de klant het onderdeel of de logies heeft goedgekeurd
  (`customer_approved_at`, anders `customer_accepted_at`), en voor een
  onderdeel zonder klantakkoord de `created_at` van de aanvraag. Een lopende
  offerte uit 2026 die in 2027 wordt uitgevoerd houdt zo het oude
  percentage, zoals de tekst van de afspraak zegt. De reconciliatie krijgt
  de peildatum uit `commissionReconciliationData.ts` mee, per onderdeel en
  per logiesofferte; een losse inkoopfactuur gebruikt de boekingsdatum van
  het project waaraan hij hangt, anders de factuurdatum.

### Logica (getest)

- `getCommissionRate(partner, kind, peildatum, defaults)`: profielveld
  gevuld, dan dat; anders het standaardpercentage dat op de peildatum
  geldt; anders `DEFAULT_RATE`. Profielvelden die nu 10 zijn omdat dat de
  default was, moeten in een datamigratie op `null` worden gezet, anders
  blijft 10 het winnen van de nieuwe standaard. Een bewust afwijkend
  profiel (Badhotel Bruin 0 procent extra's) blijft staan.
- Reconciliatie en `lodgingCommission` geven de peildatum door; de
  bestaande tests krijgen een geval over de jaargrens.

### Schermen

- Instellingen, Commissies: tabel met periodes (ingangsdatum, drie
  percentages) in plaats van drie losse getallen, met de uitleg dat het
  profiel voorgaat.
- Werklijst: pill "Nieuw tarief" op regels met boekingsdatum vanaf 1
  januari 2027 in de eerste maanden, zodat afwijkingen opvallen, en de
  boekingsdatum in het uitklapdetail van de regel.

## Volgorde en omvang

1. Fase 1 eerst: anders gelden de concepten voor alle partners (gebouwd).
2. Fase 2 voor het publiceren van de twee afspraken (gebouwd).
3. Fase 5 en 4 (beide gebouwd), voor 1 januari 2027: de standaard verandert
   op de ingangsdatum, het akkoord wordt zichtbaar.
4. Fase 3 (gebouwd): f&b uit de gescande partnerfactuur, met een eigen
   percentage.

## Besluiten (9 december 2026)

- Peildatum voor het nieuwe percentage is de boekingsdatum (klantakkoord,
  anders aanmaakdatum van de aanvraag), niet de uitvoeringsdatum.
- De f&b-grondslag komt uit de gemailde en gescande partnerfactuur, via de
  categorie per regel in het werkblad; de partner registreert niets.
  Handmatig invoeren is alleen een correctie met reden.

- De sleutels krijgen een liggend streepje; de normalisatie in de sheet is
  daarvoor verruimd (fase 1).

**22 december 2026, later.** Erwin: de norm vanaf 1 januari 2027 is activiteiten
20%, boottochten en vervoer 15%, logies 15%, extra's en f&b 10%. Het raster
bepaalt wat betaald wordt en Afspraken toont het verschil; de commissieregels
op de instellingenpagina van het portaal zijn daarom weg (alleen nog een
verwijzing naar Afspraken). Migratie
`20261222120000_commissie-norm-2027-en-raster.sql`: standaardperiode 2027
naar 20/15/10 (leeg in het raster = de norm), bijlage A versie 2 (vervoer
onder de 15%, naast boottochten en catering), bijlage B versie 3 (15% logies,
10% f&b; versie 2 van gisteren wordt zo overgeslagen, niemand had
geaccepteerd), alle actieve logiespartners expliciet op 10 logies en 8 f&b
(wat zij nu betalen; bestaande waarden blijven), normtarief 15 ook voor Taxi
van Koot, TUKTUK en De Bazuin. `compareCommissionTerms` krijgt een derde
argument voor de standaard van de bijlageperiode, zodat een leeg profiel met
de juiste standaard wordt vergeleken (`paid`). Erwin bevestigde: catering blijft
15%. Doeksen en Bagagevervoer op het algemene tarief gelaten.

**22 december 2026, instellingenpagina.** Na de merge: de uitleg boven het
raster benoemt de norm per soort; de pagina krijgt de gebruikelijke marge
(`p-6`); numerieke instellingen tonen hun eigen eenheid (`lib/settingUnits.ts`,
getest: euro, procent, dagen of een aantal, afgeleid van id, label en
categorie) in plaats van een euroteken voor alles buiten btw en commissie;
de kaartomschrijvingen van Prijzen en Commissies dekken de inhoud; de
omschrijving van de standaardpercentages stond dubbel.

