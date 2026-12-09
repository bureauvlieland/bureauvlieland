-- Website 2027, fase 1 (docs/plan-website-2027.md): de aanvraag vraagt vooraan
-- naar overnachting en budget, en de bevestiging aan de klant belooft wat de
-- site belooft. Besluit Erwin (9 december): geen automatische routering en
-- geen nieuwe kolommen; de intake blijft zoals hij is, Erwin kiest per
-- aanvraag of hij zelf een voorstel maakt of doorverwijst.
--
-- 1. program_request_customer: één tekst voor iedereen. In plaats van "binnen
--    5 werkdagen een voorstel op maat" zegt de mail dat wij binnen 5 werkdagen
--    laten weten hoe wij verder helpen: met een eigen voorstel, of via een
--    vaste eilandpartner als dat beter past. Bij soort "Bruiloft"
--    (variabele is_wedding) staat er dat wij het met onze partners op het
--    eiland regelen. Overnachting en budget staan in het blok "Uw aanvraag".
-- 2. program_request_bureau: dezelfde regel "Groep" (overnachting, nachten,
--    budget) bovenaan, zodat Erwin in de mail al ziet wat voor aanvraag het is.
--
-- De edge function send-program-request levert de nieuwe variabelen
-- (group_details, accommodation, budget, is_wedding); lege waarden laten de
-- blokken weg, dus oude ingangen zonder deze vragen blijven werken.

-- 1. Bevestiging aan de klant ------------------------------------------------

update public.email_templates
set subject = 'Uw aanvraag is ontvangen, Bureau Vlieland',
    body_html = $body$
<p>Beste {{customer_name}},</p>
{{#if is_wedding}}
<p>Hartelijk dank voor uw aanvraag voor uw bruiloft op Vlieland. Trouwen op het eiland regelen wij samen met onze partners op Vlieland: zij kennen de locaties, de catering en de logistiek van een trouwdag door en door. <strong>Binnen 5 werkdagen hoort u van ons of van onze partner</strong> hoe wij u verder helpen. Heeft u ondertussen vragen, beantwoord dan gewoon deze e-mail.</p>
{{else}}
<p>Hartelijk dank voor uw aanvraag bij Bureau Vlieland. Wij bekijken uw aanvraag en <strong>laten u binnen 5 werkdagen weten hoe wij u verder helpen</strong>: met een eigen voorstel, of via een van onze vaste eilandpartners als dat beter bij uw groep past. In beide gevallen heeft u één aanspreekpunt. Heeft u ondertussen vragen, beantwoord dan gewoon deze e-mail.</p>
{{/if}}

<div style="background-color:#f7fafc;padding:20px;border-radius:8px;margin:20px 0;">
  <h3 style="margin-top:0;color:#2d3748;">Uw aanvraag</h3>
  <p style="margin:0 0 6px;"><strong>Datum:</strong> {{selected_date}}</p>
  <p style="margin:0 0 6px;"><strong>Aantal personen:</strong> {{number_of_people}}</p>
  {{#if accommodation}}<p style="margin:0 0 6px;"><strong>Overnachting:</strong> {{accommodation}}</p>{{/if}}
  {{#if budget}}<p style="margin:0;"><strong>Budgetindicatie:</strong> {{budget}}</p>{{/if}}
</div>

{{#if coordinated_items}}
<div style="margin:20px 0;">
  <h3 style="color:#2d3748;">Aangevraagde onderdelen</h3>
  <p style="color:#718096;font-size:14px;">Bureau Vlieland regelt deze onderdelen voor u en houdt u op de hoogte:</p>
  <ul style="padding-left:20px;">{{coordinated_items}}</ul>
</div>
{{/if}}

{{#if self_arranged_items}}
<div style="background-color:#fffbeb;padding:20px;border-radius:8px;margin:20px 0;border-left:4px solid #f59e0b;">
  <h3 style="margin-top:0;color:#92400e;">Zelf te regelen</h3>
  <p style="color:#78350f;font-size:14px;">Onderstaande onderdelen regelt u zelf:</p>
  {{self_arranged_items}}
</div>
{{/if}}

{{#if notes}}
<div style="margin:20px 0;">
  <h3 style="color:#2d3748;">Wat u ons heeft doorgegeven</h3>
  <p style="color:#4a5568;background:#f7fafc;padding:15px;border-radius:8px;">{{notes}}</p>
</div>
{{/if}}

{{#if portal_url}}
<div style="background-color:#edf2f7;padding:20px;border-radius:8px;margin:20px 0;text-align:center;">
  <h3 style="margin-top:0;color:#2d3748;">Uw persoonlijke programmapagina</h3>
  <p style="color:#4a5568;">Hier volgt u de status van uw aanvraag en kunt u wensen aanvullen of aanpassen.</p>
  <a href="{{portal_url}}" style="display:inline-block;background-color:#0F4C5C;color:#ffffff;padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:bold;margin-top:10px;">Bekijk uw aanvraag</a>
  <p style="color:#718096;font-size:12px;margin-top:15px;">Deze link is persoonlijk en 90 dagen geldig.</p>
</div>
{{/if}}

<p>Heeft u nog vragen? Mail naar <a href="mailto:hallo@bureauvlieland.nl" style="color:#0F4C5C;">hallo@bureauvlieland.nl</a> of bel 0562 700 208.</p>
<p>Met vriendelijke groet,<br><strong>Bureau Vlieland</strong></p>
$body$,
    variables = '["customer_name","selected_date","number_of_people","accommodation","budget","is_wedding","coordinated_items","self_arranged_items","notes","portal_url"]'::jsonb,
    updated_at = now()
where id = 'program_request_customer';

-- 2. Bureaumail ---------------------------------------------------------------
-- De regel "Groep" direct onder het aantal personen. replace() werkt op de
-- exacte huidige regel; staat die er niet meer, dan verandert er niets.

update public.email_templates
set body_html = replace(
      body_html,
      '<p><strong>Aantal personen:</strong> {{number_of_people}}</p>',
      '<p><strong>Aantal personen:</strong> {{number_of_people}}</p>{{#if group_details}}<p style="background:#f8f9fa;padding:10px 14px;border-left:3px solid #0F4C5C;"><strong>Groep:</strong> {{group_details}}</p>{{/if}}'
    ),
    variables = '["customer_name","customer_company","customer_email","customer_phone","number_of_people","group_details","selected_date","bureau_items","partner_items","self_arranged_items","notes","admin_url"]'::jsonb,
    updated_at = now()
where id = 'program_request_bureau'
  and position('{{group_details}}' in body_html) = 0;
