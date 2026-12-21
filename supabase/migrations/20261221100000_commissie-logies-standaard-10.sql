-- Logies standaard 10 procent vanaf 2027 (besluit Erwin 21 december 2026).
--
-- De vier grootste hotels (WestCord: Seeduyn, De Wadden en Donia Huys, en
-- Badhotel Bruin) rekenen 10 procent op logies; de 15 procent uit bijlage B
-- zou alleen de kleinere accommodaties raken en gaf meteen een bezwaar van
-- Island Events, die de bijlage niet kon accepteren. Daarom:
--
-- 1. De instelling commission_defaults: periode 2027 logies 15 -> 10.
--    Activiteiten 20 en f&b 8 blijven.
-- 2. Bijlage B krijgt versie 2 met 10 procent, dezelfde ingangsdatum en
--    commission_terms {lodging 10, fb 8}; direct gepubliceerd zonder mail
--    (de partners kregen op 20 december al de mailing en zien bij inloggen
--    versie 2). Op 21 december had nog niemand akkoord gegeven op versie 1,
--    die blijft als historie staan; currentAgreements neemt de hoogste versie.
-- 3. De profielen van Seeduyn en De Wadden (20 december op 10 en 8 gezet)
--    worden weer leeg: zij volgen nu gewoon de standaard. De enige afwijking
--    die overblijft is Badhotel Bruin met 0 procent f&b.
--
-- De triggers op partners weigeren commissiewijzigingen buiten de admin-UI
-- om; daarom tijdelijk uit, zoals in 20261211100000.

-- 1. Standaardpercentages ---------------------------------------------------------

UPDATE public.app_settings
   SET value = (
         SELECT jsonb_agg(
                  CASE WHEN p->>'from' = '2027-01-01' THEN p || '{"lodging": 10}'::jsonb ELSE p END
                  ORDER BY p->>'from')
           FROM jsonb_array_elements(value) AS p
       ),
       updated_at = now()
 WHERE id = 'commission_defaults'
   AND jsonb_typeof(value) = 'array';

-- 2. Bijlage B, versie 2 -------------------------------------------------------------

INSERT INTO public.partner_agreements
  (key, version, title, summary, body_markdown, effective_from, applies_to, status, published_at, commission_terms)
SELECT
  v1.key,
  2,
  v1.title,
  'Versie 2: de commissie op logies is 10 procent in plaats van 15 procent. Verder ongewijzigd.',
  replace(v1.body_markdown, '- **15%** over de logies exclusief btw.', '- **10%** over de logies exclusief btw.'),
  v1.effective_from,
  v1.applies_to,
  'published',
  now(),
  '{"lodging": 10, "fb": 8}'::jsonb
FROM public.partner_agreements v1
WHERE v1.key = 'commissie-logies'
  AND v1.version = 1
  AND v1.body_markdown LIKE '%- **15%** over de logies exclusief btw.%'
  AND NOT EXISTS (SELECT 1 FROM public.partner_agreements v2 WHERE v2.key = 'commissie-logies' AND v2.version = 2);

-- 3. Profielen WestCord volgen de standaard --------------------------------------

SET LOCAL session_replication_role = replica;

UPDATE public.partners
   SET accommodation_commission_percentage = NULL,
       fb_commission_percentage = NULL,
       updated_at = now()
 WHERE id IN ('hotel-seeduyn', 'hotel-de-wadden')
   AND accommodation_commission_percentage = 10
   AND fb_commission_percentage = 8;

SET LOCAL session_replication_role = origin;
