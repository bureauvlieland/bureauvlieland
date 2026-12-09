-- Twee grondslagen voor logiespartners
-- (docs/plan-partnerafspraken-commissie.md, fase 3).
--
-- Logies kent vanaf de afspraak van 2027 twee percentages: over de kamerprijs
-- en over eten en drinken (f&b). De f&b-grondslag komt uit de definitieve
-- rekening van de partner, die als inkoopfactuur wordt gescand en in het
-- werkblad op de logiesofferte wordt gezet (apply-purchase-invoice-to-lodging).
--
-- 1. partners.fb_commission_percentage: eigen f&b-percentage. Leeg = het
--    extra's-percentage, anders het kamerpercentage, anders de standaard
--    (commission_defaults.fb op de boekingsdatum).
-- 2. accommodation_quotes.fb_base_excl_vat / fb_base_source / fb_base_note:
--    de f&b-grondslag ex btw. Bron 'purchase_invoice' = de som van de
--    f&b-regels van de toegepaste partnerfactuur; 'manual' = correctie door
--    het bureau met reden.

alter table public.partners
  add column if not exists fb_commission_percentage numeric;

comment on column public.partners.fb_commission_percentage is
  'Eigen commissiepercentage over eten en drinken bij logies. Leeg = extras_commission_percentage, anders accommodation_commission_percentage, anders commission_defaults.fb.';

alter table public.accommodation_quotes
  add column if not exists fb_base_excl_vat numeric,
  add column if not exists fb_base_source text
    check (fb_base_source is null or fb_base_source in ('purchase_invoice', 'manual')),
  add column if not exists fb_base_note text;

comment on column public.accommodation_quotes.fb_base_excl_vat is
  'F&b-grondslag ex btw uit de definitieve rekening van de partner. Gevuld: de f&b-extra''s van de offerte tellen niet meer apart mee.';
comment on column public.accommodation_quotes.fb_base_source is
  'purchase_invoice = som van de f&b-regels van de toegepaste inkoopfactuur; manual = correctie door het bureau (fb_base_note is de reden).';
