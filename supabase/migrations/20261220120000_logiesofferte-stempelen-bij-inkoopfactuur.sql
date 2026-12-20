-- Logiesofferte automatisch stempelen bij een inkoopfactuur van de logiespartner.
--
-- Aanleiding: Badhotel Bruin zag op de werkbank "Registreer factuur voor
-- logies" voor LOG-2606-0003 en LOG-2608-0001, terwijl hun facturen
-- (BHB22-12778, BHB22-12790) al lang verwerkt en betaald waren. Die facturen
-- waren op het gekoppelde programma geregistreerd en doorbelast op een
-- programma-onderdeel, niet via "op logies-offerte toepassen". De
-- logiesofferte hield daardoor een leeg factuurnummer, en de werkbank
-- (src/lib/partnerWerkbank.ts) kijkt alleen daarnaar.
--
-- Oplossing: zodra een inkoopfactuur met factuurnummer op een project staat,
-- en dat project is via accommodation_requests.linked_program_id gekoppeld
-- aan een logiesaanvraag met een gekozen, nog niet gefactureerde offerte van
-- dezelfde partner, krijgt die offerte factuurnummer, -datum, bedrag en de
-- koppeling naar de inkoopfactuur. Precies wat apply-purchase-invoice-to-lodging
-- en register-accommodation-invoice ook zetten; de commissievelden blijven
-- onaangeroerd (die loopt via de commissie-werklijst).
--
-- Een logiespartner stuurt soms een kleine losse factuur (een lunch, een
-- zaaltje) naast de verblijfsfactuur. Daarom stempelen we alleen een factuur
-- die minstens de helft van de kamerprijs van de offerte bedraagt; de eerste
-- die daaraan voldoet wint, een latere grotere factuur verandert niets meer.

CREATE OR REPLACE FUNCTION public.stempel_logiesofferte_bij_inkoopfactuur()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_quote RECORD;
BEGIN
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

COMMENT ON FUNCTION public.stempel_logiesofferte_bij_inkoopfactuur() IS
  'Zet factuurnummer en koppeling op de gekozen logies-offerte zodra de logiespartner een inkoopfactuur op het gekoppelde programma heeft.';

DROP TRIGGER IF EXISTS trg_stempel_logiesofferte_bij_inkoopfactuur ON public.partner_purchase_invoices;
CREATE TRIGGER trg_stempel_logiesofferte_bij_inkoopfactuur
  AFTER INSERT OR UPDATE OF request_id, partner_id, invoice_number, amount_incl_vat
  ON public.partner_purchase_invoices
  FOR EACH ROW
  EXECUTE FUNCTION public.stempel_logiesofferte_bij_inkoopfactuur();

-- Bestaande gevallen: dezelfde regel eenmalig over de historie. Per offerte de
-- oudste factuur die groot genoeg is. (In productie is dit op 20 december al
-- met de hand gedaan voor de twee Badhotel-boekingen; hier is het dan een no-op.)
-- De beschermtriggers kennen de deploy-verbinding niet als admin, dus die
-- gaan even uit, net als in 20261219120000_partners-isla-vlieland-samenvoegen.
ALTER TABLE public.accommodation_quotes DISABLE TRIGGER protect_partner_accommodation_quote_fields;
ALTER TABLE public.accommodation_quotes DISABLE TRIGGER trg_protect_partner_accommodation_quote_fields;

WITH kandidaat AS (
  SELECT DISTINCT ON (q.id)
    q.id AS quote_id, q.request_id AS accommodation_id,
    p.id AS invoice_id, p.invoice_number, p.invoice_date, p.created_at, p.amount_incl_vat
  FROM public.accommodation_quotes q
  JOIN public.accommodation_requests r ON r.id = q.request_id
  JOIN public.partner_purchase_invoices p
    ON p.request_id = r.linked_program_id
   AND p.partner_id = q.partner_id
   AND NULLIF(btrim(COALESCE(p.invoice_number, '')), '') IS NOT NULL
  WHERE r.status <> 'cancelled'
    AND q.status = 'selected'
    AND q.invoiced_number IS NULL
    AND (q.price_total IS NULL OR COALESCE(p.amount_incl_vat, 0) >= q.price_total * 0.5)
  ORDER BY q.id, p.created_at
)
UPDATE public.accommodation_quotes q
SET invoiced_number = k.invoice_number,
    invoiced_date = COALESCE(k.invoice_date, (k.created_at AT TIME ZONE 'Europe/Amsterdam')::date),
    invoiced_amount = COALESCE(q.invoiced_amount, k.amount_incl_vat),
    purchase_invoice_id = k.invoice_id,
    updated_at = now()
FROM kandidaat k
WHERE q.id = k.quote_id;

ALTER TABLE public.accommodation_quotes ENABLE TRIGGER protect_partner_accommodation_quote_fields;
ALTER TABLE public.accommodation_quotes ENABLE TRIGGER trg_protect_partner_accommodation_quote_fields;
