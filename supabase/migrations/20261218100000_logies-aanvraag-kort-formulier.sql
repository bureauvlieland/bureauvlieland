-- Logies op Vlieland: kort aanvraagformulier en nieuwe werkwijze-tekst
-- (besluit Erwin, 11 december 2026).
--
-- De pagina /logies-vlieland beschreef de werkwijze verkeerd ("wij kiezen,
-- u krijgt één voorstel"). In werkelijkheid vraagt het bureau offertes op bij
-- de logiesverstrekkers, stuurt die door en kiest de klant zelf. Om de drempel
-- te verlagen is het formulier op /logies-aanvragen teruggebracht tot vier
-- verplichte velden: naam, e-mailadres, periode (vrije tekst) en aantal
-- personen. Telefoon, organisatie, aantal nachten, type en wensen zijn
-- optioneel.
--
-- 1. accommodation_requests: aankomst, vertrek en telefoon mogen leeg zijn;
--    nieuwe kolommen period_text (de tekst van de klant) en nights_requested.
--    Het bureau legt de datums vast in de Werkbank voordat het offertes
--    uitzet; de Werkbank blokkeert het uitzetten zolang ze ontbreken.
-- 2. De triggers op een nieuwe aanvraag verdragen lege datums en telefoon.
-- 3. De bevestigingsmail aan de klant (accommodation_request_customer) krijgt
--    de nieuwe tekst: wij vragen offertes op, u vergelijkt en kiest zelf.
-- 4. Geen harde termijn meer: "binnen 5 werkdagen" wordt in alle mails
--    "meestal binnen een paar werkdagen" (src/content/promises.ts zegt
--    hetzelfde op de site).

-- 1. Kolommen --------------------------------------------------------------------------------

alter table public.accommodation_requests
  alter column arrival_date drop not null,
  alter column departure_date drop not null,
  alter column customer_phone drop not null;

alter table public.accommodation_requests
  add column if not exists period_text text,
  add column if not exists nights_requested integer
    check (nights_requested is null or nights_requested > 0);

comment on column public.accommodation_requests.period_text is
  'Periode in de woorden van de klant ("een weekend in mei, flexibel"). De datums legt het bureau vast voordat het offertes uitzet.';
comment on column public.accommodation_requests.nights_requested is
  'Door de klant gevraagd aantal nachten; null is "nog open".';
comment on column public.accommodation_requests.arrival_date is
  'Leeg tot het bureau de periode heeft vastgelegd (kort formulier, december 2026).';

-- 2. Triggers --------------------------------------------------------------------------------

-- Programma aanmaken bij een nieuwe logiesaanvraag: zonder datums een lege
-- datumlijst, zonder telefoon een lege tekst (program_requests.customer_phone
-- is verplicht).
CREATE OR REPLACE FUNCTION public.create_program_for_accommodation()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
DECLARE
  new_program_id uuid;
  new_program_token text;
BEGIN
  -- If linked_program_id is already set, skip creating a new program
  -- This allows linking to an existing program from the customer portal
  IF NEW.linked_program_id IS NOT NULL THEN
    RETURN NEW;
  END IF;

  -- Generate a unique token using pgcrypto's gen_random_bytes from extensions schema
  new_program_token := encode(extensions.gen_random_bytes(12), 'hex');

  INSERT INTO public.program_requests (
    customer_token,
    customer_name,
    customer_email,
    customer_phone,
    customer_company,
    number_of_people,
    selected_dates,
    linked_accommodation_id,
    status
  ) VALUES (
    new_program_token,
    NEW.customer_name,
    NEW.customer_email,
    COALESCE(NEW.customer_phone, ''),
    NEW.customer_company,
    NEW.number_of_guests,
    CASE
      WHEN NEW.arrival_date IS NOT NULL AND NEW.departure_date IS NOT NULL
        THEN jsonb_build_array(NEW.arrival_date::text, NEW.departure_date::text)
      ELSE '[]'::jsonb
    END,
    NEW.id,
    'active'
  )
  RETURNING id INTO new_program_id;

  UPDATE public.accommodation_requests
  SET linked_program_id = new_program_id
  WHERE id = NEW.id;

  RETURN NEW;
END;
$function$;

-- Auto-todo: de periode is de datums als die er zijn, anders de tekst van de klant.
CREATE OR REPLACE FUNCTION public.create_todo_for_new_accommodation_request()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  customer_label text;
  period_label text;
  todo_title text;
  todo_description text;
BEGIN
  customer_label := COALESCE(NULLIF(NEW.customer_company, ''), NEW.customer_name);

  IF NEW.arrival_date IS NOT NULL AND NEW.departure_date IS NOT NULL THEN
    period_label := 'van ' || to_char(NEW.arrival_date, 'DD-MM-YYYY') || ' t/m ' || to_char(NEW.departure_date, 'DD-MM-YYYY');
  ELSE
    period_label := 'in de periode "' || COALESCE(NULLIF(NEW.period_text, ''), 'nog niet opgegeven') || '"'
      || COALESCE(' (' || NEW.nights_requested::text || ' nachten)', '')
      || '; datums nog vastleggen';
  END IF;

  todo_title := 'Nieuwe logies-aanvraag: ' || customer_label || ', offertes uitzetten';

  todo_description := 'Er is een nieuwe logies-aanvraag binnengekomen van '
    || NEW.customer_name
    || COALESCE(' (' || NULLIF(NEW.customer_company, '') || ')', '')
    || ' voor ' || NEW.number_of_guests::text || ' gasten '
    || period_label || '.';

  IF NOT EXISTS (
    SELECT 1 FROM public.admin_todos
    WHERE auto_type = 'new_accommodation_request'
      AND auto_entity_id = NEW.id::text
      AND status <> 'done'
  ) THEN
    INSERT INTO public.admin_todos (
      title,
      description,
      priority,
      status,
      related_request_id,
      auto_type,
      auto_entity_id
    ) VALUES (
      todo_title,
      todo_description,
      'normal',
      'todo',
      NEW.linked_program_id,
      'new_accommodation_request',
      NEW.id::text
    );
  END IF;

  RETURN NEW;
END;
$$;

-- 3. Bevestigingsmail aan de klant -------------------------------------------------------------

-- De edge function send-accommodation-request levert: customer_name, period
-- (datums of de tekst van de klant), number_of_guests, number_of_nights
-- ("nog open" als leeg), accommodation_type ("geen voorkeur" als leeg) en
-- portal_link. Afzender en reply-to zijn hallo@bureauvlieland.nl.
update public.email_templates
set subject = 'Uw logiesaanvraag voor Vlieland is ontvangen',
    body_html = $body$
<p>Beste {{customer_name}},</p>
<p>Bedankt voor uw aanvraag. Dit hebben we genoteerd:</p>
<table style="border-collapse:collapse;margin:8px 0 16px;">
  <tr><td style="padding:3px 16px 3px 0;color:#64748b;">Periode:</td><td style="padding:3px 0;"><strong>{{period}}</strong></td></tr>
  <tr><td style="padding:3px 16px 3px 0;color:#64748b;">Aantal personen:</td><td style="padding:3px 0;"><strong>{{number_of_guests}}</strong></td></tr>
  <tr><td style="padding:3px 16px 3px 0;color:#64748b;">Aantal nachten:</td><td style="padding:3px 0;"><strong>{{number_of_nights}}</strong></td></tr>
  <tr><td style="padding:3px 16px 3px 0;color:#64748b;">Type logies:</td><td style="padding:3px 0;"><strong>{{accommodation_type}}</strong></td></tr>
</table>
<p><strong>Wat er nu gebeurt:</strong> wij checken de beschikbaarheid bij de accommodaties op Vlieland die bij uw groep passen en vragen daar offertes op. Die sturen we u meestal binnen een paar werkdagen overzichtelijk toe. U vergelijkt en kiest zelf. Past er niets bij, dan laat u het erbij, zonder kosten of verplichtingen.</p>
<p>De offertes verschijnen ook op <a href="{{portal_link}}">uw persoonlijke pagina</a>, waar u ze naast elkaar kunt bekijken.</p>
<p>Klopt er iets niet in bovenstaande gegevens, of wilt u iets toevoegen? Antwoord dan gewoon op deze mail.</p>
<p>Met vriendelijke groet,<br>Erwin Soolsma<br>Bureau Vlieland<br>0562 700 208<br><a href="mailto:hallo@bureauvlieland.nl">hallo@bureauvlieland.nl</a></p>
$body$,
    variables = '["customer_name","period","number_of_guests","number_of_nights","accommodation_type","portal_link"]'::jsonb,
    updated_at = now()
where id = 'accommodation_request_customer';

-- 4. Geen harde termijn meer ------------------------------------------------------------------

update public.email_templates
set body_html = replace(replace(body_html, 'Binnen 5 werkdagen', 'Meestal binnen een paar werkdagen'), 'binnen 5 werkdagen', 'meestal binnen een paar werkdagen'),
    subject = replace(replace(subject, 'Binnen 5 werkdagen', 'Meestal binnen een paar werkdagen'), 'binnen 5 werkdagen', 'meestal binnen een paar werkdagen'),
    updated_at = now()
where body_html like '%5 werkdagen%' or subject like '%5 werkdagen%';
