import { assertEquals, assertStringIncludes } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { adminRequestUrl, buildBureauHtml, buildCustomerHtml, bureauSubject, customerSubject, type CateringMailInput } from "./mail.ts";

const input: CateringMailInput = {
  requestId: "11111111-1111-4111-8111-111111111111",
  referenceNumber: "BV-2611-0042",
  contact: { name: "Anna & Bram", company: "", email: "anna@example.test", phone: "0612345678", notes: "Graag <b>vega</b>", dietary: "" },
  cateringType: "Groepsdiner op locatie",
  date: "zaterdag 6 juni 2027",
  startTime: "18:00",
  locationText: "De Bolder",
  hasHorecaOnSite: null,
  guests: 40,
  items: [],
  indicativeTotal: null,
  baseUrl: "https://bureauvlieland.nl",
};

Deno.test("onderwerpen dragen het dossiernummer", () => {
  assertEquals(customerSubject("BV-2611-0042"), "Bevestiging van uw cateringaanvraag (BV-2611-0042)");
  assertEquals(customerSubject(""), "Bevestiging van uw cateringaanvraag");
  assertEquals(bureauSubject(input), "Nieuwe cateringaanvraag: Groepsdiner op locatie · 40 personen · zaterdag 6 juni 2027 (BV-2611-0042)");
});

Deno.test("klantmail: u-vorm, dezelfde termijn als de site belooft, tekst ontsmet", () => {
  const html = buildCustomerHtml(input);
  assertStringIncludes(html, "Beste Anna &amp; Bram");
  assertStringIncludes(html, "meestal binnen een paar werkdagen");
  assertStringIncludes(html, "&lt;b&gt;vega&lt;/b&gt;");
  assertEquals(html.includes("<b>vega</b>"), false);
  assertEquals(html.includes("2 werkdagen"), false);
  assertStringIncludes(html, "De Bolder");
  assertStringIncludes(html, "vaste eilandpartners");
});

Deno.test("beide mails: geen BBQ, chefs of gedachtestreepjes", () => {
  for (const html of [buildCustomerHtml(input), buildBureauHtml(input), bureauSubject(input)]) {
    assertEquals(/bbq|barbecue|chef/i.test(html), false, html);
    assertEquals(html.includes("—"), false, html);
  }
});

Deno.test("bureaumail: Aan zet met de beloofde termijn en een deeplink naar de aanvraag", () => {
  const html = buildBureauHtml(input);
  assertStringIncludes(html, "Aan zet:");
  assertStringIncludes(html, "meestal binnen een paar werkdagen");
  assertStringIncludes(html, adminRequestUrl("https://bureauvlieland.nl", input.requestId));
  assertStringIncludes(html, "/admin/aanvragen/11111111-1111-4111-8111-111111111111");
  assertEquals(html.includes("/admin/projecten\""), false);
});
