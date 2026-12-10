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
