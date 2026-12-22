-- De norm vanaf 1 januari 2027 en het raster bepaalt wat betaald wordt
-- (besluit Erwin 22 december 2026, docs/plan-partnerafspraken-commissie.md).
--
-- Norm vanaf 2027: activiteiten 20, boottochten, catering en vervoer 15,
-- logies 15, extra's en f&b 10. De norm staat in de bijlagen en in de
-- standaardperiode 2027; wat een partner werkelijk betaalt staat in het
-- raster (Instellingen, Commissies) en het portaal toont bij Afspraken het
-- verschil. Daarom:
--
-- 1. Standaardperiode 2027: activiteiten 20, logies 15, f&b 10 (was 20, 10, 8
--    sinds 21 december). Leeg in het raster = de norm.
-- 2. Bijlage A versie 2: vervoer valt onder de 15 procent, net als boottochten
--    en catering. Bijlage B versie 3: 15 procent logies en 10 procent f&b
--    (versie 2 van 21 december zei 10 en 8). Niemand heeft versie 1 of 2
--    geaccepteerd; currentAgreements neemt de hoogste versie.
-- 3. Alle actieve logiespartners zonder eigen percentage krijgen expliciet
--    10 logies en 8 f&b in het raster: dat is wat zij nu betalen en wat op
--    21 december is besloten, en met de norm op 15 en 10 zou leeg anders
--    meer worden. Bestaande waarden (Badhotel Bruin f&b 0, WestCord extra's
--    8) blijven staan.
-- 4. Normtarief 15 ook voor de vervoerders Taxi van Koot, TUKTUK Vlieland en
--    De Bazuin Watertaxi. Doeksen (veerdienst) en Bagagevervoer blijven op
--    het algemene tarief.

-- 1. Standaardperiode 2027 ------------------------------------------------------

UPDATE public.app_settings
   SET value = (
         SELECT jsonb_agg(
                  CASE WHEN p->>'from' = '2027-01-01' THEN p || '{"activity": 20, "lodging": 15, "fb": 10}'::jsonb ELSE p END
                  ORDER BY p->>'from')
           FROM jsonb_array_elements(value) AS p
       ),
       updated_at = now()
 WHERE id = 'commission_defaults'
   AND jsonb_typeof(value) = 'array';

-- 2. Bijlage A versie 2 en bijlage B versie 3 ------------------------------------------

INSERT INTO public.partner_agreements
  (key, version, title, summary, body_markdown, effective_from, applies_to, status, published_at, commission_terms)
SELECT
  v1.key,
  2,
  v1.title,
  'Versie 2: vervoer valt onder de 15 procent, net als boottochten en catering. Verder ongewijzigd.',
  replace(replace(v1.body_markdown,
    ' Dit geldt ook voor vervoer.', ''),
    '- Voor boottochten en catering geldt **15%**.', '- Voor boottochten, catering en vervoer geldt **15%**.'),
  v1.effective_from,
  v1.applies_to,
  'published',
  now(),
  '{"activity": 20}'::jsonb
FROM public.partner_agreements v1
WHERE v1.key = 'commissie-activiteiten'
  AND v1.version = 1
  AND v1.body_markdown LIKE '%- Voor boottochten en catering geldt **15%**.%'
  AND NOT EXISTS (SELECT 1 FROM public.partner_agreements v2 WHERE v2.key = 'commissie-activiteiten' AND v2.version = 2);

INSERT INTO public.partner_agreements
  (key, version, title, summary, body_markdown, effective_from, applies_to, status, published_at, commission_terms)
SELECT
  v2.key,
  3,
  v2.title,
  'Versie 3: de norm is 15 procent op logies en 10 procent op f&b. Wat met u is afgesproken staat in uw partnerprofiel en gaat voor.',
  replace(replace(v2.body_markdown,
    '- **10%** over de logies exclusief btw.', '- **15%** over de logies exclusief btw.'),
    '- **8%** over de food & beverage exclusief btw', '- **10%** over de food & beverage exclusief btw'),
  v2.effective_from,
  v2.applies_to,
  'published',
  now(),
  '{"lodging": 15, "fb": 10}'::jsonb
FROM public.partner_agreements v2
WHERE v2.key = 'commissie-logies'
  AND v2.version = 2
  AND v2.body_markdown LIKE '%- **10%** over de logies exclusief btw.%'
  AND NOT EXISTS (SELECT 1 FROM public.partner_agreements v3 WHERE v3.key = 'commissie-logies' AND v3.version = 3);

-- 3 en 4. Het raster -----------------------------------------------------------------
-- De triggers op partners weigeren commissiewijzigingen buiten de admin-UI om;
-- daarom tijdelijk uit, zoals in 20261211100000.

SET LOCAL session_replication_role = replica;

UPDATE public.partners
   SET accommodation_commission_percentage = COALESCE(accommodation_commission_percentage, 10),
       fb_commission_percentage = COALESCE(fb_commission_percentage, 8),
       updated_at = now()
 WHERE is_active
   AND partner_type IN ('accommodation', 'both')
   AND (accommodation_commission_percentage IS NULL OR fb_commission_percentage IS NULL);

UPDATE public.partners
   SET standard_commission_percentage = 15, updated_at = now()
 WHERE id IN ('taxi-van-koot', 'tuktuk-vlieland', 'de-bazuin-watertaxi')
   AND standard_commission_percentage IS NULL;

SET LOCAL session_replication_role = origin;

COMMENT ON COLUMN public.partners.standard_commission_percentage IS
  'Normtarief activiteiten volgens bijlage A voor deze partner (20 algemeen; 15 boottochten, catering en vervoer; 25 exclusiviteit). Leeg = het algemene percentage van de afspraak. Rekent niet mee; het profiel (commission_percentage) gaat voor.';
