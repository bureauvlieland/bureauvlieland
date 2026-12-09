/**
 * Leest `commission_defaults` uit app_settings voor edge functions.
 * De pure logica staat in `commissionDefaults.ts` (ook door de frontend gebruikt).
 */
import { parseCommissionDefaults, type CommissionDefaults } from "./commissionDefaults.ts";

// deno-lint-ignore no-explicit-any
type AnyClient = any;

export async function loadCommissionDefaults(client: AnyClient): Promise<CommissionDefaults> {
  const { data } = await client
    .from("app_settings")
    .select("value")
    .eq("id", "commission_defaults")
    .maybeSingle();
  return parseCommissionDefaults(data?.value);
}
