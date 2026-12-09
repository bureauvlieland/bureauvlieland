-- De terugvalberekening van het projecttotaal (zolang de app
-- invoice_spec_total_incl_vat nog nooit schreef) las de oude staffel
-- app_settings.coordination_fee_tiers: zonder dagopslag, spoedtoeslag of
-- centrale toeslag uit de prijsstructuur. Voortaan rekent zij met dezelfde
-- bron als de app (src/lib/feeEngine.ts): het fee_snapshot van het project,
-- of de actieve prijsstructuur als dat ontbreekt.
--
-- De oude staffel verdwijnt uit app_settings; de instellingenpagina toont
-- alleen nog "Organisatiefee & toeslagen" (pricing_structures).

CREATE OR REPLACE FUNCTION public.recalculate_program_completion_for_request(p_request_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_net_invoiced numeric := 0;
  v_grand_total numeric := 0;
  v_outstanding numeric := 0;
  v_current_status text;
  v_current_completed_at timestamptz;
  v_manually_overridden boolean := false;
  v_new_status text;
  v_stored_total numeric;
  v_tourist_tax_pp_per_day numeric := 0;
  v_nature_contribution_pp numeric := 0;
  v_coordination_fee numeric := 0;
  v_coordination_base numeric := 0;
  v_extra_day_pct numeric := 0;
  v_rush_pct numeric := 0;
  v_rush_weeks numeric := 0;
  v_rush_applies boolean := false;
  v_central_surcharge numeric := 0;
  v_number_of_people int := 0;
  v_number_of_days int := 1;
  v_invoicing_mode text;
  v_linked_accommodation_id uuid;
  v_excluded_fees text[] := '{}';
  v_program_total numeric := 0;
  v_extra_costs_total numeric := 0;
  v_accommodation_total numeric := 0;
  v_accommodation_excluded boolean := false;
  v_created_at timestamptz;
  v_arrival date;
  v_snapshot jsonb;
  v_coord jsonb;
  v_rush jsonb;
  v_central jsonb;
BEGIN
  IF p_request_id IS NULL THEN RETURN; END IF;

  SELECT completion_status, completed_at, COALESCE(completion_manually_overridden, false),
         COALESCE(number_of_people, 0), COALESCE(jsonb_array_length(selected_dates), 1),
         invoicing_mode, linked_accommodation_id, COALESCE(excluded_fees, '{}'),
         invoice_spec_total_incl_vat, fee_snapshot, created_at
  INTO v_current_status, v_current_completed_at, v_manually_overridden,
       v_number_of_people, v_number_of_days, v_invoicing_mode,
       v_linked_accommodation_id, v_excluded_fees, v_stored_total, v_snapshot, v_created_at
  FROM program_requests WHERE id = p_request_id;

  IF NOT FOUND THEN RETURN; END IF;
  IF v_manually_overridden AND v_current_status = 'fully_invoiced' THEN RETURN; END IF;
  IF v_number_of_days < 1 THEN v_number_of_days := 1; END IF;

  SELECT COALESCE(SUM(CASE WHEN invoice_type = 'credit'
    THEN -ABS(COALESCE(amount_incl_vat, 0)) ELSE COALESCE(amount_incl_vat, 0) END), 0)
  INTO v_net_invoiced FROM bureau_invoices WHERE request_id = p_request_id;

  IF v_stored_total IS NOT NULL THEN
    v_grand_total := v_stored_total;
  ELSE
    -- Terugval zolang de app het totaal nog nooit schreef. Zelfde regels als
    -- projectInvoiceSpec + feeEngine: klantregels aanwezig = leidend, anders
    -- offerte of beheerprijs; fees uit het snapshot van het project.
    SELECT COALESCE((value)::numeric, 0) INTO v_tourist_tax_pp_per_day FROM app_settings WHERE id = 'tourist_tax_pp_per_day';
    SELECT COALESCE((value)::numeric, 0) INTO v_nature_contribution_pp FROM app_settings WHERE id = 'nature_contribution_pp';

    -- Snapshot wint; anders de actieve prijsstructuur (zelfde volgorde als resolveFeeStructure).
    IF v_snapshot IS NULL OR v_snapshot->'coordination_fee' IS NULL THEN
      SELECT jsonb_strip_nulls(jsonb_build_object(
        'coordination_fee', (SELECT value FROM pricing_structures WHERE key = 'coordination_fee'
                               AND effective_from <= CURRENT_DATE ORDER BY effective_from DESC LIMIT 1),
        'rush_surcharge', (SELECT value FROM pricing_structures WHERE key = 'rush_surcharge'
                             AND effective_from <= CURRENT_DATE ORDER BY effective_from DESC LIMIT 1),
        'central_invoicing_surcharge', (SELECT value FROM pricing_structures WHERE key = 'central_invoicing_surcharge'
                             AND effective_from <= CURRENT_DATE ORDER BY effective_from DESC LIMIT 1)
      )) INTO v_snapshot;
    END IF;
    v_coord := COALESCE(v_snapshot->'coordination_fee', '{}'::jsonb);
    v_rush := COALESCE(v_snapshot->'rush_surcharge', '{}'::jsonb);
    v_central := COALESCE(v_snapshot->'central_invoicing_surcharge', '{}'::jsonb);

    -- Basisbedrag dag 1: staffel {min_people, max_people, base}; boven de
    -- hoogste staffel geldt de hoogste, anders de laagste (resolveCoordinationBase).
    IF jsonb_typeof(v_coord->'tiers') = 'array' AND jsonb_array_length(v_coord->'tiers') > 0 THEN
      SELECT COALESCE((t->>'base')::numeric, 0) INTO v_coordination_base
      FROM jsonb_array_elements(v_coord->'tiers') t
      WHERE v_number_of_people >= COALESCE((t->>'min_people')::int, 0)
        AND v_number_of_people <= COALESCE((t->>'max_people')::int, 999999)
      ORDER BY COALESCE((t->>'min_people')::int, 0) LIMIT 1;
      IF v_coordination_base IS NULL THEN
        IF v_number_of_people > (SELECT MAX(COALESCE((t->>'max_people')::int, 999999)) FROM jsonb_array_elements(v_coord->'tiers') t) THEN
          SELECT COALESCE((t->>'base')::numeric, 0) INTO v_coordination_base
          FROM jsonb_array_elements(v_coord->'tiers') t ORDER BY COALESCE((t->>'min_people')::int, 0) DESC LIMIT 1;
        ELSE
          SELECT COALESCE((t->>'base')::numeric, 0) INTO v_coordination_base
          FROM jsonb_array_elements(v_coord->'tiers') t ORDER BY COALESCE((t->>'min_people')::int, 0) ASC LIMIT 1;
        END IF;
      END IF;
    -- Legacy-snapshot (projecten van vóór de prijsstructuur): {maxPeople, fee}.
    ELSIF jsonb_typeof(v_coord->'legacy_tiers') = 'array' AND jsonb_array_length(v_coord->'legacy_tiers') > 0 THEN
      SELECT COALESCE((t->>'fee')::numeric, 0) INTO v_coordination_base
      FROM jsonb_array_elements(v_coord->'legacy_tiers') t
      WHERE v_number_of_people <= COALESCE((t->>'maxPeople')::int, 999999)
      ORDER BY COALESCE((t->>'maxPeople')::int, 999999) LIMIT 1;
      IF v_coordination_base IS NULL THEN
        SELECT COALESCE((t->>'fee')::numeric, 0) INTO v_coordination_base
        FROM jsonb_array_elements(v_coord->'legacy_tiers') t ORDER BY COALESCE((t->>'maxPeople')::int, 999999) DESC LIMIT 1;
      END IF;
    END IF;
    v_coordination_base := COALESCE(v_coordination_base, 0);

    -- Extra programmadagen als percentage van het basisbedrag.
    v_extra_day_pct := GREATEST(COALESCE((v_coord->>'extra_day_pct')::numeric, 0), 0);
    v_coordination_fee := round(v_coordination_base, 2)
      + round(v_coordination_base * (v_extra_day_pct / 100) * (v_number_of_days - 1), 2);

    -- Spoedtoeslag: vastgelegd in het snapshot, anders op basis van aanvraag- en aankomstdatum.
    v_rush_pct := GREATEST(COALESCE((v_rush->>'pct')::numeric, 0), 0);
    IF v_rush_pct > 0 THEN
      IF jsonb_typeof(v_rush->'applies') = 'boolean' THEN
        v_rush_applies := (v_rush->>'applies')::boolean;
      ELSE
        v_rush_weeks := COALESCE((v_rush->>'weeks')::numeric, 0);
        BEGIN
          SELECT (selected_dates->>0)::date INTO v_arrival FROM program_requests WHERE id = p_request_id;
        EXCEPTION WHEN OTHERS THEN v_arrival := NULL; END;
        v_rush_applies := v_rush_weeks > 0 AND v_arrival IS NOT NULL
          AND v_arrival >= COALESCE(v_created_at, now())::date
          AND (v_arrival - COALESCE(v_created_at, now())::date) <= v_rush_weeks * 7;
      END IF;
      IF v_rush_applies THEN
        v_coordination_fee := v_coordination_fee + round(v_coordination_fee * (v_rush_pct / 100), 2);
      END IF;
    END IF;

    IF 'coordination_fee' = ANY(v_excluded_fees) THEN v_coordination_fee := 0; END IF;
    IF 'tourist_tax' = ANY(v_excluded_fees) THEN v_tourist_tax_pp_per_day := 0; END IF;
    IF 'nature_contribution' = ANY(v_excluded_fees) THEN v_nature_contribution_pp := 0; END IF;
    IF 'accommodation' = ANY(v_excluded_fees) THEN v_accommodation_excluded := true; END IF;

    WITH item_totals AS (
      SELECT i.id, i.day_index,
        CASE
          WHEN EXISTS (SELECT 1 FROM program_item_billing_lines l WHERE l.item_id = i.id)
            THEN (SELECT COALESCE(SUM(amount_incl_vat), 0) FROM program_item_billing_lines WHERE item_id = i.id)
          WHEN i.admin_price_override IS NOT NULL THEN i.admin_price_override
            * CASE WHEN i.price_type IS NULL OR i.price_type IN ('per_person','on_request','per_person_per_day')
                   THEN COALESCE(i.override_people, v_number_of_people) ELSE 1 END
            * CASE WHEN i.price_type = 'per_person_per_day' THEN v_number_of_days ELSE 1 END
          WHEN i.quoted_price IS NOT NULL THEN i.quoted_price
          ELSE 0
        END AS line_total
      FROM program_request_items i
      WHERE i.request_id = p_request_id AND i.status <> 'cancelled'
        AND COALESCE(i.block_type, '') <> 'self_arranged'
    )
    SELECT COALESCE(SUM(CASE WHEN day_index <> -1 THEN line_total ELSE 0 END), 0),
           COALESCE(SUM(CASE WHEN day_index = -1 THEN line_total ELSE 0 END), 0)
    INTO v_program_total, v_extra_costs_total FROM item_totals;

    SELECT COALESCE(SUM(q.price_total + COALESCE((SELECT SUM(CASE WHEN e.pricing_type = 'fixed' THEN e.unit_price ELSE e.unit_price * e.quantity END)
      FROM accommodation_quote_extras e WHERE e.quote_id = q.id), 0)), 0)
    INTO v_accommodation_total
    FROM accommodation_quotes q
    WHERE q.status = 'selected' AND q.request_id = v_linked_accommodation_id;
    IF v_accommodation_excluded THEN v_accommodation_total := 0; END IF;

    -- Opslag centrale facturatie: per persoon, of percentage van de
    -- partnerkosten (onderdelen + logies) met minimum, zoals feeEngine.
    IF v_invoicing_mode = 'bureau_central' AND NOT ('central_surcharge' = ANY(v_excluded_fees)) THEN
      IF v_central->>'mode' = 'per_person' THEN
        v_central_surcharge := round(GREATEST(COALESCE((v_central->>'per_person')::numeric, 0), 0) * v_number_of_people, 2);
      ELSE
        v_central_surcharge := round((v_program_total + v_extra_costs_total + v_accommodation_total)
          * GREATEST(COALESCE((v_central->>'pct')::numeric, 0), 0) / 100, 2);
        IF (v_program_total + v_extra_costs_total + v_accommodation_total) > 0 THEN
          v_central_surcharge := GREATEST(v_central_surcharge, COALESCE((v_central->>'minimum')::numeric, 0));
        END IF;
      END IF;
    END IF;

    v_grand_total := v_program_total + v_extra_costs_total + v_coordination_fee
      + (v_tourist_tax_pp_per_day * v_number_of_people * v_number_of_days)
      + (v_nature_contribution_pp * v_number_of_people)
      + v_central_surcharge
      + v_accommodation_total;
  END IF;

  v_outstanding := GREATEST(0, v_grand_total - v_net_invoiced);

  IF v_net_invoiced > 0 AND v_outstanding <= 0.005 THEN v_new_status := 'fully_invoiced';
  ELSIF v_net_invoiced > 0 THEN v_new_status := 'partially_invoiced';
  ELSIF v_current_status IN ('partially_invoiced', 'fully_invoiced') THEN v_new_status := 'ready_for_invoice';
  ELSE v_new_status := COALESCE(v_current_status, 'in_progress'); END IF;

  IF v_new_status <> COALESCE(v_current_status, '') THEN
    IF v_new_status = 'fully_invoiced' THEN
      UPDATE program_requests SET completion_status = v_new_status,
        completed_at = COALESCE(v_current_completed_at, now()) WHERE id = p_request_id;
    ELSIF v_current_status = 'fully_invoiced' THEN
      UPDATE program_requests SET completion_status = v_new_status, completed_at = NULL,
        completed_by = NULL WHERE id = p_request_id;
    ELSE
      UPDATE program_requests SET completion_status = v_new_status WHERE id = p_request_id;
    END IF;
  END IF;
END;
$function$;

REVOKE ALL ON FUNCTION public.recalculate_program_completion_for_request(uuid) FROM public, anon, authenticated;

-- De oude staffel wordt nergens meer gelezen.
DELETE FROM public.app_settings WHERE id = 'coordination_fee_tiers';
