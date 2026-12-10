-- Doorverwijzingen, fase 3 van docs/plan-website-2027.md:
--
-- 1. Een staffel per soort doorverwijzing. De staffeltabel krijgt
--    referral_kind ('wedding' of 'event'); alle bestaande staffels zijn
--    bruiloftsstaffels. Zolang er geen evenementenstaffel is, valt een
--    evenement in de admin terug op de bruiloftsstaffel, met een melding.
-- 2. Factuur maken vanuit een doorverwijzing. Een commissiefactuurregel kan
--    aan een doorverwijzing hangen (wedding_referral_id, item_type
--    'wedding_referral'; grondslag = vergoeding, 100 procent). De
--    factuurlevenscyclus zet de factuurstatus van de doorverwijzing:
--    definitief = gefactureerd (met nummer en datum), betaald = betaald,
--    gecrediteerd = terug naar te factureren.

-- 1. Staffel per soort ---------------------------------------------------------

alter table public.wedding_referral_fee_schedules
  add column if not exists referral_kind text not null default 'wedding';

alter table public.wedding_referral_fee_schedules
  drop constraint if exists wedding_referral_fee_schedules_referral_kind_check;
alter table public.wedding_referral_fee_schedules
  add constraint wedding_referral_fee_schedules_referral_kind_check
  check (referral_kind in ('wedding', 'event'));

comment on column public.wedding_referral_fee_schedules.referral_kind is
  'Soort doorverwijzing waar deze staffel voor geldt: wedding (bruiloft) of event (evenement). Per soort één staffel per ingangsdatum.';

-- De ingangsdatum was uniek over alle staffels; nu per soort.
alter table public.wedding_referral_fee_schedules
  drop constraint if exists wedding_referral_fee_schedules_effective_from_key;
alter table public.wedding_referral_fee_schedules
  drop constraint if exists wedding_referral_fee_schedules_kind_effective_from_key;
alter table public.wedding_referral_fee_schedules
  add constraint wedding_referral_fee_schedules_kind_effective_from_key
  unique (referral_kind, effective_from);

-- 2. Factuurregel aan een doorverwijzing -----------------------------------------

alter table public.commission_invoice_lines
  add column if not exists wedding_referral_id uuid
    references public.wedding_referrals(id) on delete set null;

comment on column public.commission_invoice_lines.wedding_referral_id is
  'De doorverwijzing waarvan deze regel de doorverwijsvergoeding factureert (item_type wedding_referral).';

create index if not exists idx_commission_invoice_lines_wedding_referral
  on public.commission_invoice_lines (wedding_referral_id)
  where wedding_referral_id is not null;

-- Concept opslaan: ook doorverwijzingen als bron.
CREATE OR REPLACE FUNCTION public.save_commission_invoice_draft(
  p_invoice_id uuid,
  p_header jsonb,
  p_lines jsonb
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id         uuid;
  v_status     text;
  v_partner_id text;
  v_vat_rate   numeric;
  v_excl       numeric;
  v_vat        numeric;
  v_conflict   text;
  v_referral   text;
BEGIN
  IF NOT public.is_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Alleen admins kunnen commissiefacturen opslaan'
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF p_lines IS NULL OR jsonb_typeof(p_lines) <> 'array' OR jsonb_array_length(p_lines) = 0 THEN
    RAISE EXCEPTION 'Een commissiefactuur heeft minimaal één regel';
  END IF;

  v_partner_id := NULLIF(p_header->>'partner_id', '');
  IF v_partner_id IS NULL THEN
    RAISE EXCEPTION 'Partner ontbreekt';
  END IF;
  v_vat_rate := COALESCE(NULLIF(p_header->>'vat_rate', '')::numeric, 21);

  IF p_invoice_id IS NULL THEN
    INSERT INTO commission_invoices (
      partner_id, invoice_date, due_date,
      recipient_name, recipient_email, recipient_address_street,
      recipient_address_postal, recipient_address_city, recipient_kvk_number,
      notes, status, vat_rate, created_by
    ) VALUES (
      v_partner_id,
      COALESCE(NULLIF(p_header->>'invoice_date', '')::date, CURRENT_DATE),
      NULLIF(p_header->>'due_date', '')::date,
      COALESCE(NULLIF(p_header->>'recipient_name', ''), ''),
      NULLIF(p_header->>'recipient_email', ''),
      NULLIF(p_header->>'recipient_address_street', ''),
      NULLIF(p_header->>'recipient_address_postal', ''),
      NULLIF(p_header->>'recipient_address_city', ''),
      NULLIF(p_header->>'recipient_kvk_number', ''),
      NULLIF(p_header->>'notes', ''),
      'draft', v_vat_rate, auth.uid()
    )
    RETURNING id INTO v_id;
  ELSE
    SELECT id, status INTO v_id, v_status
      FROM commission_invoices WHERE id = p_invoice_id FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Commissiefactuur niet gevonden';
    END IF;
    IF v_status <> 'draft' THEN
      RAISE EXCEPTION 'Alleen een concept kan worden bewerkt (status: %)', v_status;
    END IF;

    UPDATE commission_invoices
       SET partner_id = v_partner_id,
           invoice_date = COALESCE(NULLIF(p_header->>'invoice_date', '')::date, invoice_date),
           due_date = COALESCE(NULLIF(p_header->>'due_date', '')::date, due_date),
           recipient_name = COALESCE(NULLIF(p_header->>'recipient_name', ''), recipient_name),
           recipient_email = NULLIF(p_header->>'recipient_email', ''),
           recipient_address_street = NULLIF(p_header->>'recipient_address_street', ''),
           recipient_address_postal = NULLIF(p_header->>'recipient_address_postal', ''),
           recipient_address_city = NULLIF(p_header->>'recipient_address_city', ''),
           recipient_kvk_number = NULLIF(p_header->>'recipient_kvk_number', ''),
           notes = NULLIF(p_header->>'notes', ''),
           vat_rate = v_vat_rate
     WHERE id = v_id;

    -- Oude koppelingen losmaken; hieronder komen de nieuwe.
    UPDATE program_request_items SET commission_invoice_id = NULL
     WHERE commission_invoice_id = v_id;
    UPDATE accommodation_quotes SET commission_invoice_id = NULL
     WHERE commission_invoice_id = v_id;
    UPDATE partner_purchase_invoices SET commission_invoice_id = NULL
     WHERE commission_invoice_id = v_id AND commission_invoiced_at IS NULL;

    DELETE FROM commission_invoice_lines WHERE invoice_id = v_id;
  END IF;

  -- Dubbel factureren voorkomen: een bron mag maar op één levende factuur staan.
  SELECT string_agg(DISTINCT COALESCE(l.block_name, ''), ', ')
    INTO v_conflict
    FROM jsonb_array_elements(p_lines) AS t(j)
    JOIN commission_invoice_lines l
      ON l.item_id = NULLIF(t.j->>'item_id', '')::uuid
      OR l.quote_id = NULLIF(t.j->>'quote_id', '')::uuid
      OR l.purchase_invoice_id = NULLIF(t.j->>'purchase_invoice_id', '')::uuid
      OR l.wedding_referral_id = NULLIF(t.j->>'wedding_referral_id', '')::uuid
    JOIN commission_invoices ci ON ci.id = l.invoice_id
   WHERE ci.id <> v_id
     AND ci.status <> 'credited';
  IF v_conflict IS NOT NULL THEN
    RAISE EXCEPTION 'Staat al op een andere commissiefactuur: %', v_conflict;
  END IF;

  -- Een doorverwijzing is alleen te factureren als zij geboekt is, een
  -- vergoeding heeft en bij dezelfde partner hoort.
  SELECT string_agg(DISTINCT r.couple_names, ', ')
    INTO v_referral
    FROM jsonb_array_elements(p_lines) AS t(j)
    JOIN wedding_referrals r ON r.id = NULLIF(t.j->>'wedding_referral_id', '')::uuid
   WHERE r.status <> 'booked'
      OR r.partner_id <> v_partner_id
      OR COALESCE(r.fee_amount, 0) <= 0
      OR r.invoice_status = 'paid';
  IF v_referral IS NOT NULL THEN
    RAISE EXCEPTION 'Doorverwijzing is niet te factureren (niet geboekt, geen vergoeding, al betaald of andere partner): %', v_referral;
  END IF;

  INSERT INTO commission_invoice_lines (
    invoice_id, item_id, quote_id, purchase_invoice_id, wedding_referral_id, commission_basis,
    item_type, block_name, customer_label, event_date, reference_number,
    invoiced_amount_excl_vat, commission_percentage, commission_amount,
    description, sort_order
  )
  SELECT v_id,
         NULLIF(j->>'item_id', '')::uuid,
         NULLIF(j->>'quote_id', '')::uuid,
         NULLIF(j->>'purchase_invoice_id', '')::uuid,
         NULLIF(j->>'wedding_referral_id', '')::uuid,
         NULLIF(j->>'commission_basis', ''),
         COALESCE(NULLIF(j->>'item_type', ''), 'activity'),
         COALESCE(j->>'block_name', ''),
         NULLIF(j->>'customer_label', ''),
         NULLIF(j->>'event_date', '')::date,
         NULLIF(j->>'reference_number', ''),
         ROUND(COALESCE(NULLIF(j->>'invoiced_amount_excl_vat', '')::numeric, 0), 2),
         COALESCE(NULLIF(j->>'commission_percentage', '')::numeric, 0),
         ROUND(
           ROUND(COALESCE(NULLIF(j->>'invoiced_amount_excl_vat', '')::numeric, 0), 2)
           * COALESCE(NULLIF(j->>'commission_percentage', '')::numeric, 0) / 100.0,
           2
         ),
         NULLIF(j->>'description', ''),
         (ord - 1)::integer
    FROM jsonb_array_elements(p_lines) WITH ORDINALITY AS t(j, ord);

  IF EXISTS (
    SELECT 1 FROM commission_invoice_lines
     WHERE invoice_id = v_id
       AND item_id IS NULL AND quote_id IS NULL AND purchase_invoice_id IS NULL
       AND wedding_referral_id IS NULL
  ) THEN
    RAISE EXCEPTION 'Elke regel hoort bij een onderdeel, logies-offerte, inkoopfactuur of doorverwijzing';
  END IF;

  -- Totalen uit de opgeslagen regels: de som van afgeronde centen.
  SELECT COALESCE(SUM(commission_amount), 0) INTO v_excl
    FROM commission_invoice_lines WHERE invoice_id = v_id;
  v_vat := ROUND(v_excl * v_vat_rate / 100.0, 2);
  UPDATE commission_invoices
     SET amount_excl_vat = v_excl,
         vat_amount = v_vat,
         amount_incl_vat = v_excl + v_vat
   WHERE id = v_id;

  -- De bronnen aan dit concept koppelen: de enige waarheid over "staat op
  -- een factuur". commission_status volgt bij definitief maken. Een
  -- doorverwijzing heeft geen koppelkolom: de factuurregel is de koppeling.
  UPDATE program_request_items SET commission_invoice_id = v_id
   WHERE id IN (SELECT item_id FROM commission_invoice_lines WHERE invoice_id = v_id AND item_id IS NOT NULL);
  UPDATE accommodation_quotes SET commission_invoice_id = v_id
   WHERE id IN (SELECT quote_id FROM commission_invoice_lines WHERE invoice_id = v_id AND quote_id IS NOT NULL);
  UPDATE partner_purchase_invoices SET commission_invoice_id = v_id
   WHERE id IN (SELECT purchase_invoice_id FROM commission_invoice_lines WHERE invoice_id = v_id AND purchase_invoice_id IS NOT NULL);

  RETURN v_id;
END;
$$;

-- Levenscyclus: ook de factuurstatus van gekoppelde doorverwijzingen bijwerken.
CREATE OR REPLACE FUNCTION public.sync_commission_sources_from_invoice()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now timestamptz := now();
BEGIN
  IF NEW.status IS NOT DISTINCT FROM OLD.status THEN
    RETURN NEW;
  END IF;

  IF NEW.status = 'final' THEN
    UPDATE program_request_items
       SET commission_status = 'invoiced',
           commission_invoiced_at = COALESCE(commission_invoiced_at, v_now)
     WHERE commission_invoice_id = NEW.id;
    UPDATE accommodation_quotes
       SET commission_status = 'invoiced',
           commission_invoiced_at = COALESCE(commission_invoiced_at, v_now)
     WHERE commission_invoice_id = NEW.id;
    UPDATE partner_purchase_invoices
       SET commission_invoiced_at = COALESCE(commission_invoiced_at, v_now)
     WHERE commission_invoice_id = NEW.id;
    -- Doorverwijzing: gefactureerd, met het nummer en de datum van deze factuur.
    UPDATE wedding_referrals r
       SET invoice_status = 'invoiced',
           invoice_number = NEW.invoice_number,
           invoice_date = NEW.invoice_date,
           invoice_paid_at = NULL
     WHERE r.status = 'booked'
       AND r.invoice_status IN ('to_invoice', 'invoiced')
       AND r.id IN (SELECT wedding_referral_id FROM commission_invoice_lines WHERE invoice_id = NEW.id AND wedding_referral_id IS NOT NULL);

  ELSIF NEW.status = 'paid' THEN
    UPDATE program_request_items SET commission_status = 'paid'
     WHERE commission_invoice_id = NEW.id;
    UPDATE accommodation_quotes SET commission_status = 'paid'
     WHERE commission_invoice_id = NEW.id;
    UPDATE wedding_referrals r
       SET invoice_status = 'paid',
           invoice_paid_at = COALESCE(NEW.paid_at::date, CURRENT_DATE)
     WHERE r.status = 'booked'
       AND r.invoice_status <> 'not_applicable'
       AND r.id IN (SELECT wedding_referral_id FROM commission_invoice_lines WHERE invoice_id = NEW.id AND wedding_referral_id IS NOT NULL);

  ELSIF NEW.status = 'credited' THEN
    -- De bronnen zijn weer vrij: terug naar "Te factureren".
    UPDATE program_request_items
       SET commission_status = 'pending',
           commission_invoiced_at = NULL,
           commission_invoice_id = NULL
     WHERE commission_invoice_id = NEW.id;
    UPDATE accommodation_quotes
       SET commission_status = 'pending',
           commission_invoiced_at = NULL,
           commission_invoice_id = NULL
     WHERE commission_invoice_id = NEW.id;
    UPDATE partner_purchase_invoices
       SET commission_invoiced_at = NULL,
           commission_invoice_id = NULL
     WHERE commission_invoice_id = NEW.id;
    UPDATE wedding_referrals r
       SET invoice_status = 'to_invoice',
           invoice_number = NULL,
           invoice_date = NULL,
           invoice_paid_at = NULL
     WHERE r.status = 'booked'
       AND r.invoice_number = NEW.invoice_number
       AND r.id IN (SELECT wedding_referral_id FROM commission_invoice_lines WHERE invoice_id = NEW.id AND wedding_referral_id IS NOT NULL);
  END IF;

  RETURN NEW;
END;
$$;
