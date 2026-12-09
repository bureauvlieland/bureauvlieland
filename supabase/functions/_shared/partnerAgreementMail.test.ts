import { assertEquals, assertStringIncludes } from "https://deno.land/std@0.224.0/assert/mod.ts";
import {
  agreementAppliesToPartner,
  agreementMailIdempotencyKey,
  buildAgreementPublishedMail,
  formatDutchDate,
  type AgreementMailAgreement,
} from "./partnerAgreementMail.ts";

const afspraak: AgreementMailAgreement = {
  id: "a1",
  key: "commissie-logies",
  version: 1,
  title: "Commissieafspraak logies",
  summary: "Eerste versie: de commissieregeling voor logies en f&b, met ingang van 1 januari 2027.",
  effective_from: "2027-01-01",
  applies_to: "accommodation_partners",
};

Deno.test("bereik: logiesafspraak voor accommodaties en both, activiteitenafspraak voor aanbieders en both, nooit voor inactieve partners", () => {
  const hotel = { is_active: true, receives_wedding_referrals: false, partner_type: "accommodation" };
  const beide = { is_active: true, receives_wedding_referrals: true, partner_type: "both" };
  const aanbieder = { is_active: true, receives_wedding_referrals: false, partner_type: "activity_provider" };
  const zonderType = { is_active: true, receives_wedding_referrals: false, partner_type: null };
  assertEquals(agreementAppliesToPartner(afspraak, hotel), true);
  assertEquals(agreementAppliesToPartner(afspraak, beide), true);
  assertEquals(agreementAppliesToPartner(afspraak, aanbieder), false);
  assertEquals(agreementAppliesToPartner(afspraak, zonderType), false);
  assertEquals(agreementAppliesToPartner(afspraak, { ...hotel, is_active: false }), false);

  const activiteiten = { ...afspraak, applies_to: "activity_partners" };
  assertEquals(agreementAppliesToPartner(activiteiten, aanbieder), true);
  assertEquals(agreementAppliesToPartner(activiteiten, zonderType), true);
  assertEquals(agreementAppliesToPartner(activiteiten, beide), true);
  assertEquals(agreementAppliesToPartner(activiteiten, hotel), false);

  const bruiloft = { ...afspraak, applies_to: "wedding_referral_partners" };
  assertEquals(agreementAppliesToPartner(bruiloft, beide), true);
  assertEquals(agreementAppliesToPartner(bruiloft, hotel), false);
  assertEquals(agreementAppliesToPartner({ ...afspraak, applies_to: "all" }, hotel), true);
});

Deno.test("datum in het Nederlands", () => {
  assertEquals(formatDutchDate("2027-01-01"), "1 januari 2027");
  assertEquals(formatDutchDate("2026-10-15"), "15 oktober 2026");
  assertEquals(formatDutchDate("onzin"), "onzin");
});

Deno.test("publicatiemail: onderwerp, titel, ingangsdatum, samenvatting, link en naamvariabele", () => {
  const mail = buildAgreementPublishedMail(afspraak, "https://bureauvlieland.nl/partner/afspraken");
  assertEquals(mail.subject, "Nieuwe afspraak: Commissieafspraak logies");
  assertStringIncludes(mail.html, "Beste {{partner_name}},");
  assertStringIncludes(mail.html, "<strong>Commissieafspraak logies</strong>");
  assertStringIncludes(mail.html, "geldt vanaf 1 januari 2027");
  assertStringIncludes(mail.html, "Wat is er veranderd:");
  assertStringIncludes(mail.html, "logies en f&amp;b");
  assertStringIncludes(mail.html, 'href="https://bureauvlieland.nl/partner/afspraken"');
  assertEquals(mail.html.includes("—"), false);
  assertEquals(mail.html.includes(" je "), false);
});

Deno.test("publicatiemail: nieuwe versie heeft ander onderwerp, zonder samenvatting geen toelichting", () => {
  const mail = buildAgreementPublishedMail({ ...afspraak, version: 2, summary: "" }, "https://bureauvlieland.nl/partner/afspraken");
  assertEquals(mail.subject, "Nieuwe versie van de afspraak: Commissieafspraak logies");
  assertStringIncludes(mail.html, "(versie 2)");
  assertEquals(mail.html.includes("Wat is er veranderd"), false);
});

Deno.test("publicatiemail: titel wordt ontsmet", () => {
  const mail = buildAgreementPublishedMail({ ...afspraak, title: "<script>x</script>" }, "https://x");
  assertEquals(mail.html.includes("<script>"), false);
});

Deno.test("idempotentiesleutel per afspraak en partner", () => {
  assertEquals(agreementMailIdempotencyKey("a1", "zeezicht"), "partner-agreement-a1-zeezicht");
});
