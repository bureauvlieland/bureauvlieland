import { describe, it, expect } from "vitest";
import { berekenBestelling } from "@/lib/evenementen/prijs";
import { controleerCode } from "@/lib/evenementen/kortingscode";
import type { Kortingscode, Optie, Ticketsoort } from "@/lib/evenementen/types";

const ticket: Ticketsoort = {
  id: "t1", naam: "Amusetour 12.00 uur", prijs: 79.5, btwTarief: 9, poolId: "p1", maximum: null,
  verkoopOpen: null, verkoopSluit: null, minPerBestelling: 1, maxPerBestelling: 10,
  zichtbaarheid: "openbaar", bevatLogies: false, nachten: null,
};
const proeverij: Optie = { id: "o1", naam: "Rondleiding en proeverij Fortuna", prijs: 17.5, btwTarief: 21, per: "persoon", poolId: null, alleenMetCode: false };
const fiets: Optie = { id: "o2", naam: "Fietsen (per bestelling)", prijs: 10, btwTarief: 21, per: "bestelling", poolId: null, alleenMetCode: false };
const cat = { ticketsoorten: [ticket], opties: [proeverij, fiets] };
const code = (over: Partial<Kortingscode>): Kortingscode => ({
  id: "c", code: "WAD", soort: "percentage", waarde: 10, geldigVoorTicketsoorten: [], geldigVoorOpties: [],
  maxGebruik: null, gebruikt: 0, geldigVan: null, geldigTot: null, ...over,
});

describe("berekenBestelling", () => {
  it("telt tickets en opties, per persoon en per bestelling", () => {
    const b = berekenBestelling({ tickets: [{ ticketsoortId: "t1", aantal: 2 }], opties: [{ optieId: "o1", aantal: 2 }, { optieId: "o2", aantal: 2 }] }, cat, null);
    expect(b.aantalPersonen).toBe(2);
    expect(b.regels.map((r) => r.bedrag)).toEqual([159, 35, 10]);
    expect(b.totaal).toBe(204);
    expect(b.korting).toBe(0);
  });
  it("splitst btw per tarief uit bedragen inclusief", () => {
    const b = berekenBestelling({ tickets: [{ ticketsoortId: "t1", aantal: 1 }], opties: [{ optieId: "o1", aantal: 1 }] }, cat, null);
    expect(b.btwPerTarief).toEqual([
      { tarief: 21, grondslag: 14.46, btw: 3.04 },
      { tarief: 9, grondslag: 72.94, btw: 6.56 },
    ]);
  });
  it("past een percentage toe op de tickets, niet op opties", () => {
    const b = berekenBestelling({ tickets: [{ ticketsoortId: "t1", aantal: 2 }], opties: [{ optieId: "o1", aantal: 2 }] }, cat, code({}));
    expect(b.korting).toBe(15.9);
    expect(b.totaal).toBe(178.1);
    expect(b.regels.at(-1)).toMatchObject({ soort: "korting", bedrag: -15.9, btwTarief: 9 });
  });
  it("een bedragkorting gaat nooit boven de ticketomzet", () => {
    const b = berekenBestelling({ tickets: [{ ticketsoortId: "t1", aantal: 1 }], opties: [] }, cat, code({ soort: "bedrag", waarde: 100 }));
    expect(b.korting).toBe(79.5);
    expect(b.totaal).toBe(0);
  });
  it("maakt een optie gratis met een ledencode, met de naam erbij", () => {
    const b = berekenBestelling({ tickets: [{ ticketsoortId: "t1", aantal: 1 }], opties: [{ optieId: "o1", aantal: 1 }] }, cat, code({ soort: "optie_gratis", geldigVoorOpties: ["o1"] }));
    expect(b.regels[1]).toMatchObject({ bedrag: 0, omschrijving: "Rondleiding en proeverij Fortuna (gratis met code)" });
    expect(b.totaal).toBe(79.5);
  });
  it("weigert onbekende ticketsoorten", () => {
    expect(() => berekenBestelling({ tickets: [{ ticketsoortId: "x", aantal: 1 }], opties: [] }, cat, null)).toThrow(/Onbekende ticketsoort/);
  });
});

describe("controleerCode", () => {
  const nu = new Date("2027-03-01T12:00:00Z");
  it("vergelijkt zonder hoofdletters en spaties", () => {
    expect(controleerCode(" wad ", [code({})], nu)).toMatchObject({ ok: true });
  });
  it("kent geldigheid en gebruik", () => {
    expect(controleerCode("WAD", [code({ geldigTot: "2027-02-01" })], nu)).toEqual({ ok: false, reden: "verlopen" });
    expect(controleerCode("WAD", [code({ geldigVan: "2027-04-01" })], nu)).toEqual({ ok: false, reden: "nog_niet_geldig" });
    expect(controleerCode("WAD", [code({ maxGebruik: 3, gebruikt: 3 })], nu)).toEqual({ ok: false, reden: "opgebruikt" });
    expect(controleerCode("NEE", [code({})], nu)).toEqual({ ok: false, reden: "onbekend" });
    expect(controleerCode("", [code({})], nu)).toEqual({ ok: false, reden: "onbekend" });
  });
});
