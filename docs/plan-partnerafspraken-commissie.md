# Plan: partnerafspraken over de commissie

Status: onderzoek en plan, 9 december 2026. Twee concepten staan in migratie
`20261209120000_partnerafspraken-commissie.sql` (sleutels
`commissie_activiteiten` en `commissie_logies`, ingang 1 januari 2027, voor
alle actieve partners, status concept) met de aangeleverde teksten; de
afrekenparagrafen zijn aangepast aan wat de code doet. Een concept is in de admin te bewerken (Systeem,
Partnerafspraken). Niets hieronder is gebouwd.

De sleutels hebben een laag streepje in plaats van een liggend streepje: de
sheet normaliseert een sleutel naar `[a-z0-9_]`, en een sleutel met een
liggend streepje zou bij "Nieuwe versie" onder een andere sleutel belanden.

## Wat de code nu doet

Dit is wat de afrekenparagraaf in beide concepten beschrijft. Bronnen:
`supabase/functions/_shared/commissionReconciliation.ts`,
`commissionRates.ts` en `lodgingCommission.ts`; de admin leest dezelfde
modules via `src/lib`.

- **Grondslag is altijd exclusief btw.** Verkoopprijzen staan inclusief btw
  op het onderdeel en worden teruggerekend tegen het btw-tarief van het
  onderdeel; inkoopfacturen leveren `amount_excl_vat`.
- **Activiteiten.** Standaardgrondslag is de inkoopfactuur (`commission_basis
  = 'purchase'`). Zonder inkoopfactuur geldt de verkoopprijs ex btw. Zijn
  beide bekend, dan kan de admin per regel de verkoopprijs kiezen. Verschilt
  de inkoopfactuur meer dan € 5 of 2 procent van de verkoopprijs, dan krijgt
  de regel de status afwijking; hij blijft factureerbaar. Facturen die aan
  de gast zijn gericht (`billed_to = 'customer'`) tellen gewoon mee.
- **Logies.** Per component: kamerprijs ex btw tegen 9 procent, elke extra
  ex btw tegen het eigen tarief, toeristenbelasting buiten de grondslag. Is
  de eindfactuur op de offerte toegepast (`purchase_invoice_applied`), dan is
  de offerte de grondslag en is een afwijking uitgesloten.
- **De percentages uit de afspraak (20, 15, 25) staan niet in de code.** De
  rekenmodules lezen alleen het partnerprofiel (terugval 10). De afspraak
  kan dus pas rekenen als het profiel wordt bijgewerkt; dat is onderdeel 3
  hieronder. Het onderscheid boottochten en catering (15) bestaat niet als
  regel; het is een profielpercentage per partner. Voor logies past 15 over
  de kamer en 8 over f&b wel op de code: `accommodation_commission_percentage`
  en `extras_commission_percentage` per partner, mits beide in het profiel
  worden gezet (de terugval voor extra's is het logiespercentage, niet 8).
- **Percentages per partner.** `commission_percentage` voor activiteiten,
  `accommodation_commission_percentage` voor de kamerprijs,
  `extras_commission_percentage` voor extra's met terugval op het
  logiespercentage; alles valt terug op 10. Een onderdeel kan een eigen
  `commission_percentage` hebben, een extra ook (Badhotel Bruin: 10 procent
  kamer, 0 procent extra's). De instellingen `default_partner_commission` en
  `default_accommodation_commission` (categorie Commissies) worden door de
  rekenmodules niet gelezen; alleen de admin-UI gebruikt ze als voorstel.
- **Losse inkoopfacturen** zonder onderdeel: activiteitenpercentage over het
  hele bedrag ex btw; bij een verdeelde factuur alleen het verdeelde deel.
- **Commissievrij.** Drie manieren: `commission_exempt` met reden op
  onderdeel of factuur (edge function `set-commission-exempt`), een
  percentage van 0, en de vaste lijst `COMMISSION_FREE_PARTNER_IDS`
  (`rederij`, `bureau`), in de werklijst getoond als "Verrekend door
  partner". Daarbij hoort `supplier_commission_excl_vat` op de
  inkoopfactuur: het bedrag dat de leverancier zelf verrekent (Doeksen).
  Dat is de enige vorm van netto factureren in de code; er is geen
  partnerinstelling "netto in plaats van commissiefactuur".
- **SBB-afdracht komt in de code niet als begrip voor.** Geen kolom,
  instelling of berekening verwijst ernaar. Het enige mechanisme dat een
  afdracht buiten de grondslag houdt, is de verdeling van een inkoopfactuur:
  bij een verdeelde factuur telt alleen wat aan onderdelen is toegewezen, en
  een niet-doorbelaste regel (zoals een SBB-afdracht) valt erbuiten. Een
  factuur zonder verdeling telt voor het hele bedrag. De activiteitenafspraak
  formuleert het zo; wilt u dit zonder handwerk, dan hoort een vast veld of
  een regelsoort "afdracht derden" op de inkoopfactuur bij het plan.
- **Commissiefactuur.** Per partner gebundeld, btw over de commissie,
  vervaldatum standaard 14 dagen na factuurdatum (`bureau_payment_term_days`),
  zichtbaar in het portaal onder Facturatie, Commissiefacturen; correctie via
  creditnota.

## 1. Bereik per partnertype

Nu kent `applies_to` twee waarden: `all` en `wedding_referral_partners`.
De commissieafspraken horen per soort partner te gelden: logies voor
accommodaties, activiteiten voor activiteitenaanbieders. Partners hebben al
`partner_type` (`activity_provider`, `accommodation`, `both`).

- Database: check op `partner_agreements.applies_to` uitbreiden met
  `accommodation_partners` en `activity_partners`;
  `partner_agreement_applies()` laat `both` voor beide gelden. De RLS-policy
  voor partners leunt op die functie en verandert niet.
- `src/lib/partnerAgreements.ts`: `AgreementAppliesTo` en
  `APPLIES_TO_LABEL` ("Accommodaties", "Activiteitenaanbieders") uitbreiden,
  `AgreementPartnerLike` krijgt `partner_type`, `appliesToPartner` beslist
  erop. Tests ernaast.
- `useAgreementPartners` selecteert `partner_type` mee; de sheet toont de
  nieuwe keuzes automatisch via `APPLIES_TO_LABEL`.
- Daarna de twee concepten omzetten: `commissie_logies` naar
  `accommodation_partners`, `commissie_activiteiten` naar
  `activity_partners`. Zolang ze concept zijn kan dat in de admin; na
  publicatie is het een nieuwe versie.

## 2. Mail bij publiceren

Publiceren is nu alleen een statuswissel in `useSetPartnerAgreementStatus`;
partners merken het pas als ze het portaal openen.

- Nieuwe edge function `send-partner-agreement-published`: haalt de afspraak
  en de partners waarvoor hij geldt (dezelfde regel als
  `partner_agreement_applies`, alleen actieve partners met een
  portaalgebruiker), stuurt per partner één mail via `mailjet-send` en
  schrijft naar `email_log` (type `partner_agreement_published`,
  `related_partner_id`). Idempotent op (afspraak, partner), zoals
  `findRecentIdempotentSend` dat al doet voor commissiefacturen.
- Inhoud: titel, de samenvatting ("wat is er veranderd"), ingangsdatum en
  een link naar het portaal, Account, Afspraken. Opmaak via de bestaande
  sjabloonrenderer, zodat de tekst in de admin te beheren is.
- Aanroep: na een geslaagde publicatie roept de admin de function aan; de
  knop "Opnieuw publiceren" vraagt eerst of de mail opnieuw moet. Het
  resultaat (aantal gemaild, overgeslagen zonder e-mailadres) komt in de
  toast en in de rij van de afspraak (uit `email_log`).
- Later, los hiervan: een herinnering na 14 dagen aan partners die nog open
  staan, via de dagelijkse digest.

## 3. Percentage doorzetten naar het profiel bij akkoord

Een afspraak die een percentage noemt, moet bij akkoord in het profiel
terechtkomen, zodat de werklijst er automatisch mee rekent. Nu staat het
percentage alleen in de tekst.

- `partner_agreements` krijgt twee optionele kolommen: `commission_kind`
  (`activity`, `lodging`, `extras`) en `commission_percentage`. De sheet
  toont ze alleen bij een commissieafspraak; leeg betekent "geen
  doorwerking".
- Bij akkoord (trigger `partner_agreement_acceptance_after_insert`) wordt een
  rij geschreven in een nieuwe tabel `partner_commission_changes`: partner,
  soort, nieuw percentage, ingangsdatum van de afspraak, de acceptatie als
  bron. Een dagelijkse databasejob zet veranderingen met een bereikte
  ingangsdatum door naar `commission_percentage`,
  `accommodation_commission_percentage` of `extras_commission_percentage` en
  markeert ze als toegepast. Zo gaat een akkoord in december pas op 1
  januari rekenen.
- Een afwijkend percentage dat de admin bewust in het profiel heeft gezet,
  wordt niet stilzwijgend overschreven: de job slaat een partner over
  waarvan het huidige percentage afwijkt van het vorige afspraakpercentage
  of van de standaard, en maakt daar een werkbanktaak van. Percentages op
  afzonderlijke onderdelen of extra's blijven ongemoeid.
- Partnerpagina in de admin toont de geplande en toegepaste veranderingen;
  de huidige kaart "Afspraken" krijgt die regel erbij.

Volgorde: eerst 1 (anders gelden de afspraken voor de verkeerde partners),
dan 2, dan 3. Alle drie zonder nieuwe afhankelijkheden.
