import { describe, it, expect } from "vitest";
import { beschikbaar, isLaatstePlaatsen, verkoopbaar } from "@/lib/evenementen/capaciteit";
import type { Pool, Ticketsoort } from "@/lib/evenementen/types";

const pool: Pool = { id: "zaal", naam: "Zaal 1", maximum: 100, buffer: 4 };
const soort = (over: Partial<Ticketsoort> = {}): Ticketsoort => ({
  id: "pp", naam: "Passe-partout", prijs: 60, btwTarief: 9, poolId: "zaal", maximum: null,
  verkoopOpen: null, verkoopSluit: null, minPerBestelling: 1, maxPerBestelling: 10,
  zichtbaarheid: "openbaar", bevatLogies: false, nachten: null, ...over,
});
const nu = new Date("2027-03-01T12:00:00Z");

describe("beschikbaar", () => {
  it("trekt buffer, verkocht en gereserveerd af en gaat nooit onder nul", () => {
    expect(beschikbaar(pool, { poolId: "zaal", verkocht: 90, gereserveerd: 3 })).toBe(3);
    expect(beschikbaar(pool, { poolId: "zaal", verkocht: 99, gereserveerd: 5 })).toBe(0);
    expect(beschikbaar(pool, undefined)).toBe(96);
  });
  it("laatste plaatsen bij 10 procent, minimaal 3", () => {
    expect(isLaatstePlaatsen(pool, { poolId: "zaal", verkocht: 86, gereserveerd: 0 })).toBe(true);
    expect(isLaatstePlaatsen(pool, { poolId: "zaal", verkocht: 50, gereserveerd: 0 })).toBe(false);
    expect(isLaatstePlaatsen(pool, { poolId: "zaal", verkocht: 96, gereserveerd: 0 })).toBe(false);
    expect(isLaatstePlaatsen({ ...pool, maximum: 12, buffer: 0 }, { poolId: "zaal", verkocht: 9, gereserveerd: 0 })).toBe(true);
  });
});

describe("verkoopbaar", () => {
  it("blokkeert buiten het verkoopvenster", () => {
    expect(verkoopbaar(soort({ verkoopOpen: "2027-03-02T00:00:00Z" }), 1, { nu })).toEqual({ ok: false, reden: "nog_niet_open" });
    expect(verkoopbaar(soort({ verkoopSluit: "2027-03-01T12:00:00Z" }), 1, { nu })).toEqual({ ok: false, reden: "gesloten" });
  });
  it("respecteert minimum en maximum per bestelling", () => {
    expect(verkoopbaar(soort({ minPerBestelling: 2 }), 1, { nu })).toEqual({ ok: false, reden: "te_weinig" });
    expect(verkoopbaar(soort(), 11, { nu })).toEqual({ ok: false, reden: "te_veel" });
  });
  it("blokkeert als de pool vol is en meldt te veel als er minder vrij is dan gevraagd", () => {
    expect(verkoopbaar(soort(), 2, { nu, pool, stand: { poolId: "zaal", verkocht: 96, gereserveerd: 0 } })).toEqual({ ok: false, reden: "vol" });
    expect(verkoopbaar(soort(), 5, { nu, pool, stand: { poolId: "zaal", verkocht: 94, gereserveerd: 0 } })).toEqual({ ok: false, reden: "te_veel" });
    expect(verkoopbaar(soort(), 2, { nu, pool, stand: { poolId: "zaal", verkocht: 94, gereserveerd: 0 } })).toEqual({ ok: true, vrij: 2 });
  });
  it("neemt het kleinste van pool en eigen maximum", () => {
    expect(verkoopbaar(soort({ maximum: 5 }), 3, { nu, pool, soortBezet: 4 })).toEqual({ ok: false, reden: "te_veel" });
    expect(verkoopbaar(soort({ maximum: 5 }), 1, { nu, pool, soortBezet: 4 })).toEqual({ ok: true, vrij: 1 });
  });
  it("verbergt soorten die alleen met code zichtbaar zijn", () => {
    expect(verkoopbaar(soort({ zichtbaarheid: "met_code" }), 1, { nu })).toEqual({ ok: false, reden: "niet_zichtbaar" });
    expect(verkoopbaar(soort({ zichtbaarheid: "met_code" }), 1, { nu, codeOntgrendelt: true })).toEqual({ ok: true, vrij: null });
  });
});
