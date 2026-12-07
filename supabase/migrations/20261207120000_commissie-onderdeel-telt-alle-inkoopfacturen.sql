-- Commissie op een onderdeel telt álle gekoppelde inkoopfacturen.
--
-- Tot nu toe nam sync_item_invoice_fields alleen de nieuwste factuur van een
-- onderdeel als grondslag. Hangen er twee facturen aan hetzelfde onderdeel
-- (bv. Badhotel Bruin: logiesfactuur BHB22-12790 van € 1.199,98 en kassabon
-- 233760 van € 54,11), dan overschreef de kassabon de grondslag en bleef er
-- € 5,41 commissie over in plaats van € 125,41. De werklijst telde al wel
-- alle facturen op; het onderdeel (en daarmee de kolom Commissie in het
-- Inkoopfacturen-overzicht) liep daar achter.
--
-- Nu: grondslag = som van de allocatieregels van alle facturen op dit
-- onderdeel, plus het kopbedrag van facturen die via item_id hangen zonder
-- allocaties. Nummer, datum en bestand blijven die van de nieuwste factuur.
-- Al gefactureerde of betaalde onderdelen worden niet aangeraakt.

CREATE OR REPLACE FUNCTION public.sync_item_invoice_fields(_item_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_number text;
  v_date date;
  v_amount numeric;
  v_partner text;
  v_pct numeric;
  v_file text;
  v_status text;
  v_request uuid;
  v_name text;
BEGIN
  IF _item_id IS NULL THEN RETURN; END IF;

  -- Nieuwste gekoppelde factuur (via allocatie of via de header) levert
  -- nummer, datum, partner en bestand.
  SELECT src.invoice_number, src.invoice_date, src.partner_id, src.file_path
    INTO v_number, v_date, v_partner, v_file
  FROM (
    SELECT i.invoice_number, i.invoice_date, i.partner_id, i.file_path, i.created_at
    FROM partner_purchase_invoice_allocations a
    JOIN partner_purchase_invoices i ON i.id = a.invoice_id
    WHERE a.item_id = _item_id
    UNION ALL
    SELECT i.invoice_number, i.invoice_date, i.partner_id, i.file_path, i.created_at
    FROM partner_purchase_invoices i
    WHERE i.item_id = _item_id
      AND NOT EXISTS (
        SELECT 1 FROM partner_purchase_invoice_allocations a2 WHERE a2.invoice_id = i.id
      )
  ) src
  ORDER BY src.created_at DESC
  LIMIT 1;

  IF v_number IS NULL THEN
    SELECT commission_status, request_id, block_name
      INTO v_status, v_request, v_name
    FROM program_request_items WHERE id = _item_id;

    IF v_status IN ('invoiced', 'paid') THEN
      -- Al gefactureerd of betaald: niet terugzetten, wel laten nakijken.
      INSERT INTO admin_todos (
        title, description, priority, status, related_request_id,
        auto_type, auto_entity_id
      )
      SELECT
        'Gefactureerd onderdeel verloor zijn inkoopfactuur: ' || COALESCE(v_name, 'onderdeel'),
        'De inkoopfactuur van dit onderdeel is verwijderd of losgekoppeld, maar de commissie is al ' ||
          CASE WHEN v_status = 'paid' THEN 'betaald' ELSE 'gefactureerd' END ||
          '. De commissiestatus is bewust niet teruggezet. Controleer of de factuur opnieuw gekoppeld moet worden.',
        'normal', 'todo', v_request,
        'commission_invoice_lost', _item_id::text
      WHERE NOT EXISTS (
        SELECT 1 FROM admin_todos t
        WHERE t.auto_type = 'commission_invoice_lost'
          AND t.auto_entity_id = _item_id::text
          AND t.status <> 'done'
      );
      RETURN;
    END IF;

    UPDATE program_request_items
       SET invoiced_amount = NULL,
           invoiced_number = NULL,
           invoiced_date = NULL,
           invoiced_file_path = NULL,
           commission_amount = NULL,
           commission_status = 'not_applicable',
           updated_at = now()
     WHERE id = _item_id
       AND invoiced_number IS NOT NULL;
    RETURN;
  END IF;

  -- Grondslag: alle allocatieregels naar dit onderdeel (over alle facturen,
  -- meerdere btw-tarieven = meerdere regels) plus het kopbedrag van facturen
  -- die via item_id hangen en geen allocaties hebben.
  SELECT COALESCE(SUM(x.amount), 0) INTO v_amount
  FROM (
    SELECT a.amount_excl_vat AS amount
    FROM partner_purchase_invoice_allocations a
    WHERE a.item_id = _item_id
    UNION ALL
    SELECT i.amount_excl_vat
    FROM partner_purchase_invoices i
    WHERE i.item_id = _item_id
      AND NOT EXISTS (
        SELECT 1 FROM partner_purchase_invoice_allocations a2 WHERE a2.invoice_id = i.id
      )
  ) x;

  SELECT COALESCE(it.commission_percentage, p.commission_percentage, 0)
    INTO v_pct
  FROM program_request_items it
  LEFT JOIN partners p ON p.id = COALESCE(it.provider_id, v_partner)
  WHERE it.id = _item_id;

  v_pct := COALESCE(v_pct, 0);

  UPDATE program_request_items
     SET invoiced_amount = v_amount,
         invoiced_number = v_number,
         invoiced_date = v_date,
         invoiced_file_path = COALESCE(v_file, invoiced_file_path),
         commission_percentage = COALESCE(commission_percentage, v_pct),
         commission_amount = ROUND(COALESCE(v_amount, 0) * v_pct / 100.0, 2),
         commission_status = CASE
           WHEN commission_status IN ('invoiced', 'paid', 'waived') THEN commission_status
           WHEN v_pct > 0 THEN 'pending'
           ELSE 'not_applicable'
         END,
         updated_at = now()
   WHERE id = _item_id;
END;
$$;

-- Herbereken de onderdelen met meer dan één gekoppelde inkoopfactuur die nog
-- niet gefactureerd of betaald zijn (en niet op een conceptfactuur staan).
DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT it.id
    FROM program_request_items it
    WHERE COALESCE(it.commission_status, 'not_applicable') NOT IN ('invoiced', 'paid')
      AND it.commission_invoice_id IS NULL
      AND (
        SELECT COUNT(DISTINCT inv_id) FROM (
          SELECT a.invoice_id AS inv_id FROM partner_purchase_invoice_allocations a WHERE a.item_id = it.id
          UNION
          SELECT i.id FROM partner_purchase_invoices i WHERE i.item_id = it.id
        ) s
      ) > 1
  LOOP
    PERFORM public.sync_item_invoice_fields(r.id);
  END LOOP;
END $$;
