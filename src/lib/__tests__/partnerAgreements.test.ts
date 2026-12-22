import { describe, expect, it } from "vitest";
import {
  acceptanceMatrix,
  agreementGate,
  agreementGateAllows,
  agreementMailSummaries,
  agreementsForPartner,
  commissionTermsSummary,
  compareAgreedCommission,
  compareCommissionTerms,
  isCommissionAgreementKey,
  parseCommissionTerms,
  appliesToPartner,
  currentAgreements,
  daysOpen,
  nextVersion,
  normalizeAgreementKey,
  openAgreementsForPartner,
  partnerAgreementState,
  weddingAgreementAccepted,
  type AcceptanceLike,
  type AgreementLike,
  type AgreementPartnerLike,
} from "@/lib/partnerAgreements";

const afspraak = (extra: Partial<AgreementLike> = {}): AgreementLike => ({
  id: extra.id ?? `${extra.key ?? "wedding_referral"}-v${extra.version ?? 1}`,
  key: "wedding_referral",
  version: 1,
  title: "Doorverwijsregeling bruiloften",
  status: "published",
  applies_to: "wedding_referral_partners",
  effective_from: "2026-10-01",
  published_at: "2026-09-30T10:00:00Z",
  ...extra,
});

const akkoord = (agreement_id: string, partner_id: string, version: number, accepted_at = "2026-10-02T09:00:00Z"): AcceptanceLike => ({
  agreement_id,
  partner_id,
  version,
  accepted_at,
});

const paal50: AgreementPartnerLike = { id: "paal-50", name: "Paal 50", is_active: true, receives_wedding_referrals: true };
const seeduyn: AgreementPartnerLike = { id: "strandhotel-seeduyn", name: "WestCord Strandhotel Seeduyn", is_active: true, receives_wedding_referrals: true };
const tuktuk: AgreementPartnerLike = { id: "tuktuk", name: "Tuktuk Vlieland", is_active: true, receives_wedding_referrals: false };
const oud: AgreementPartnerLike = { id: "oud", name: "Oude partner", is_active: false, receives_wedding_referrals: true };

describe("voor wie een afspraak geldt", () => {
  it("bruiloftsafspraken alleen voor partners met de instelling, en nooit voor inactieve partners", () => {
    const a = afspraak();
    expect(appliesToPartner(a, paal50)).toBe(true);
    expect(appliesToPartner(a, tuktuk)).toBe(false);
    expect(appliesToPartner(a, oud)).toBe(false);
    expect(appliesToPartner(afspraak({ applies_to: "all" }), tuktuk)).toBe(true);
  });
});

describe("bereik per partnertype", () => {
  const hotel: AgreementPartnerLike = { id: "zeezicht", name: "Zeezicht", is_active: true, receives_wedding_referrals: false, partner_type: "accommodation" };
  const beide: AgreementPartnerLike = { id: "paal-50-b", name: "Paal 50", is_active: true, receives_wedding_referrals: true, partner_type: "both" };
  const activiteit: AgreementPartnerLike = { id: "tuktuk-a", name: "Tuktuk", is_active: true, receives_wedding_referrals: false, partner_type: "activity_provider" };
  const zonderType: AgreementPartnerLike = { id: "oud-type", name: "Zonder type", is_active: true, receives_wedding_referrals: false, partner_type: null };
  const inactiefHotel: AgreementPartnerLike = { ...hotel, id: "dicht", is_active: false };

  it("logiesafspraken gelden voor accommodaties en 'both', niet voor activiteitenaanbieders", () => {
    const a = afspraak({ key: "commissie-logies", applies_to: "accommodation_partners" });
    expect(appliesToPartner(a, hotel)).toBe(true);
    expect(appliesToPartner(a, beide)).toBe(true);
    expect(appliesToPartner(a, activiteit)).toBe(false);
    expect(appliesToPartner(a, zonderType)).toBe(false);
    expect(appliesToPartner(a, inactiefHotel)).toBe(false);
  });

  it("activiteitenafspraken gelden voor activiteitenaanbieders en 'both'; geen type telt als activiteitenaanbieder", () => {
    const a = afspraak({ key: "commissie-activiteiten", applies_to: "activity_partners" });
    expect(appliesToPartner(a, activiteit)).toBe(true);
    expect(appliesToPartner(a, beide)).toBe(true);
    expect(appliesToPartner(a, zonderType)).toBe(true);
    expect(appliesToPartner(a, hotel)).toBe(false);
  });

  it("de matrix toont per afspraak alleen de partners van het juiste type", () => {
    const logies = afspraak({ key: "commissie-logies", title: "Commissieafspraak logies", applies_to: "accommodation_partners" });
    const activiteiten = afspraak({ key: "commissie-activiteiten", title: "Commissieafspraak activiteiten", applies_to: "activity_partners" });
    const matrix = acceptanceMatrix([logies, activiteiten], [], [hotel, beide, activiteit, inactiefHotel]);
    expect(matrix.map((r) => [r.agreement.key, r.partners.map((p) => p.partner.id)])).toEqual([
      ["commissie-activiteiten", ["paal-50-b", "tuktuk-a"]],
      ["commissie-logies", ["paal-50-b", "zeezicht"]],
    ]);
  });
});

describe("sleutel", () => {
  it("laat een liggend streepje staan en maakt de rest netjes", () => {
    expect(normalizeAgreementKey("commissie-logies")).toBe("commissie-logies");
    expect(normalizeAgreementKey("wedding_referral")).toBe("wedding_referral");
    expect(normalizeAgreementKey(" Commissie Activiteiten! ")).toBe("commissie_activiteiten");
    expect(normalizeAgreementKey("--samenwerking__")).toBe("samenwerking");
  });

  it("verandert een bestaande sleutel niet, zodat een nieuwe versie onder dezelfde sleutel komt", () => {
    for (const key of ["wedding_referral", "commissie-activiteiten", "commissie-logies"]) {
      expect(normalizeAgreementKey(key)).toBe(key);
    }
    expect(nextVersion([{ key: "commissie-logies", version: 1 }], normalizeAgreementKey("commissie-logies"))).toBe(2);
  });
});

describe("versies", () => {
  it("neemt per sleutel de laatste gepubliceerde versie en slaat concepten en ingetrokken versies over", () => {
    const alle = [
      afspraak({ version: 1 }),
      afspraak({ version: 2 }),
      afspraak({ version: 3, status: "draft" }),
      afspraak({ key: "samenwerking", version: 1, title: "Samenwerkingsafspraken", applies_to: "all" }),
      afspraak({ key: "samenwerking", version: 2, title: "Samenwerkingsafspraken", applies_to: "all", status: "withdrawn" }),
    ];
    expect(currentAgreements(alle).map((a) => `${a.key}@${a.version}`)).toEqual(["wedding_referral@2", "samenwerking@1"]);
    expect(nextVersion(alle, "wedding_referral")).toBe(4);
    expect(nextVersion(alle, "nieuw")).toBe(1);
  });
});

describe("partnerregeling met bijlagen (docs/plan-partnerregeling.md)", () => {
  // De titels zijn zo gekozen dat het kader op titel vóór de bijlagen sorteert; portaal en admin sorteren op titel.
  const kader = afspraak({ key: "partnerregeling", title: "Partnerregeling Bureau Vlieland", applies_to: "all", effective_from: "2027-01-01" });
  const bijlageA = afspraak({ key: "commissie-activiteiten", title: "Partnerregeling, bijlage A: activiteiten, catering en vervoer", applies_to: "activity_partners", effective_from: "2027-01-01" });
  const bijlageB = afspraak({ key: "commissie-logies", title: "Partnerregeling, bijlage B: logies", applies_to: "accommodation_partners", effective_from: "2027-01-01" });
  const bijlageC = afspraak({ key: "wedding_referral", title: "Partnerregeling, bijlage C: doorverwijzing van bruiloften en evenementen", applies_to: "wedding_referral_partners", effective_from: "2027-01-01" });
  const alle = [bijlageC, bijlageB, bijlageA, kader];

  it("toont het kader eerst en daarna de bijlagen op letter", () => {
    expect(currentAgreements(alle).map((a) => a.key)).toEqual(["partnerregeling", "commissie-activiteiten", "commissie-logies", "wedding_referral"]);
  });

  it("geeft elke partner het kader plus alleen de bijlagen van zijn soort, elk met een eigen akkoord", () => {
    const beide: AgreementPartnerLike = { id: "beide", name: "Beide rollen", is_active: true, receives_wedding_referrals: false, partner_type: "both" };
    const logies: AgreementPartnerLike = { id: "logies", name: "Hotel", is_active: true, receives_wedding_referrals: false, partner_type: "accommodation" };
    const doorverwijzer: AgreementPartnerLike = { id: "paal50", name: "Paal 50", is_active: true, receives_wedding_referrals: true, partner_type: "activity_provider" };
    expect(agreementsForPartner(alle, [], beide).map((s) => s.agreement.key)).toEqual(["partnerregeling", "commissie-activiteiten", "commissie-logies"]);
    expect(agreementsForPartner(alle, [], logies).map((s) => s.agreement.key)).toEqual(["partnerregeling", "commissie-logies"]);
    expect(agreementsForPartner(alle, [], doorverwijzer).map((s) => s.agreement.key)).toEqual(["partnerregeling", "commissie-activiteiten", "wedding_referral"]);

    // Akkoord op het kader en bijlage A; bijlage C blijft open, dus het portaal blijft geblokkeerd.
    const akkoorden = [akkoord(kader.id, "paal50", 1), akkoord(bijlageA.id, "paal50", 1)];
    const stand = agreementsForPartner(alle, akkoorden, doorverwijzer);
    expect(stand.map((s) => `${s.agreement.key}:${s.state}`)).toEqual(["partnerregeling:accepted", "commissie-activiteiten:accepted", "wedding_referral:open"]);
    expect(agreementGate(alle, akkoorden, doorverwijzer, "2027-01-05").blocked).toBe(true);
    expect(agreementGate(alle, [...akkoorden, akkoord(bijlageC.id, "paal50", 1)], doorverwijzer, "2027-01-05").blocked).toBe(false);
  });

  it("houdt de percentagevelden aan de sleutels van de commissiebijlagen", () => {
    expect(isCommissionAgreementKey(bijlageA.key)).toBe(true);
    expect(isCommissionAgreementKey(bijlageB.key)).toBe(true);
    expect(isCommissionAgreementKey(kader.key)).toBe(false);
    expect(isCommissionAgreementKey(bijlageC.key)).toBe(false);
  });
});

describe("stand per partner", () => {
  const v1 = afspraak({ version: 1 });
  const v2 = afspraak({ version: 2, published_at: "2026-12-01T10:00:00Z" });

  it("akkoord op de huidige versie, verouderd bij een eerdere versie, anders open", () => {
    const alle = [v1, v2];
    expect(partnerAgreementState(v2, alle, [akkoord(v2.id, "paal-50", 2)], "paal-50").state).toBe("accepted");
    const verouderd = partnerAgreementState(v2, alle, [akkoord(v1.id, "paal-50", 1)], "paal-50");
    expect(verouderd.state).toBe("outdated");
    expect(verouderd.previous?.version).toBe(1);
    expect(partnerAgreementState(v2, alle, [akkoord(v2.id, "strandhotel-seeduyn", 2)], "paal-50").state).toBe("open");
  });

  it("toont een partner alleen de afspraken die voor hem gelden, en meldt wat open staat", () => {
    const alle = [v1, v2, afspraak({ key: "samenwerking", version: 1, title: "Samenwerkingsafspraken", applies_to: "all" })];
    const akkoorden = [akkoord(v1.id, "paal-50", 1)];
    expect(agreementsForPartner(alle, akkoorden, paal50).map((s) => [s.agreement.key, s.state])).toEqual([
      ["wedding_referral", "outdated"],
      ["samenwerking", "open"],
    ]);
    expect(openAgreementsForPartner(alle, akkoorden, paal50)).toHaveLength(2);
    expect(agreementsForPartner(alle, akkoorden, tuktuk).map((s) => s.agreement.key)).toEqual(["samenwerking"]);
  });

  it("de matrix voor de admin telt akkoord en open per afspraak", () => {
    const alle = [v1, v2];
    const rows = acceptanceMatrix(alle, [akkoord(v2.id, "paal-50", 2), akkoord(v1.id, "strandhotel-seeduyn", 1)], [paal50, seeduyn, tuktuk, oud]);
    expect(rows).toHaveLength(1);
    expect(rows[0].partners.map((p) => [p.partner.id, p.state])).toEqual([
      ["paal-50", "accepted"],
      ["strandhotel-seeduyn", "outdated"],
    ]);
    expect(rows[0].accepted).toBe(1);
    expect(rows[0].open).toBe(1);
  });

  it("de doorverwijzing weet of de partner de huidige regeling heeft geaccepteerd", () => {
    const alle = [v1, v2];
    expect(weddingAgreementAccepted(alle, [akkoord(v2.id, "paal-50", 2)], paal50)?.state).toBe("accepted");
    expect(weddingAgreementAccepted(alle, [], paal50)?.state).toBe("open");
    expect(weddingAgreementAccepted([afspraak({ status: "draft" })], [], paal50)).toBeNull();
    expect(weddingAgreementAccepted(alle, [], tuktuk)).toBeNull();
  });
});

describe("akkoord verplicht", () => {
  const logies = afspraak({ key: "commissie-logies", applies_to: "all", effective_from: "2027-01-01" });

  it("blokkeert zolang een gepubliceerde afspraak op akkoord wacht, ook voor de ingangsdatum", () => {
    const gate = agreementGate([logies], [], paal50, "2026-12-20");
    expect(gate.blocked).toBe(true);
    expect(gate.open.map((s) => s.agreement.id)).toEqual([logies.id]);
  });

  it("laat door na akkoord, bij een concept en zonder afspraken", () => {
    expect(agreementGate([logies], [akkoord(logies.id, "paal-50", 1)], paal50, "2026-12-20").blocked).toBe(false);
    expect(agreementGate([afspraak({ status: "draft" })], [], paal50, "2026-12-20").blocked).toBe(false);
    expect(agreementGate([], [], paal50, "2026-12-20").blocked).toBe(false);
  });

  it("blokkeert opnieuw bij een nieuwe versie", () => {
    const v2 = afspraak({ key: "commissie-logies", applies_to: "all", version: 2 });
    expect(agreementGate([logies, v2], [akkoord(logies.id, "paal-50", 1)], paal50, "2026-12-20").blocked).toBe(true);
  });

  it("uitstel door een beheerder geldt tot en met de datum", () => {
    const uitgesteld = { ...paal50, agreements_deferred_until: "2027-01-15" };
    expect(agreementGate([logies], [], uitgesteld, "2027-01-15").blocked).toBe(false);
    expect(agreementGate([logies], [], uitgesteld, "2027-01-16").blocked).toBe(true);
    expect(agreementGate([logies], [], uitgesteld, "2027-01-16").deferredUntil).toBe("2027-01-15");
  });

  it("een beheerder die meekijkt wordt niet geblokkeerd", () => {
    expect(agreementGate([logies], [], paal50, "2026-12-20", { isImpersonating: true }).blocked).toBe(false);
  });

  it("de pagina Afspraken en het inloggen blijven bereikbaar", () => {
    expect(agreementGateAllows("/partner/afspraken")).toBe(true);
    expect(agreementGateAllows("/partner/reset-password")).toBe(true);
    expect(agreementGateAllows("/partner/werkbank")).toBe(false);
    expect(agreementGateAllows("/partner/facturatie")).toBe(false);
  });
});

describe("dagen open", () => {
  it("rekent vanaf publicatie, of vanaf de ingangsdatum als die later ligt", () => {
    expect(daysOpen(afspraak({ published_at: "2026-09-20T10:00:00Z", effective_from: "2026-09-01" }), "2026-09-30")).toBe(10);
    expect(daysOpen(afspraak({ published_at: "2026-09-20T10:00:00Z", effective_from: "2026-10-01" }), "2026-10-15")).toBe(14);
    expect(daysOpen(afspraak({ published_at: null, effective_from: "2026-10-01" }), "2026-09-15")).toBe(0);
  });
});

describe("publicatiemail", () => {
  const log = (agreement_id: string, partner: string, status: string, sent_at = "2026-12-10T09:00:00Z") => ({
    status,
    related_partner_id: partner,
    sent_at,
    metadata: { agreement_id },
  });

  it("telt per afspraak de partners die de mail kregen, één keer per partner, en mislukt alleen zonder geslaagde poging", () => {
    const stand = agreementMailSummaries([
      log("a1", "zeezicht", "sent"),
      log("a1", "zeezicht", "opened", "2026-12-10T10:00:00Z"),
      log("a1", "seeduyn", "failed"),
      log("a1", "bruin", "failed", "2026-12-10T09:05:00Z"),
      log("a1", "bruin", "sent", "2026-12-11T08:00:00Z"),
      log("a2", "tuktuk", "delivered"),
      { status: "sent", related_partner_id: "x", sent_at: null, metadata: null },
      { ...log("a1", "seeduyn", "sent", "2026-12-24T07:15:00Z"), email_type: "partner_agreement_reminder" },
      { ...log("a1", "seeduyn", "opened", "2026-12-24T09:00:00Z"), email_type: "partner_agreement_reminder" },
      { ...log("a1", "bruin", "failed", "2026-12-24T07:15:00Z"), email_type: "partner_agreement_reminder" },
    ]);
    expect(stand.get("a1")).toEqual({ sent: 2, failed: 1, reminded: 1, lastSentAt: "2026-12-11T08:00:00Z" });
    expect(stand.get("a2")).toEqual({ sent: 1, failed: 0, reminded: 0, lastSentAt: "2026-12-10T09:00:00Z" });
    expect(stand.size).toBe(2);
  });
});

describe("commissiepercentages in een afspraak", () => {
  it("alleen sleutels die met commissie beginnen dragen percentages", () => {
    expect(isCommissionAgreementKey("commissie-logies")).toBe(true);
    expect(isCommissionAgreementKey("Commissie activiteiten")).toBe(true);
    expect(isCommissionAgreementKey("wedding_referral")).toBe(false);
  });

  it("leest alleen geldige percentages en geeft null terug als er niets overblijft", () => {
    expect(parseCommissionTerms({ activity: 20, lodging: "15", fb: 120, overig: 3 })).toEqual({ activity: 20, lodging: 15 });
    expect(parseCommissionTerms({ fb: "" })).toBeNull();
    expect(parseCommissionTerms(null)).toBeNull();
    expect(parseCommissionTerms([20])).toBeNull();
  });

  it("vat de percentages samen in de volgorde activiteiten, logies, f&b", () => {
    expect(commissionTermsSummary({ fb: 8, lodging: 15 })).toBe("logies 15%, f&b 8%");
    expect(commissionTermsSummary(null)).toBe("");
  });

  it("vergelijkt het geaccepteerde percentage met het profiel: gelijk, afwijkend of standaard", () => {
    const lines = compareAgreedCommission({
      commission_percentage: null,
      accommodation_commission_percentage: 10,
      extras_commission_percentage: 8,
      agreed_commission_terms: { activity: 20, lodging: 15, fb: 8 },
    });
    expect(lines.map((l) => [l.kind, l.status])).toEqual([
      ["activity", "default"],
      ["lodging", "deviates"],
      ["fb", "match"],
    ]);
    expect(lines[1]).toMatchObject({ agreed: 15, profile: 10, label: "Logies" });
  });

  it("zonder geaccepteerde afspraak is er niets te vergelijken", () => {
    expect(compareAgreedCommission({ commission_percentage: 20 })).toEqual([]);
  });

  it("f&b leest het eigen f&b-veld en valt pas daarna terug op extra's", () => {
    const terms = { lodging: 15, fb: 8 };
    expect(compareCommissionTerms(terms, { accommodation_commission_percentage: 10, fb_commission_percentage: 0, extras_commission_percentage: 8 }).map((l) => [l.kind, l.profile, l.status])).toEqual([
      ["lodging", 10, "deviates"],
      ["fb", 0, "deviates"],
    ]);
    expect(compareCommissionTerms(terms, { fb_commission_percentage: null, extras_commission_percentage: 8 }).map((l) => [l.kind, l.status])).toEqual([
      ["lodging", "default"],
      ["fb", "match"],
    ]);
  });

  it("vóór het akkoord: WestCord ziet 10 en 8 in plaats van de 15 en 8 uit bijlage B", () => {
    const lines = compareCommissionTerms({ lodging: 15, fb: 8 }, { accommodation_commission_percentage: 10, fb_commission_percentage: 8 });
    expect(lines.filter((l) => l.status === "deviates").map((l) => `${l.label.toLowerCase()} ${l.profile}% in plaats van ${l.agreed}%`)).toEqual(["logies 10% in plaats van 15%"]);
    expect(compareCommissionTerms(null, { accommodation_commission_percentage: 10 })).toEqual([]);
  });

  it("het normtarief van de partner vervangt het algemene percentage voor activiteiten", () => {
    const lines = compareCommissionTerms({ activity: 20 }, { commission_percentage: 10, standard_commission_percentage: 15 });
    expect(lines).toEqual([{ kind: "activity", label: "Activiteiten", agreed: 15, profile: 10, paid: 10, status: "deviates" }]);
    expect(compareCommissionTerms({ activity: 20, lodging: 10 }, { standard_commission_percentage: 15 }).map((l) => l.agreed)).toEqual([15, 10]);
  });

  it("zonder eigen percentage telt de standaard van de bijlageperiode als wat de partner betaalt", () => {
    const standaard = (kind: string) => ({ activity: 20, lodging: 15, fb: 10 })[kind] ?? null;
    const lines = compareCommissionTerms({ lodging: 15, fb: 10 }, { accommodation_commission_percentage: null, fb_commission_percentage: 8 }, standaard);
    expect(lines.map((l) => [l.kind, l.paid, l.status])).toEqual([
      ["lodging", 15, "match"],
      ["fb", 8, "deviates"],
    ]);
  });
});
