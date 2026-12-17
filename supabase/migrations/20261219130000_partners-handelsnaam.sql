-- Handelsnaam (publieksnaam) voor partners. Zie docs/plan-partners-samenvoegen.md.
--
-- `name` blijft de juridische naam (de KvK-entiteit): die staat op facturen,
-- in het partnerportaal en in de admin. `trade_name` is de naam waaronder
-- het bedrijf naar buiten treedt. `display_name` is afgeleid: de handelsnaam
-- als die is ingevuld, anders de juridische naam. Alles wat gasten en
-- klanten zien gebruikt `display_name`: de partnerpagina op de website, de
-- bouwsteenaanbieder in het programma, de logieskeuze bij evenementen.

ALTER TABLE public.partners
  ADD COLUMN IF NOT EXISTS trade_name text,
  ADD COLUMN IF NOT EXISTS display_name text
    GENERATED ALWAYS AS (COALESCE(NULLIF(btrim(trade_name), ''), name)) STORED NOT NULL;

COMMENT ON COLUMN public.partners.name IS 'Juridische naam (KvK-entiteit); op facturen, in portaal en admin.';
COMMENT ON COLUMN public.partners.trade_name IS 'Handelsnaam / publieksnaam; leeg = juridische naam gebruiken.';
COMMENT ON COLUMN public.partners.display_name IS 'Afgeleid: trade_name als ingevuld, anders name. Voor alles wat gasten en klanten zien.';

-- De publieke partnerlijst toont de publieksnaam als `name`, zodat de
-- website en het klantportaal niets hoeven te weten van het onderscheid.
-- De juridische naam blijft beschikbaar als `legal_name`.
CREATE OR REPLACE VIEW public.partners_public AS
SELECT
  id,
  display_name AS name,
  partner_type,
  accommodation_types,
  accommodation_description,
  map_tenant_slug,
  image_url,
  gallery_images,
  about_text,
  highlight_features,
  website_url,
  location_description,
  location_lat,
  location_lng,
  terms_pdf_path,
  uses_default_terms,
  is_public,
  is_active,
  name AS legal_name
FROM public.partners
WHERE is_active = true;

COMMENT ON VIEW public.partners_public IS
  'Publieke partnerlijst, alleen marketingvelden. `name` is de publieksnaam (handelsnaam of juridische naam), `legal_name` de juridische.';

-- Logieskeuze bij evenementen: de hotelnaam die de gast ziet.
CREATE OR REPLACE VIEW public.allotments_publiek AS
SELECT a.id,
  a.editie_id,
  a.partner_id,
  p.display_name AS partner_naam,
  p.address_city AS partner_plaats,
  p.location_description AS partner_ligging,
  p.image_url AS partner_afbeelding_url,
  a.kamertype,
  rt.description AS kamertype_omschrijving,
  rt.images AS kamertype_afbeeldingen,
  rt.facilities AS kamertype_faciliteiten,
  a.max_bezetting,
  a.aantal,
  a.bijdrage_pp,
  a.toeslag_eenpersoons,
  a.verlenging_prijs_per_nacht,
  a.max_extra_nachten,
  a.btw_tarief,
  a.verzorging,
  a.aankomst,
  a.vertrek,
  a.releasedatum
FROM public.allotments a
  JOIN public.partners p ON p.id = a.partner_id
  LEFT JOIN public.partner_room_types rt ON rt.id = a.room_type_id
  JOIN public.edities_publiek d ON d.id = a.editie_id
WHERE a.status = ANY (ARRAY['toegezegd'::text, 'aangepast'::text])
  AND a.aantal > 0
  AND (a.releasedatum IS NULL OR a.releasedatum >= CURRENT_DATE);

-- Isla Vlieland B.V. (zie 20261219120000) treedt naar buiten onder de namen
-- van de twee zaken. Aan te passen in admin, Partners.
UPDATE public.partners
SET trade_name = 'Café Boven & Trattoria Oliva'
WHERE id = 'trattoria-oliva' AND name = 'Isla Vlieland B.V.' AND trade_name IS NULL;
