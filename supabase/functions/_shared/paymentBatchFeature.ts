// Eén bron van waarheid voor "mogen we nog ING-betaalbatches genereren?".
// Wordt gebruikt door het admin-scherm (via src/lib/paymentBatchFeature.ts)
// én door de edge function generate-payment-batch.
//
// Sinds eind december 2026 maken we betaalbestanden voor inkoopfacturen
// alleen nog in SnelStart. Een batch uit de admin zou dezelfde factuur een
// tweede keer betalen (factuur 202610084, Vliehors Expres, 31 december 2026).
// De instelling `payment_batches_enabled` staat daarom standaard uit; de
// historie en het downloaden van oude batches blijven altijd werken.

export const PAYMENT_BATCHES_ENABLED_SETTING_ID = "payment_batches_enabled";

export const PAYMENT_BATCHES_DISABLED_MESSAGE =
  "Betaalbestanden maak je in SnelStart: Bankieren > Betaalopdrachten";

/**
 * Leest de instelling zoals hij uit `app_settings.value` (jsonb) komt.
 * Alleen een expliciete `true` (of de tekst "true") schakelt de generatie in;
 * ontbreekt de instelling of is de waarde iets anders, dan staat hij uit.
 */
export function isPaymentBatchGenerationEnabled(value: unknown): boolean {
  return value === true || value === "true";
}
