/**
 * Frontend-toegang tot de schakelaar "Betaalbatches genereren".
 *
 * De implementatie staat in `supabase/functions/_shared/paymentBatchFeature.ts`
 * zodat het admin-scherm en de edge function dezelfde regel hanteren.
 */
export * from "../../supabase/functions/_shared/paymentBatchFeature";
