import { assertEquals, assertStringIncludes } from "https://deno.land/std@0.224.0/assert/mod.ts";
import {
  agreementMailIdempotencyKey,
  agreementReminderIdempotencyKey,
  agreementRemindersDue,
  buildAgreementReminderMail,
  currentPublishedAgreements,
  type AgreementMailAgreement,
} from "../_shared/partnerAgreementMail.ts";

const afspraak: AgreementMailAgreement = {
  id: "a1",
  key: "commissie-logies",
  version: 1,
  title: "Commissieafspraak logies",
  summary: "Eerste versie: de commissieregeling voor logies en f&b, met ingang van 1 januari 2027.",
  effective_from: "2027-01-01",
  applies_to: "accommodation_partners",
};

// ── Herinnering na 14 dagen ─────────────────────────────────────────────────

const basis = { ...afspraak, status: "published", published_at: "2027-01-05T10:00:00Z" };
const partners = [
  { id: "hotel", name: "Hotel Zee", email: "zee@example.com", auth_user_id: "u1", is_active: true, receives_wedding_referrals: false, partner_type: "accommodation" },
  { id: "hotel-zonder-account", name: "Hotel Duin", email: "duin@example.com", auth_user_id: null, is_active: true, receives_wedding_referrals: false, partner_type: "accommodation" },
  { id: "boot", name: "Rederij", email: "boot@example.com", auth_user_id: "u2", is_active: true, receives_wedding_referrals: false, partner_type: "activity_provider" },
  { id: "akkoord", name: "Hotel Akkoord", email: "ok@example.com", auth_user_id: "u3", is_active: true, receives_wedding_referrals: false, partner_type: "both" },
];

Deno.test("herinnering: pas na 14 dagen, alleen partners in het bereik met account die nog niet akkoord zijn", () => {
  const acceptances = [{ agreement_id: "a1", partner_id: "akkoord" }];
  const teVroeg = agreementRemindersDue({ agreements: [basis], acceptances, partners, now: new Date("2027-01-18T09:00:00Z") });
  assertEquals(teVroeg, []);
  const opTijd = agreementRemindersDue({ agreements: [basis], acceptances, partners, now: new Date("2027-01-19T11:00:00Z") });
  assertEquals(opTijd.map((d) => d.partner.id), ["hotel"]);
  assertEquals(opTijd[0].daysOpen, 14);
});

Deno.test("herinnering: alleen de laatste gepubliceerde versie per sleutel, en een eerder akkoord op een oude versie telt niet", () => {
  const v2 = { ...basis, id: "a2", version: 2, published_at: "2027-02-01T10:00:00Z" };
  const ingetrokken = { ...basis, id: "a3", version: 3, status: "withdrawn", published_at: "2027-02-10T10:00:00Z" };
  assertEquals(currentPublishedAgreements([basis, v2, ingetrokken]).map((a) => a.id), ["a2"]);
  const due = agreementRemindersDue({
    agreements: [basis, v2, ingetrokken],
    acceptances: [{ agreement_id: "a1", partner_id: "hotel" }],
    partners,
    now: new Date("2027-03-01T10:00:00Z"),
  });
  assertEquals(due.map((d) => [d.agreement.id, d.partner.id]), [["a2", "hotel"], ["a2", "akkoord"]]);
});

Deno.test("herinnering: zonder publicatiedatum geen herinnering", () => {
  assertEquals(agreementRemindersDue({ agreements: [{ ...basis, published_at: null }], acceptances: [], partners, now: new Date("2027-06-01") }), []);
});

Deno.test("herinneringsmail: onderwerp, dagen, versie, ingangsdatum, link, naamvariabele en u-vorm", () => {
  const mail = buildAgreementReminderMail(afspraak, "https://portaal/partner/afspraken", 14);
  assertEquals(mail.subject, "Herinnering: uw akkoord op de afspraak Commissieafspraak logies");
  assertStringIncludes(mail.html, "14 dagen geleden");
  assertStringIncludes(mail.html, "versie 1");
  assertStringIncludes(mail.html, "1 januari 2027");
  assertStringIncludes(mail.html, "https://portaal/partner/afspraken");
  assertStringIncludes(mail.html, "{{partner_name}}");
  assertStringIncludes(mail.html, "Wilt u de afspraak");
  assertEquals(mail.html.includes("—"), false);
});

Deno.test("herinnering heeft een eigen idempotentiesleutel", () => {
  assertEquals(agreementReminderIdempotencyKey("a1", "p1"), "partner-agreement-reminder-a1-p1");
  assertEquals(agreementReminderIdempotencyKey("a1", "p1") === agreementMailIdempotencyKey("a1", "p1"), false);
});
