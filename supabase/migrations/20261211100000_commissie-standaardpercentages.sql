-- Standaardcommissiepercentages met ingangsdatum
-- (docs/plan-partnerafspraken-commissie.md, fase 5).
--
-- Tot nu toe stonden de percentages alleen in het partnerprofiel. De twee
-- instellingen onder "Commissies" (default_partner_commission en
-- default_accommodation_commission) las geen enkele rekenmodule; de code viel
-- bij een leeg profielveld stil terug op 10 procent.
--
-- Nu:
-- 1. Eén instelling `commission_defaults`: een lijst periodes met
--    ingangsdatum en een percentage voor activiteiten, logies en f&b.
--    Welke periode geldt, bepaalt de boekingsdatum van het onderdeel.
--    Vanaf 1 januari 2027 gelden 20 / 15 / 8 (de nieuwe partnerafspraken);
--    daarvoor blijft overal 10 gelden, zoals de code tot nu toe deed.
-- 2. Het profielveld `commission_percentage` mag leeg zijn. Leeg betekent
--    "volg de standaard". Partners die nog op de oude code-standaard van 10
--    stonden, gaan naar leeg. Partners die op de oude kolomstandaard van 15
--    stonden, krijgen een todo om het percentage te controleren.
-- 3. sync_item_invoice_fields: zonder profielpercentage wordt het percentage
--    niet meer op 0 gezet. Het onderdeel blijft dan `pending` en de
--    rekenmodule rekent later met de standaard van de boekingsdatum.

-- 1. De instelling -----------------------------------------------------------

INSERT INTO public.app_settings (id, category, label, description, value_type, value, is_public)
VALUES (
  'commission_defaults',
  'commission',
  'Standaardpercentages commissie',
  'Per ingangsdatum het percentage voor activiteiten, logies en f&b. Geldt alleen voor partners zonder eigen percentage in het profiel. De boekingsdatum van het onderdeel bepaalt welke periode telt.',
  'json',
  '[{"from":"2000-01-01","activity":10,"lodging":10,"fb":10},{"from":"2027-01-01","activity":20,"lodging":15,"fb":8}]'::jsonb,
  true
)
ON CONFLICT (id) DO NOTHING;

DELETE FROM public.app_settings
WHERE id IN ('default_partner_commission', 'default_accommodation_commission');

-- 2. Profielvelden mogen leeg zijn ------------------------------------------

ALTER TABLE public.partners
  ALTER COLUMN commission_percentage DROP NOT NULL,
  ALTER COLUMN commission_percentage DROP DEFAULT,
  ALTER COLUMN accommodation_commission_percentage DROP DEFAULT;

COMMENT ON COLUMN public.partners.commission_percentage IS
  'Eigen commissiepercentage over activiteiten. Leeg = standaard uit app_settings.commission_defaults op de boekingsdatum.';
COMMENT ON COLUMN public.partners.accommodation_commission_percentage IS
  'Eigen commissiepercentage over de kamerprijs. Leeg = standaard uit app_settings.commission_defaults op de boekingsdatum.';

-- Partners op de oude code-standaard (10) volgen vanaf nu de instelling.
-- De beschermtrigger protect_partner_self_update_fields ziet een migratie
-- (auth.uid() leeg) niet als admin en weigert dan elke wijziging van een
-- commissieveld; de triggers staan daarom even uit, zoals in
-- 20260721122254.
SET LOCAL session_replication_role = replica;
UPDATE public.partners
   SET commission_percentage = NULL
 WHERE commission_percentage = 10;

UPDATE public.partners
   SET accommodation_commission_percentage = NULL
 WHERE accommodation_commission_percentage = 10;
SET LOCAL session_replication_role = origin;

-- Partners op de oude kolomstandaard (15) laten nakijken: is dat een echte
-- afspraak, of alleen het kolomstandaard dat nooit is aangepast?
INSERT INTO public.admin_todos (title, description, priority, status, auto_type, auto_entity_id)
SELECT
  'Controleer commissiepercentage: ' || p.name,
  'Deze partner staat op 15 procent activiteitencommissie. Dat was tot nu toe de standaardwaarde van het veld. ' ||
    'Is dit een echte afspraak, laat het dan staan. Zo niet, maak het veld leeg zodat de standaardpercentages gelden.',
  'low', 'todo',
  'commission_rate_review', p.id::text
FROM public.partners p
WHERE p.commission_percentage = 15
  AND p.is_active IS TRUE
  AND NOT EXISTS (
    SELECT 1 FROM public.admin_todos t
    WHERE t.auto_type = 'commission_rate_review'
      AND t.auto_entity_id = p.id::text
      AND t.status <> 'done'
  );

-- 3. sync_item_invoice_fields: leeg percentage blijft leeg ------------------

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

  -- Percentage: eerst het onderdeel, dan het partnerprofiel. Is beide leeg,
  -- dan blijft v_pct NULL: het onderdeel volgt de standaardpercentages op de
  -- boekingsdatum (commission_defaults), die de rekenmodule toepast.
  SELECT COALESCE(it.commission_percentage, p.commission_percentage)
    INTO v_pct
  FROM program_request_items it
  LEFT JOIN partners p ON p.id = COALESCE(it.provider_id, v_partner)
  WHERE it.id = _item_id;

  UPDATE program_request_items
     SET invoiced_amount = v_amount,
         invoiced_number = v_number,
         invoiced_date = v_date,
         invoiced_file_path = COALESCE(v_file, invoiced_file_path),
         commission_percentage = COALESCE(commission_percentage, v_pct),
         commission_amount = CASE
           WHEN v_pct IS NULL THEN NULL
           ELSE ROUND(COALESCE(v_amount, 0) * v_pct / 100.0, 2)
         END,
         commission_status = CASE
           WHEN commission_status IN ('invoiced', 'paid', 'waived') THEN commission_status
           WHEN v_pct IS NULL OR v_pct > 0 THEN 'pending'
           ELSE 'not_applicable'
         END,
         updated_at = now()
   WHERE id = _item_id;
END;
$$;
