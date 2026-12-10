import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { bedragUit, checkoutUrl, paymentIdUitWebhookBody } from "./mollie.ts";

Deno.test("paymentIdUitWebhookBody: formulier en json, afwijzen wat geen Mollie-id is", () => {
  assertEquals(paymentIdUitWebhookBody("id=tr_WDqYK6vllg", "application/x-www-form-urlencoded"), "tr_WDqYK6vllg");
  assertEquals(paymentIdUitWebhookBody('{"id":"tr_WDqYK6vllg"}', "application/json"), "tr_WDqYK6vllg");
  assertEquals(paymentIdUitWebhookBody("id=../etc", null), null);
  assertEquals(paymentIdUitWebhookBody("", null), null);
});

Deno.test("bedragUit en checkoutUrl lezen de Mollie-vorm", () => {
  assertEquals(bedragUit({ value: "254.00" }), 254);
  assertEquals(bedragUit(null), 0);
  assertEquals(checkoutUrl({ id: "tr_x", status: "open", amount: { currency: "EUR", value: "1.00" }, _links: { checkout: { href: "https://www.mollie.com/checkout/x" } } }), "https://www.mollie.com/checkout/x");
  assertEquals(checkoutUrl({ id: "tr_x", status: "paid", amount: { currency: "EUR", value: "1.00" } }), null);
});
