-- Vast SnelStart-leveranciersnummer per partner.
--
-- Bij het doorsturen van een inkoopfactuur kiest de admin geen leverancier;
-- SnelStart herkent die zelf uit de pdf, vooral op KvK-nummer. Kampeerterrein
-- Stortemelk en De Bolder delen KvK 41000561 met elk een eigen IBAN, waardoor
-- factuur 26013731 op leverancier 23 in plaats van 29 is geboekt. Met deze
-- twee velden gaat het juiste nummer in de doorstuurmail mee en kan de admin
-- waarschuwen als het partner-IBAN afwijkt van dat in SnelStart.
-- Alleen nieuwe, lege kolommen; bestaande partners, facturen en boekingen
-- worden niet gewijzigd. partners_public benoemt zijn kolommen expliciet en
-- toont deze velden dus niet.

ALTER TABLE public.partners
  ADD COLUMN IF NOT EXISTS snelstart_relatiecode integer,
  ADD COLUMN IF NOT EXISTS snelstart_iban text;

ALTER TABLE public.partners
  DROP CONSTRAINT IF EXISTS partners_snelstart_relatiecode_positive;
ALTER TABLE public.partners
  ADD CONSTRAINT partners_snelstart_relatiecode_positive
  CHECK (snelstart_relatiecode IS NULL OR snelstart_relatiecode > 0);

COMMENT ON COLUMN public.partners.snelstart_relatiecode IS
  'Vast leveranciersnummer (relatiecode) van deze partner in SnelStart. Gaat mee in de doorstuurmail van inkoopfacturen en gaat voor op herkenning op KvK-nummer of naam.';
COMMENT ON COLUMN public.partners.snelstart_iban IS
  'IBAN zoals het op de leverancierskaart in SnelStart staat. Wijkt het af van partners.iban, dan waarschuwt de admin.';
