# SnelStart-leverancier per partner

Status: stap 1 gebouwd op 1 januari 2027. Stap 2 (UBL-proef) en stap 3 (API)
zijn niet gebouwd.

## Het probleem

Bij het doorsturen van een inkoopfactuur kiest de admin geen leverancier.
`forward-purchase-invoice` mailt een HTML-samenvatting plus de pdf van de
partner naar het adres in `snelstart_email`; er gaat geen UBL, KvK, IBAN of
leveranciersnummer mee. SnelStart herkent de leverancier zelf uit de pdf,
vooral op KvK-nummer. Kampeerterrein Stortemelk en De Bolder delen KvK
41000561 maar hebben elk een eigen IBAN. Campingfactuur 26013731 stond bij
ons correct op Stortemelk, maar SnelStart boekte hem op leverancier 23
(De Bolder) in plaats van 29.

## Wat er is gebouwd

- **Twee velden op de partnerpagina** (`partners.snelstart_relatiecode`,
  `partners.snelstart_iban`, migratie `20270101100000`): het vaste
  leveranciersnummer in SnelStart en het IBAN zoals het op die
  leverancierskaart staat. Leeg voor alle bestaande partners; de migratie
  wijzigt geen gegevens. `partners_public` benoemt zijn kolommen en toont ze
  niet.
- **Regels** in `supabase/functions/_shared/snelstartSupplier.ts`, voor admin
  en edge function dezelfde:
  - IBAN-afwijking: alleen als beide IBAN's ingevuld zijn en verschillen.
  - Gedeeld KvK: partners met hetzelfde KvK-nummer die zelf geen
    leveranciersnummer hebben, krijgen een waarschuwing met de naam van de
    ander. Zodra het nummer staat, verdwijnt zij.
- **Waarschuwingen** op de partnerpagina (blok "Leverancier in SnelStart"),
  als pill "SnelStart-leverancier controleren" bij de partner in het
  inkoopfacturenoverzicht, en in de doorstuurdialoog.
- **Doorstuurmail**: regel "Leverancier in SnelStart: nr. 29" (of "niet
  ingesteld") onder de leveranciersnaam, en bovenaan een blok "Let op bij het
  boeken" met dezelfde waarschuwingen. Ontvanger, onderwerp, pdf-bijlage en
  statusovergang zijn ongewijzigd. Het nummer en de waarschuwingen staan ook
  in de metadata van de e-maillog.

## Wat dit wel en niet doet

Het nummer dwingt de boeking in SnelStart niet af: SnelStart leest nog steeds
de pdf. De boekhouder ziet nu wel in de mail op welke leverancier de factuur
hoort en krijgt een waarschuwing als er iets te controleren valt. Bestaande
boekingen in SnelStart worden niet aangepast; dat kan alleen in SnelStart.

## Mogelijke vervolgstappen

1. **UBL-bijlage** met IBAN, KvK en relatiecode meesturen achter een
   schakelaar, zodat SnelStart op IBAN kan onderscheiden. Eerst met één
   factuur testen wat SnelStart ermee doet.
2. **SnelStart B2B API**: inkoopboeking rechtstreeks aanmaken op het
   relatienummer en het IBAN van de leverancierskaart uitlezen. Vraagt een
   API-abonnement en vervangt de e-mailroute.
