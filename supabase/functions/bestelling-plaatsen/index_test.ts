import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { controleerBestelling, valideerInvoer } from "./index.ts";
import { standenUitRijen } from "../_shared/evenementen.ts";

const editieId = "6f1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d";
const t1 = "11111111-1111-4111-8111-111111111111";
const o1 = "22222222-2222-4222-8222-222222222222";
const geldig = {
  editieId,
  tickets: [{ ticketsoortId: t1, aantal: 2 }],
  opties: [],
  koper: { naam: "Anne de Vries", email: "Anne@Example.org" },
  akkoord: true,
  betaalwijze: "mollie",
};

Deno.test("valideerInvoer: wijst onvolledige invoer af met een tekst voor de gast", () => {
  assertEquals(valideerInvoer(null), { ok: false, fout: "Ongeldige aanvraag." });
  assertEquals(valideerInvoer({ ...geldig, tickets: [] }).ok, false);
  assertEquals(valideerInvoer({ ...geldig, akkoord: false }), { ok: false, fout: "Ga akkoord met de voorwaarden om te bestellen." });
  assertEquals(valideerInvoer({ ...geldig, koper: { naam: "A", email: "x" } }), { ok: false, fout: "Vul uw naam in." });
  assertEquals(valideerInvoer({ ...geldig, betaalwijze: "contant" }), { ok: false, fout: "Kies hoe u wilt betalen." });
});

Deno.test("valideerInvoer: normaliseert e-mail en knipt tekstvelden", () => {
  const v = valideerInvoer({ ...geldig, code: "  film10 ", dieet: "vegetarisch" });
  if (!v.ok) throw new Error(v.fout);
  assertEquals(v.invoer.koper.email, "anne@example.org");
  assertEquals(v.invoer.code, "film10");
  assertEquals(v.invoer.dieet, "vegetarisch");
  assertEquals(v.invoer.betaalwijze, "mollie");
});

const catalogus = {
  ticketsoorten: [{
    id: t1, naam: "Weekend", prijs: 254, btwTarief: 9, poolId: "p1", maximum: null, verkoopOpen: null, verkoopSluit: null,
    minPerBestelling: 1, maxPerBestelling: 6, zichtbaarheid: "openbaar" as const, bevatLogies: false, nachten: null,
  }],
  opties: [{ id: o1, naam: "Diner", prijs: 45, btwTarief: 9, per: "persoon" as const, poolId: null, alleenMetCode: false }],
  pools: [{ id: "p1", naam: "Zaal", maximum: 10, buffer: 1 }],
  codes: [],
};
const nu = new Date("2027-01-10T12:00:00Z");

Deno.test("controleerBestelling: rekent door wat verkoopbaar is", () => {
  const v = valideerInvoer({ ...geldig, opties: [{ optieId: o1, aantal: 2 }] });
  if (!v.ok) throw new Error(v.fout);
  const c = controleerBestelling(v.invoer, catalogus, standenUitRijen([{ soort: "pool", ref_id: "p1", verkocht: 5, gereserveerd: 0 }]), nu);
  if (!c.ok) throw new Error(c.fout);
  assertEquals(c.berekening.totaal, 598);
  assertEquals(c.berekening.aantalPersonen, 2);
});

Deno.test("controleerBestelling: vol is vol, ook met de buffer", () => {
  const v = valideerInvoer(geldig);
  if (!v.ok) throw new Error(v.fout);
  const c = controleerBestelling(v.invoer, catalogus, standenUitRijen([{ soort: "pool", ref_id: "p1", verkocht: 8, gereserveerd: 0 }]), nu);
  assertEquals(c.ok, false);
  if (!c.ok) assertEquals(c.fout, "Weekend: Er zijn niet zoveel plaatsen meer beschikbaar.");
});

Deno.test("controleerBestelling: onbekende code stopt de bestelling", () => {
  const v = valideerInvoer({ ...geldig, code: "NIKS" });
  if (!v.ok) throw new Error(v.fout);
  const c = controleerBestelling(v.invoer, catalogus, standenUitRijen([]), nu);
  assertEquals(c, { ok: false, fout: "Deze code kennen wij niet." });
});

const a1 = "33333333-3333-4333-8333-333333333333";
const hotel = {
  id: a1, partnerId: "p1", partnerNaam: "Hotel Zeezicht", kamertype: "Comfort", maxBezetting: 2, aantal: 3,
  bijdragePp: 60, toeslagEenpersoons: 30, verlengingPrijsPerNacht: null, maxExtraNachten: 1, btwTarief: 9,
  verzorging: "logies_ontbijt" as const, aankomst: "2027-10-01", vertrek: "2027-10-03", releasedatum: "2027-08-20",
};
const arrangement = { ...catalogus, ticketsoorten: [{ ...catalogus.ticketsoorten[0], bevatLogies: true, nachten: 2 }], allotments: [hotel] };

Deno.test("verblijf: een arrangement zonder kamer stopt, met kamer rekent het verblijf mee", () => {
  const zonder = valideerInvoer(geldig);
  if (!zonder.ok) throw new Error(zonder.fout);
  assertEquals(controleerBestelling(zonder.invoer, arrangement, standenUitRijen([]), nu), { ok: false, fout: "Kies een hotel voor uw verblijf." });

  const met = valideerInvoer({ ...geldig, verblijf: { allotmentId: a1, een: 0, delen: 0, extraNachtenVoor: 0, extraNachtenNa: 0 } });
  if (!met.ok) throw new Error(met.fout);
  const c = controleerBestelling(met.invoer, arrangement, standenUitRijen([]), nu);
  if (!c.ok) throw new Error(c.fout);
  assertEquals(c.berekening.totaal, 508 + 240);
  assertEquals(c.berekening.regels[1].kamers, 1);
});

Deno.test("verblijf: kamerkeuze moet kloppen en het hotel moet plek hebben", () => {
  const oneven = valideerInvoer({ ...geldig, tickets: [{ ticketsoortId: t1, aantal: 3 }], verblijf: { allotmentId: a1, een: 0, delen: 0 } });
  if (!oneven.ok) throw new Error(oneven.fout);
  assertEquals(controleerBestelling(oneven.invoer, arrangement, standenUitRijen([]), nu).ok, false);

  const vol = valideerInvoer({ ...geldig, verblijf: { allotmentId: a1, een: 0, delen: 0 } });
  if (!vol.ok) throw new Error(vol.fout);
  assertEquals(controleerBestelling(vol.invoer, arrangement, standenUitRijen([{ soort: "allotment", ref_id: a1, verkocht: 3, gereserveerd: 0 }]), nu), { ok: false, fout: "Hotel Zeezicht: Dit hotel is voor deze editie vol." });

  assertEquals(valideerInvoer({ ...geldig, verblijf: { allotmentId: "x" } }), { ok: false, fout: "De kamerkeuze is niet volledig." });
});
