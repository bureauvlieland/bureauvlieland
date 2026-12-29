-- UBL (e-factuur als XML) die een partner naast de PDF meestuurt, bewaren
-- bij het inbox-item. Bij het doorsturen naar Snelstart gaat hij mee, zodat
-- Snelstart de inkoopfactuur uit de XML leest in plaats van uit de PDF-scan.
ALTER TABLE public.purchase_invoice_inbox
  ADD COLUMN IF NOT EXISTS ubl_path text,
  ADD COLUMN IF NOT EXISTS ubl_filename text;

COMMENT ON COLUMN public.purchase_invoice_inbox.ubl_path IS
  'Pad in bucket partner-invoices van de UBL-XML die de partner met de factuur meestuurde; null als er geen was.';
COMMENT ON COLUMN public.purchase_invoice_inbox.ubl_filename IS
  'Oorspronkelijke bestandsnaam van de UBL-XML van de partner.';
