-- Schakelaar "Betaalbatches genereren" (Instellingen > Functies).
--
-- Betaalbestanden voor inkoopfacturen maken we voortaan alleen in SnelStart
-- (Bankieren > Betaalopdrachten). Het genereren van ING-betaalbatches in de
-- admin staat daarom standaard uit, zodat een factuur die al via SnelStart is
-- betaald niet nog eens in een batch belandt. Historie en downloaden van oude
-- batches blijven werken; bestaande facturen en batches worden niet gewijzigd.
INSERT INTO public.app_settings (id, category, label, description, value_type, value) VALUES
  (
    'payment_batches_enabled',
    'features',
    'Betaalbatches genereren',
    'Staat het genereren van ING-betaalbatches (SEPA-bestanden) toe vanuit de admin. Uit: betaalbestanden maak je in SnelStart (Bankieren > Betaalopdrachten); historie en downloads blijven beschikbaar.',
    'boolean',
    'false'::jsonb
  )
ON CONFLICT (id) DO NOTHING;
