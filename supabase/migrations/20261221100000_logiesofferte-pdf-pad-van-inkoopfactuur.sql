-- Pdf-pad van de inkoopfactuur gaat mee naar de logiesofferte.
--
-- Vervolg op 20261220120000_logiesofferte-stempelen-bij-inkoopfactuur.sql.
-- Na die koppeling zag Badhotel Bruin op Facturatie "2 pdf's ontbreken": de
-- pdf zit bij de inkoopfactuur (partner_purchase_invoices.file_path), maar de
-- logiesofferte kreeg het pad (invoiced_file_path) nooit, en de telling in
-- src/lib/partnerPortalView.ts kijkt alleen daarnaar. Bij programma-onderdelen
-- wordt dat pad al gespiegeld, bij logiesoffertes nergens, ook niet via
-- "op logies-offerte toepassen" (edge function, apart gerepareerd).
--
-- De trigger neemt het pad voortaan mee bij het stempelen, en zet het alsnog
-- als de pdf pas later aan een al gekoppelde factuur wordt toegevoegd. Plus
-- een eenmalige backfill voor offertes die al aan een factuur hangen.

CREATE OR REPLACE FUNCTION public.stempel_logiesofferte_bij_inkoopfactuur()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_quote RECORD;
BEGIN
  -- Pdf later toegevoegd aan een al gekoppelde factuur: pad meenemen, anders
  -- blijft de partner "pdf ontbreekt" zien terwijl de pdf er is.
  IF TG_OP = 'UPDATE' AND NEW.file_path IS NOT NULL AND NEW.file_path IS DISTINCT FROM OLD.file_path THEN
    BEGIN
      UPDATE public.accommodation_quotes
      SET invoiced_file_path = NEW.file_path, updated_at = now()
      WHERE purchase_invoice_id = NEW.id AND invoiced_file_path IS NULL;
    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING 'Pdf-pad van inkoopfactuur % niet op de logiesofferte gezet: %', NEW.id, SQLERRM;
    END;
  END IF;

  IF NEW.request_id IS NULL OR NEW.partner_id IS NULL
     OR NULLIF(btrim(COALESCE(NEW.invoice_number, '')), '') IS NULL THEN
    RETURN NEW;
  END IF;

  FOR v_quote IN
    SELECT q.id, q.request_id AS accommodation_id, q.price_total
    FROM public.accommodation_quotes q
    JOIN public.accommodation_requests r ON r.id = q.request_id
    WHERE r.linked_program_id = NEW.request_id
      AND r.status <> 'cancelled'
      AND q.partner_id = NEW.partner_id
      AND q.status = 'selected'
      AND q.invoiced_number IS NULL
      AND (q.price_total IS NULL OR COALESCE(NEW.amount_incl_vat, 0) >= q.price_total * 0.5)
  LOOP
    BEGIN
      UPDATE public.accommodation_quotes
      SET invoiced_number = NEW.invoice_number,
          invoiced_date = COALESCE(NEW.invoice_date, (NEW.created_at AT TIME ZONE 'Europe/Amsterdam')::date, CURRENT_DATE),
          invoiced_amount = COALESCE(invoiced_amount, NEW.amount_incl_vat),
          invoiced_file_path = COALESCE(invoiced_file_path, NEW.file_path),
          purchase_invoice_id = NEW.id,
          updated_at = now()
      WHERE id = v_quote.id
        AND invoiced_number IS NULL;
    EXCEPTION WHEN OTHERS THEN
      -- Best effort: een beschermtrigger of RLS mag de factuurregistratie
      -- zelf nooit laten mislukken.
      RAISE WARNING 'Logiesofferte % niet gestempeld bij inkoopfactuur %: %', v_quote.id, NEW.id, SQLERRM;
      CONTINUE;
    END;

    -- Interne notitie op de logiesaanvraag; los van de stempel, zodat een
    -- mislukte notitie de koppeling niet terugdraait.
    BEGIN
      INSERT INTO public.project_communications
        (accommodation_id, communication_type, direction, audience, subject, content, metadata)
      VALUES (
        v_quote.accommodation_id,
        'note',
        'internal',
        'admin',
        'Inkoopfactuur ' || NEW.invoice_number || ' gekoppeld aan de logies-offerte',
        'De factuur van de logiespartner stond op het gekoppelde programma; de logies-offerte is daarmee als gefactureerd gemarkeerd.',
        jsonb_build_object(
          'template_name', 'purchase_invoice_linked_to_lodging',
          'actor', 'system',
          'quote_id', v_quote.id,
          'purchase_invoice_id', NEW.id
        )
      );
    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING 'Notitie bij logiesofferte % niet gelogd: %', v_quote.id, SQLERRM;
    END;
  END LOOP;

  RETURN NEW;
END;
$$;

-- Ook vuren als de pdf later aan de factuur wordt gehangen.
DROP TRIGGER IF EXISTS trg_stempel_logiesofferte_bij_inkoopfactuur ON public.partner_purchase_invoices;
CREATE TRIGGER trg_stempel_logiesofferte_bij_inkoopfactuur
  AFTER INSERT OR UPDATE OF request_id, partner_id, invoice_number, amount_incl_vat, file_path
  ON public.partner_purchase_invoices
  FOR EACH ROW
  EXECUTE FUNCTION public.stempel_logiesofferte_bij_inkoopfactuur();

-- Offertes die al aan een inkoopfactuur hangen (ook via "op logies-offerte
-- toepassen") maar het pdf-pad van die factuur nooit kregen. De
-- beschermtriggers kennen de deploy-verbinding niet als admin, dus die gaan
-- even uit. (In productie op 20 december al met de hand gedaan: no-op.)
ALTER TABLE public.accommodation_quotes DISABLE TRIGGER protect_partner_accommodation_quote_fields;
ALTER TABLE public.accommodation_quotes DISABLE TRIGGER trg_protect_partner_accommodation_quote_fields;

UPDATE public.accommodation_quotes q
SET invoiced_file_path = p.file_path, updated_at = now()
FROM public.partner_purchase_invoices p
WHERE p.id = q.purchase_invoice_id
  AND q.invoiced_number IS NOT NULL
  AND q.invoiced_file_path IS NULL
  AND p.file_path IS NOT NULL;

ALTER TABLE public.accommodation_quotes ENABLE TRIGGER protect_partner_accommodation_quote_fields;
ALTER TABLE public.accommodation_quotes ENABLE TRIGGER trg_protect_partner_accommodation_quote_fields;
