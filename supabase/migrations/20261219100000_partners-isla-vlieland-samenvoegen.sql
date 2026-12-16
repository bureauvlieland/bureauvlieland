-- Café Boven en Trattoria Oliva zijn één bedrijf: Isla Vlieland B.V.
-- (Dorpsstraat 83, zelfde IBAN). In het systeem waren het twee partners,
-- met elk een eigen portaalaccount. Zie docs/plan-partners-samenvoegen.md.
--
-- Keuze: het record `trattoria-oliva` blijft bestaan en heet voortaan
-- Isla Vlieland B.V. Dat record heeft het werkende portaalaccount (laatst
-- ingelogd 15 december 2026), het KvK-nummer, de commissiefactuur (met
-- pdf-pad `trattoria-oliva/...` in storage) en het leeuwendeel van de
-- historie. Het record `cafe-boven` is nooit gebruikt om in te loggen.
-- Het interne id staat nergens in een URL of een mail, dus een hernoeming
-- naar `isla-vlieland` zou alleen werk en risico opleveren.
--
-- Deze migratie:
--   1. hangt alles wat aan `cafe-boven` hangt over naar `trattoria-oliva`
--      (bouwstenen, programma-onderdelen, facturen, logs, taken);
--   2. zet op nog lopende onderdelen van Café Boven de naam en het
--      mailadres van de overblijvende partner, zodat partnermails over die
--      onderdelen bij het account aankomen dat ze afhandelt;
--   3. geeft het overblijvende record de nieuwe naam en neemt de foto en
--      de tekst van Café Boven over waar Oliva die niet had;
--   4. controleert dat niets meer naar `cafe-boven` verwijst en verwijdert
--      dan het partnerrecord, het nooit-gebruikte portaalaccount en de rol.
--
-- Idempotent: bestaat `cafe-boven` niet meer, dan doet de migratie niets.
-- Geschiedenis (admin_activity_log.entity_id, email_log.sent_by,
-- program_request_history.notes) blijft staan zoals hij is: dat is logboek.

DO $$
DECLARE
  v_oud  constant text := 'cafe-boven';
  v_nieuw constant text := 'trattoria-oliva';
  v_naam constant text := 'Isla Vlieland B.V.';
  v_oud_auth uuid;
  v_nieuw_email text;
  v_nieuw_naam text;
  v_rest bigint;
  r record;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.partners WHERE id = v_oud) THEN
    RAISE NOTICE 'Partner % bestaat niet meer; niets te doen.', v_oud;
    RETURN;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.partners WHERE id = v_nieuw) THEN
    RAISE EXCEPTION 'Partner % ontbreekt; samenvoegen niet mogelijk.', v_nieuw;
  END IF;

  SELECT auth_user_id INTO v_oud_auth FROM public.partners WHERE id = v_oud;
  SELECT COALESCE(NULLIF(contact_email, ''), email) INTO v_nieuw_email FROM public.partners WHERE id = v_nieuw;

  -- 1. Verwijzingen overhangen -------------------------------------------------
  -- Kolommen met een foreign key naar partners(id) en de tekstkolommen zonder
  -- foreign key die hetzelfde id dragen (provider_id, related_partner_id, ...).
  -- Drie beveiligingstriggers laten alleen een ingelogde admin of de
  -- service-rol deze velden wijzigen. Een migratie heeft geen auth-context,
  -- dus ze zouden ook deze UPDATE weigeren (zie docs/deployen.md, "Valkuil:
  -- datamigraties op building_blocks"). Tijdelijk uit, meteen weer aan.
  ALTER TABLE public.building_blocks DISABLE TRIGGER trg_prevent_partner_provider_id_change;
  ALTER TABLE public.partner_purchase_invoices DISABLE TRIGGER protect_partner_purchase_invoice_fields;
  ALTER TABLE public.accommodation_quotes DISABLE TRIGGER protect_partner_accommodation_quote_fields;
  ALTER TABLE public.accommodation_quotes DISABLE TRIGGER trg_protect_partner_accommodation_quote_fields;

  UPDATE public.building_blocks SET provider_id = v_nieuw, updated_at = now() WHERE provider_id = v_oud;
  UPDATE public.program_request_items SET provider_id = v_nieuw WHERE provider_id = v_oud;
  UPDATE public.program_request_items SET pending_provider_id = v_nieuw WHERE pending_provider_id = v_oud;
  UPDATE public.program_request_item_quote_lines SET created_by_partner_id = v_nieuw WHERE created_by_partner_id = v_oud;
  UPDATE public.commission_invoices SET partner_id = v_nieuw WHERE partner_id = v_oud;
  UPDATE public.partner_purchase_invoices SET partner_id = v_nieuw WHERE partner_id = v_oud;
  UPDATE public.partner_post_charges SET partner_id = v_nieuw WHERE partner_id = v_oud;
  UPDATE public.partner_extra_presets SET partner_id = v_nieuw WHERE partner_id = v_oud;
  UPDATE public.partner_room_types SET partner_id = v_nieuw WHERE partner_id = v_oud;
  UPDATE public.partner_unavailability SET partner_id = v_nieuw WHERE partner_id = v_oud;
  UPDATE public.accepted_terms_log SET partner_id = v_nieuw WHERE partner_id = v_oud;
  UPDATE public.accommodation_quotes SET partner_id = v_nieuw WHERE partner_id = v_oud;
  UPDATE public.map_bookings SET partner_id = v_nieuw WHERE partner_id = v_oud;
  UPDATE public.admin_todos SET related_partner_id = v_nieuw WHERE related_partner_id = v_oud;
  UPDATE public.email_log SET related_partner_id = v_nieuw WHERE related_partner_id = v_oud;
  UPDATE public.chat_conversations SET source_partner_id = v_nieuw WHERE source_partner_id = v_oud;
  UPDATE public.whatsapp_contacts SET partner_id = v_nieuw WHERE partner_id = v_oud;
  UPDATE public.wedding_referrals SET partner_id = v_nieuw WHERE partner_id = v_oud;
  UPDATE public.project_documents SET uploaded_by_partner_id = v_nieuw WHERE uploaded_by_partner_id = v_oud;
  UPDATE public.organisatoren SET partner_id = v_nieuw WHERE partner_id = v_oud;
  UPDATE public.allotments SET partner_id = v_nieuw WHERE partner_id = v_oud;
  UPDATE public.allotmentverzoeken SET partner_id = v_nieuw WHERE partner_id = v_oud;
  UPDATE public.pending_change_notifications SET partner_id = v_nieuw WHERE partner_id = v_oud;

  ALTER TABLE public.building_blocks ENABLE TRIGGER trg_prevent_partner_provider_id_change;
  ALTER TABLE public.partner_purchase_invoices ENABLE TRIGGER protect_partner_purchase_invoice_fields;
  ALTER TABLE public.accommodation_quotes ENABLE TRIGGER protect_partner_accommodation_quote_fields;
  ALTER TABLE public.accommodation_quotes ENABLE TRIGGER trg_protect_partner_accommodation_quote_fields;
  -- Een wachtende wijziging bewaart een kopie van het onderdeel als json.
  UPDATE public.program_request_items
  SET pending_baseline = jsonb_set(pending_baseline, '{provider_id}', to_jsonb(v_nieuw))
  WHERE pending_baseline->>'provider_id' = v_oud;

  -- Een akkoord op een partnerafspraak mag maar één keer per partner bestaan:
  -- alleen overhangen als de nieuwe partner die afspraak nog niet heeft.
  UPDATE public.partner_agreement_acceptances a
  SET partner_id = v_nieuw
  WHERE a.partner_id = v_oud
    AND NOT EXISTS (
      SELECT 1 FROM public.partner_agreement_acceptances b
      WHERE b.partner_id = v_nieuw AND b.agreement_id = a.agreement_id
    );
  DELETE FROM public.partner_agreement_acceptances WHERE partner_id = v_oud;

  -- 2. Lopende onderdelen van Café Boven: naam en mailadres van de partner ----
  -- Geannuleerde onderdelen houden de naam van toen; dat is geschiedenis.
  -- Het bouwsteennaam ("Exclusieve feestavond in Café Boven") verandert niet.
  UPDATE public.program_request_items
  SET provider_name = v_naam,
      provider_email = v_nieuw_email
  WHERE provider_id = v_nieuw
    AND provider_name = 'Café Boven'
    AND status <> 'cancelled';

  -- 3. Het overblijvende record -----------------------------------------------
  UPDATE public.partners n
  SET name = v_naam,
      image_url = COALESCE(n.image_url, o.image_url),
      about_text = COALESCE(n.about_text, o.about_text),
      location_description = COALESCE(n.location_description, o.location_description),
      website_url = COALESCE(n.website_url, o.website_url),
      kvk_number = COALESCE(n.kvk_number, o.kvk_number),
      updated_at = now()
  FROM public.partners o
  WHERE n.id = v_nieuw AND o.id = v_oud;

  -- 4. Controle en opruimen ---------------------------------------------------
  -- Elke tekst-, array- of jsonkolom in public die het oude id nog bevat,
  -- behalve de drie logboekkolommen en het partnerrecord zelf, blokkeert.
  FOR r IN
    SELECT c.table_name, c.column_name
    FROM information_schema.columns c
    JOIN information_schema.tables t
      ON t.table_schema = c.table_schema AND t.table_name = c.table_name
    WHERE c.table_schema = 'public'
      AND t.table_type = 'BASE TABLE'
      AND c.data_type IN ('text', 'character varying', 'jsonb', 'json', 'ARRAY')
      AND NOT (c.table_name = 'partners' AND c.column_name = 'id')
      AND NOT (c.table_name = 'admin_activity_log' AND c.column_name = 'entity_id')
      AND NOT (c.table_name = 'email_log' AND c.column_name = 'sent_by')
      AND NOT (c.table_name = 'program_request_history' AND c.column_name = 'notes')
      -- Bouwsteen 'cafe-boven' (en zijn slug) is een ander ding dan de partner.
      AND NOT (c.table_name = 'building_blocks' AND c.column_name IN ('id', 'slug'))
      AND NOT (c.table_name IN ('program_request_items', 'program_template_items') AND c.column_name = 'block_id')
  LOOP
    EXECUTE format('SELECT count(*) FROM public.%I WHERE %I::text = %L OR %I::text LIKE %L',
      r.table_name, r.column_name, v_oud, r.column_name, '%"' || v_oud || '"%')
    INTO v_rest;
    IF v_rest > 0 THEN
      RAISE EXCEPTION 'Nog % verwijzing(en) naar % in %.%; migratie teruggedraaid.',
        v_rest, v_oud, r.table_name, r.column_name;
    END IF;
  END LOOP;

  DELETE FROM public.partners WHERE id = v_oud;

  -- Het portaalaccount van Café Boven is nooit gebruikt om een wachtwoord te
  -- zetten (password_set_at leeg) en hoort bij geen andere partner meer.
  IF v_oud_auth IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM public.partners WHERE auth_user_id = v_oud_auth) THEN
    DELETE FROM public.user_roles WHERE user_id = v_oud_auth;
    DELETE FROM auth.users WHERE id = v_oud_auth;
  END IF;

  SELECT name INTO v_nieuw_naam FROM public.partners WHERE id = v_nieuw;
  RAISE NOTICE 'Partner % samengevoegd in % (%).', v_oud, v_nieuw, v_nieuw_naam;
END $$;
