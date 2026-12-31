import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import {
  PAYMENT_BATCHES_DISABLED_MESSAGE,
  isPaymentBatchGenerationEnabled,
} from "./paymentBatchFeature.ts";

Deno.test("de schakelaar staat alleen aan bij een expliciete true", () => {
  assertEquals(isPaymentBatchGenerationEnabled(true), true);
  assertEquals(isPaymentBatchGenerationEnabled("true"), true);
});

Deno.test("ontbrekende of andere waarden betekenen uit (veilige standaard)", () => {
  for (const v of [undefined, null, false, "false", 0, 1, "", "ja", {}]) {
    assertEquals(isPaymentBatchGenerationEnabled(v), false, `waarde ${JSON.stringify(v)}`);
  }
});

Deno.test("de melding verwijst naar SnelStart", () => {
  assertEquals(
    PAYMENT_BATCHES_DISABLED_MESSAGE,
    "Betaalbestanden maak je in SnelStart: Bankieren > Betaalopdrachten",
  );
});
