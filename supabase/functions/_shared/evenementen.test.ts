import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import {
  annuleringskosten,
  berekenBestelling,
  berekenVerblijf,
  prijsPerPersoon,
  STANDAARD_STAFFEL,
  type Allotment,
  verblijfVerkoopbaar,
  verdeelBezetting,
  controleerCode,
  kiesDoeksenCode,
  kortingscodeUitRij,
  overgangVoorMollie,
  standenUitRijen,
  verkoopbaar,
  vervalActie,
  type Kortingscode,
  type Optie,
  type Ticketsoort,
} from "./evenementen.ts";

const soort: Ticketsoort = {
  id: "t1", naam: "Weekend", prijs: 254, btwTarief: 9, poolId: "p1", maximum: null, verkoopOpen: null, verkoopSluit: null,
  minPerBestelling: 1, maxPerBestelling: 6, zichtbaarheid: "openbaar", bevatLogies: false, nachten: null,
};
const optie: Optie = { id: "o1", naam: "Diner", prijs: 45, btwTarief: 9, per: "persoon", poolId: null, alleenMetCode: false };
const nu = new Date("2027-01-10T12:00:00Z");

Deno.test("verkoopbaar: pool met buffer begrenst, laatste plaatsen tellen", () => {
  const pool = { id: "p1", naam: "Zaal", maximum: 100, buffer: 5 };
  const stand = { poolId: "p1", verkocht: 90, gereserveerd: 3 };
  assertEquals(verkoopbaar(soort, 2, { nu, pool, stand }), { ok: true, vrij: 2 });
  assertEquals(verkoopbaar(soort, 3, { nu, pool, stand }), { ok: false, reden: "te_veel" });
  assertEquals(verkoopbaar(soort, 1, { nu, pool, stand: { poolId: "p1", verkocht: 95, gereserveerd: 0 } }), { ok: false, reden: "vol" });
});

Deno.test("verkoopbaar: alleen met code zonder code is onzichtbaar", () => {
  assertEquals(verkoopbaar({ ...soort, zichtbaarheid: "met_code" }, 1, { nu }), { ok: false, reden: "niet_zichtbaar" });
  assertEquals(verkoopbaar({ ...soort, zichtbaarheid: "met_code" }, 1, { nu, codeOntgrendelt: true }), { ok: true, vrij: null });
});

Deno.test("berekenBestelling: percentagekorting alleen op tickets, btw per tarief", () => {
  const code: Kortingscode = { id: "k", code: "FILM10", soort: "percentage", waarde: 10, geldigVoorTicketsoorten: [], geldigVoorOpties: [], maxGebruik: null, gebruikt: 0, geldigVan: null, geldigTot: null };
  const b = berekenBestelling({ tickets: [{ ticketsoortId: "t1", aantal: 2 }], opties: [{ optieId: "o1", aantal: 2 }] }, { ticketsoorten: [soort], opties: [{ ...optie, btwTarief: 21 }] }, code);
  assertEquals(b.aantalPersonen, 2);
  assertEquals(b.korting, 50.8);
  assertEquals(b.totaal, 508 + 90 - 50.8);
  assertEquals(b.regels.length, 3);
  assertEquals(b.btwPerTarief.map((x) => x.tarief), [21, 9]);
});

Deno.test("controleerCode: hoofdletters en spaties maken niet uit, opgebruikt telt", () => {
  const code = kortingscodeUitRij({ id: "k", code: "VIP-2027", soort: "ticketsoort_zichtbaar", waarde: null, geldig_voor: { ticketsoorten: ["t9"] }, max_gebruik: 1, gebruikt: 0, geldig_van: null, geldig_tot: null });
  assertEquals(controleerCode(" vip-2027 ", [code], nu).ok, true);
  assertEquals(controleerCode("vip-2027", [{ ...code, gebruikt: 1 }], nu), { ok: false, reden: "opgebruikt" });
  assertEquals(code.geldigVoorTicketsoorten, ["t9"]);
});

Deno.test("vervalActie: herinneren na een dag, vervallen na de termijn", () => {
  const b = { status: "wacht_op_betaling", aangemaaktOp: new Date("2027-01-09T10:00:00Z"), herinnerdOp: null, betaaltermijnTot: new Date("2027-01-11T10:00:00Z") };
  assertEquals(vervalActie(b, nu), "herinneren");
  assertEquals(vervalActie({ ...b, herinnerdOp: nu }, nu), "niets");
  assertEquals(vervalActie(b, new Date("2027-01-11T10:00:01Z")), "vervallen");
  assertEquals(vervalActie({ ...b, status: "betaald" }, nu), "niets");
});

Deno.test("overgangVoorMollie: betaald is idempotent, mislukt heropent de termijn", () => {
  assertEquals(overgangVoorMollie("gereserveerd", { status: "paid", bedrag: 100, terugbetaald: 0 }), { actie: "betaald" });
  assertEquals(overgangVoorMollie("betaald", { status: "paid", bedrag: 100, terugbetaald: 0 }), { actie: "niets" });
  assertEquals(overgangVoorMollie("gereserveerd", { status: "expired", bedrag: 100, terugbetaald: 0 }), { actie: "mislukt", nieuweStatus: "wacht_op_betaling" });
  assertEquals(overgangVoorMollie("betaald", { status: "paid", bedrag: 100, terugbetaald: 100 }), { actie: "terugbetaald", bedrag: 100, volledig: true });
});

Deno.test("kiesDoeksenCode: eerste vrije uit de voorraad, anders de algemene", () => {
  const editie = { doeksenCode: "ALGEMEEN", doeksenCodes: ["A1", "A2"] };
  assertEquals(kiesDoeksenCode(editie, ["A1", null]), "A2");
  assertEquals(kiesDoeksenCode(editie, ["A1", "A2"]), "ALGEMEEN");
  assertEquals(kiesDoeksenCode({ doeksenCode: null, doeksenCodes: [] }, []), null);
});

Deno.test("standenUitRijen: pools apart, soorten en opties als totaal bezet", () => {
  const s = standenUitRijen([
    { soort: "pool", ref_id: "p1", verkocht: "10", gereserveerd: "2" },
    { soort: "ticketsoort", ref_id: "t1", verkocht: 4, gereserveerd: 1 },
  ]);
  assertEquals(s.pools.get("p1"), { poolId: "p1", verkocht: 10, gereserveerd: 2 });
  assertEquals(s.soorten.get("t1"), 5);
});

const hotel: Allotment = {
  id: "a1", partnerId: "p1", partnerNaam: "Hotel Zeezicht", kamertype: "Comfort", maxBezetting: 2, aantal: 10,
  bijdragePp: 60, toeslagEenpersoons: 30, verlengingPrijsPerNacht: 55, maxExtraNachten: 2, btwTarief: 9,
  verzorging: "logies_ontbijt", aankomst: "2027-10-01", vertrek: "2027-10-03", releasedatum: "2027-08-20",
};

Deno.test("verblijf: bezetting, prijs per persoon en kamerregels in naam van de partner", () => {
  assertEquals(verdeelBezetting(3, 0, 0), { ok: false, reden: "oneven" });
  assertEquals(prijsPerPersoon(hotel, "een", 1), 265);
  const regels = berekenVerblijf({ allotmentId: "a1", een: 1, delen: 0, extraNachtenVoor: 0, extraNachtenNa: 0 }, hotel, 3);
  assertEquals(regels.map((r) => [r.bezetting, r.aantal, r.kamers, r.bedrag, r.verkoper]), [["twee", 2, 1, 240, "partner"], ["een", 1, 1, 180, "partner"]]);
  const b = berekenBestelling({ tickets: [{ ticketsoortId: "t1", aantal: 3 }], opties: [], verblijf: { allotmentId: "a1", een: 1, delen: 0, extraNachtenVoor: 0, extraNachtenNa: 0 } }, { ticketsoorten: [soort], opties: [], allotments: [hotel] }, null);
  assertEquals(b.totaal, 762 + 420);
});

Deno.test("verblijf: vrije kamers en releasedatum", () => {
  const stand = { allotmentId: "a1", verkocht: 9, gereserveerd: 0 };
  assertEquals(verblijfVerkoopbaar(hotel, { extraNachtenVoor: 0, extraNachtenNa: 0 }, 1, { vandaag: "2027-05-01", stand }), { ok: true, vrij: 1 });
  assertEquals(verblijfVerkoopbaar(hotel, { extraNachtenVoor: 0, extraNachtenNa: 0 }, 2, { vandaag: "2027-05-01", stand }), { ok: false, reden: "te_veel" });
  assertEquals(verblijfVerkoopbaar(hotel, { extraNachtenVoor: 0, extraNachtenNa: 0 }, 1, { vandaag: "2027-08-21", stand }), { ok: false, reden: "release_voorbij" });
});

Deno.test("annuleringskosten: tickets volledig, verblijf naar de staffel", () => {
  const k = annuleringskosten(
    [{ soort: "ticket", omschrijving: "Weekend", bedrag: 254 }, { soort: "kamer", omschrijving: "Hotel", bedrag: 240, aankomst: "2027-10-01" }],
    new Date("2027-09-01T12:00:00Z"),
    STANDAARD_STAFFEL,
  );
  assertEquals(k.perRegel[1].percentage, 60);
  assertEquals(k.kosten, 254 + 144);
  assertEquals(k.terug, 96);
});
