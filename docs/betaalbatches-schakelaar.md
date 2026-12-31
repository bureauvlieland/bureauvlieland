# Schakelaar "Betaalbatches genereren"

Status: gebouwd op 31 december 2026. Standaard uit.

## Het probleem

Betaalbestanden voor inkoopfacturen maken we voortaan alleen in SnelStart
(Bankieren > Betaalopdrachten). De admin kon daarnaast nog ING-betaalbatches
(SEPA pain.001) genereren uit alle doorgestuurde inkoopfacturen, en zette die
facturen daarbij direct op "Betaald". Een factuur die al via SnelStart betaald
was (202610084, Vliehors Expres, € 351,00) stond zo nog klaar in
/admin/betaalbatches en zou bij de volgende batch dubbel betaald zijn.

## Hoe "Betaald" tot stand komt

Er komt niets terug uit SnelStart; de koppeling is alleen uitgaand (UBL per
e-mail). Een inkoopfactuur wordt op drie manieren "Betaald":

1. opname in een gegenereerde batch (`generate-payment-batch`), tot nu toe
   vrijwel altijd;
2. bevestigen van een bankregel op het Bank-scherm (`useConfirmMatch`), die
   de bankregel aan de factuur hangt;
3. handmatig met "Markeer als betaald" op Inkoopfacturen.

Met de schakelaar uit valt weg 1 weg en blijft weg 2 de bedoelde route: de
SnelStart-betaling komt als uitgaande regel op het ING-afschrift binnen, de
matching herkent partner-IBAN plus bedrag en bevestigen zet de factuur op
"Betaald".

## Wat er is gebouwd

- **Instelling** `payment_batches_enabled` (Instellingen > Functies, boolean,
  migratie `20261231100000`), standaard `false`. De regel en de melding staan
  in `supabase/functions/_shared/paymentBatchFeature.ts`, voor scherm en
  server dezelfde.
- **Scherm** `/admin/betaalbatches`: staat de schakelaar uit, dan verdwijnen
  het tabblad "Nieuwe batch" en de knop "Genereer SEPA-bestand", en staat er
  de melding "Betaalbestanden maak je in SnelStart: Bankieren >
  Betaalopdrachten". Historie, uitklappen en downloaden van oude batches
  blijven werken; de kandidatenquery wordt niet meer uitgevoerd.
- **Server** `generate-payment-batch`: na de admin-check en vóór het lezen van
  de body, de validaties en de insert leest de function de instelling en
  antwoordt met 403 en dezelfde melding. Een rechtstreekse aanroep kan dus
  ook geen batch maken.
- **Tests**: `src/lib/__tests__/paymentBatchFeature.test.ts` (regel,
  migratie, broncontract server en scherm),
  `src/pages/admin/__tests__/AdminPaymentBatches.feature.test.tsx` (scherm
  aan en uit) en `supabase/functions/_shared/paymentBatchFeature.test.ts`.

## Bewust niet gewijzigd

- Het doorsturen van inkoopfacturen naar SnelStart (`forward-purchase-invoice`).
- Bestaande facturen, batches en hun status; de migratie voegt alleen de
  instelling toe.
- De bankmatching op betaalbatches (`match-bank-lines`) en het sluiten van
  todo's op batchstatus: oude batches kunnen nog gematcht worden.
