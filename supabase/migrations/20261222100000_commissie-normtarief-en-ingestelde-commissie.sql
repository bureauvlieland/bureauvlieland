-- Normtarief per partner en de ingestelde commissie blijft gelden
-- (besluit Erwin 22 december 2026, docs/plan-partnerafspraken-commissie.md).
--
-- Bijlage A noemt 20 procent (vervoer ook), 15 procent voor boottochten en
-- catering en 25 procent bij exclusiviteit. Dat is de norm. Wat een partner
-- werkelijk betaalt staat in het profiel; de bestaande afspraak van 10
-- procent loopt door tot er in het januarigesprek iets anders is
-- afgesproken. De partner moet in het portaal zien: "normaal betaalt u
-- 15%, met u is 10% afgesproken".
--
-- 1. partners.standard_commission_percentage: het normtarief uit de bijlage
--    dat voor deze partner geldt (leeg = het algemene percentage van de
--    afspraak, nu 20). Alleen een beheerder zet het; het rekent nergens mee.
-- 2. Actieve activiteitenpartners zonder eigen percentage krijgen 10 in het
--    profiel, zodat de ingestelde commissie na 1 januari blijft gelden in
--    plaats van de 20 uit de standaardperiode. Bureau Vlieland zelf en
--    partners met een percentage (0 of 15) blijven zoals ze staan.
-- 3. Neptunus (overig bootvervoer) en de boot- en cateringpartners: normtarief 15.
-- 4. De akkoordtrigger maakt geen taak "Profiel wijkt af van afspraak" meer:
--    een profiel dat afwijkt van de bijlage is nu de regel, geen fout. De
--    percentages van het akkoord worden nog wel in het profiel vastgelegd.

-- 1. Normtarief --------------------------------------------------------------------

ALTER TABLE public.partners
  ADD COLUMN IF NOT EXISTS standard_commission_percentage numeric
    CHECK (standard_commission_percentage IS NULL OR (standard_commission_percentage >= 0 AND standard_commission_percentage <= 100));

COMMENT ON COLUMN public.partners.standard_commission_percentage IS
  'Normtarief activiteiten volgens bijlage A voor deze partner (20 algemeen, 15 boottochten en catering, 25 exclusiviteit). Leeg = het algemene percentage van de afspraak. Rekent niet mee; het profiel (commission_percentage) gaat voor.';

CREATE OR REPLACE FUNCTION public.protect_partner_self_update_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF public.is_admin(auth.uid()) OR auth.role() = 'service_role' THEN
    RETURN NEW;
  END IF;

  -- Alleen relevant als de partner zichzelf update via 'Partners can update own data via auth'
  IF NEW.auth_user_id IS NULL OR NEW.auth_user_id <> auth.uid() THEN
    RETURN NEW;
  END IF;

  IF NEW.id                                  IS DISTINCT FROM OLD.id
     OR NEW.auth_user_id                     IS DISTINCT FROM OLD.auth_user_id
     OR NEW.is_active                        IS DISTINCT FROM OLD.is_active
     OR NEW.partner_type                     IS DISTINCT FROM OLD.partner_type
     OR NEW.commission_percentage            IS DISTINCT FROM OLD.commission_percentage
     OR NEW.accommodation_commission_percentage IS DISTINCT FROM OLD.accommodation_commission_percentage
     OR NEW.extras_commission_percentage     IS DISTINCT FROM OLD.extras_commission_percentage
     OR NEW.fb_commission_percentage         IS DISTINCT FROM OLD.fb_commission_percentage
     OR NEW.standard_commission_percentage   IS DISTINCT FROM OLD.standard_commission_percentage
     OR NEW.map_api_key                      IS DISTINCT FROM OLD.map_api_key
     OR NEW.is_public                        IS DISTINCT FROM OLD.is_public
     OR NEW.pays_by_direct_debit             IS DISTINCT FROM OLD.pays_by_direct_debit
     OR NEW.email                            IS DISTINCT FROM OLD.email
  THEN
    RAISE EXCEPTION 'Partner mag rechten/financiële/admin-velden niet wijzigen op eigen partnerrecord';
  END IF;

  RETURN NEW;
END;
$$;

-- 2. en 3. Profielen -------------------------------------------------------------

SET LOCAL session_replication_role = replica;

UPDATE public.partners
   SET commission_percentage = 10, updated_at = now()
 WHERE is_active IS TRUE
   AND partner_type IN ('activity_provider', 'both')
   AND commission_percentage IS NULL
   AND id <> 'bureau';

-- Boottochten en catering (Erwin, 22 december): Neptunus plus de boot- en
-- cateringpartners; Vlieland Outdoor Center hoort er niet bij.
UPDATE public.partners
   SET standard_commission_percentage = 15, updated_at = now()
 WHERE id IN (
   'waddenrecreatiebedrijf-neptunus', 'zeehonden', 'rederij-noordgat', 'vliehors-expres', 'trattoria-oliva',
   'eetwinkeltje-van-renee', 'havenpaviljoen-de-dining', 'gerrit-de-oesterman', 'tsm-horeca-bv', 'old-salt-gin', 'fortuna'
 );

SET LOCAL session_replication_role = origin;

-- 4. Akkoordtrigger zonder afwijkingstaak -----------------------------------------

CREATE OR REPLACE FUNCTION public.partner_agreement_acceptance_after_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  p public.partners%rowtype;
  v_title text;
  v_terms jsonb;
BEGIN
  SELECT * INTO p FROM public.partners WHERE id = new.partner_id;
  SELECT title, commission_terms INTO v_title, v_terms FROM public.partner_agreements WHERE id = new.agreement_id;

  INSERT INTO public.admin_todos (title, description, priority, status, related_partner_id, auto_type, auto_entity_id)
  VALUES (
    left(format('%s akkoord met "%s" (versie %s)', coalesce(p.name, new.partner_id), coalesce(v_title, 'afspraak'), new.version), 200),
    format('Akkoord gegeven op %s door %s. Zie Systeem → Partnerafspraken.', to_char(new.accepted_at AT TIME ZONE 'Europe/Amsterdam', 'DD-MM-YYYY HH24:MI'), coalesce(nullif(new.accepted_by_email, ''), 'de partner')),
    'low',
    'todo',
    new.partner_id,
    'partner_agreement_accepted',
    new.id::text
  );

  IF v_terms IS NULL OR v_terms = '{}'::jsonb THEN
    RETURN new;
  END IF;

  -- Percentages met tijdstip van akkoord in het profiel; de rekenvelden blijven staan.
  -- Een profiel dat afwijkt van de bijlage is sinds 22 december 2026 de regel
  -- (de ingestelde commissie geldt, de bijlage is de norm), dus geen taak meer.
  PERFORM set_config('app.agreed_commission_sync', '1', true);
  UPDATE public.partners
     SET agreed_commission_terms = v_terms,
         agreed_commission_at = new.accepted_at,
         agreed_commission_agreement_id = new.agreement_id
   WHERE id = new.partner_id;
  PERFORM set_config('app.agreed_commission_sync', '', true);

  RETURN new;
END;
$$;

REVOKE ALL ON FUNCTION public.partner_agreement_acceptance_after_insert() FROM public;
