import { describe, it, expect } from "vitest";
import { annuleringskosten, berekenVerblijf, kamersNodig, nachtenTussen, prijsPerPersoon, staffelPercentage, staffelUitJson, STANDAARD_STAFFEL, verblijfVerkoopbaar, verdeelBezetting } from "@/lib/evenementen/logies";
import { berekenBestelling } from "@/lib/evenementen/prijs";
import { standenUitRijen } from "@/lib/evenementen/standen";
import type { Allotment, Ticketsoort } from "@/lib/evenementen/types";

const hotel: Allotment = {
  id: "a1", partnerId: "p1", partnerNaam: "Hotel Zeezicht", kamertype: "Comfort", maxBezetting: 2, aantal: 10,
  bijdragePp: 60, toeslagEenpersoons: 30, verlengingPrijsPerNacht: 55, maxExtraNachten: 2, btwTarief: 9,
  verzorging: "logies_ontbijt", aankomst: "2027-10-01", vertrek: "2027-10-03", releasedatum: "2027-08-20",
};
const arrangement: Ticketsoort = {
  id: "t1", naam: "Fotografieweekend", prijs: 195, btwTarief: 9, poolId: null, maximum: null, verkoopOpen: null, verkoopSluit: null,
  minPerBestelling: 1, maxPerBestelling: 6, zichtbaarheid: "openbaar", bevatLogies: true, nachten: 2,
};

describe("bezetting", () => {
  it("verdeelt wie alleen slaapt, wie deelt en wie met z'n tweeën gaat", () => {
    expect(verdeelBezetting(5, 1, 0)).toEqual({ ok: true, twee: 2, tweePersonen: 4, een: 1, delen: 0 });
    expect(verdeelBezetting(3, 0, 1)).toEqual({ ok: true, twee: 1, tweePersonen: 2, een: 0, delen: 1 });
  });
  it("laat niemand over en niet meer keuzes dan personen", () => {
    expect(verdeelBezetting(3, 0, 0)).toEqual({ ok: false, reden: "oneven" });
    expect(verdeelBezetting(2, 2, 1)).toEqual({ ok: false, reden: "te_veel" });
  });
  it("telt kamers: delen is een halve kamer, naar boven afgerond", () => {
    expect(kamersNodig({ twee: 2, een: 1, delen: 3 })).toBe(5);
    expect(kamersNodig({ twee: 0, een: 0, delen: 2 })).toBe(1);
  });
});

describe("prijs van het verblijf", () => {
  it("rekent per persoon per nacht op een tweepersoonskamer, met toeslag voor alleen", () => {
    expect(nachtenTussen(hotel.aankomst, hotel.vertrek)).toBe(2);
    expect(prijsPerPersoon(hotel, "twee", 0)).toBe(120);
    expect(prijsPerPersoon(hotel, "een", 0)).toBe(180);
    expect(prijsPerPersoon(hotel, "delen", 0)).toBe(120);
  });
  it("extra nachten tegen de verlengingsprijs; de toeslag telt ook over extra nachten", () => {
    expect(prijsPerPersoon(hotel, "twee", 1)).toBe(175);
    expect(prijsPerPersoon(hotel, "een", 1)).toBe(265);
    expect(prijsPerPersoon({ ...hotel, verlengingPrijsPerNacht: null }, "twee", 1)).toBe(180);
  });
  it("maakt één kamerregel per bezetting, in naam van de partner, met de datums", () => {
    const regels = berekenVerblijf({ allotmentId: "a1", een: 1, delen: 1, extraNachtenVoor: 1, extraNachtenNa: 0 }, hotel, 4);
    expect(regels).toHaveLength(3);
    expect(regels[0]).toMatchObject({ soort: "kamer", verkoper: "partner", bezetting: "twee", aantal: 2, kamers: 1, prijsPerStuk: 175, bedrag: 350, nachten: 3, aankomst: "2027-09-30", vertrek: "2027-10-03" });
    expect(regels[1]).toMatchObject({ bezetting: "een", aantal: 1, kamers: 1, bedrag: 265 });
    expect(regels[2]).toMatchObject({ bezetting: "delen", aantal: 1, kamers: 1, bedrag: 175 });
    expect(regels[0].omschrijving).toBe("Hotel Zeezicht, Comfort (tweepersoonskamer), 3 nachten waarvan 1 extra, overnachting met ontbijt");
  });
  it("zit in de bestelling na de tickets; korting raakt het verblijf niet", () => {
    const b = berekenBestelling(
      { tickets: [{ ticketsoortId: "t1", aantal: 2 }], opties: [], verblijf: { allotmentId: "a1", een: 0, delen: 0, extraNachtenVoor: 0, extraNachtenNa: 0 } },
      { ticketsoorten: [arrangement], opties: [], allotments: [hotel] },
      { id: "c", code: "X", soort: "percentage", waarde: 10, geldigVoorTicketsoorten: [], geldigVoorOpties: [], maxGebruik: null, gebruikt: 0, geldigVan: null, geldigTot: null },
    );
    expect(b.regels.map((r) => r.soort)).toEqual(["ticket", "kamer", "korting"]);
    expect(b.korting).toBe(39);
    expect(b.totaal).toBe(390 + 240 - 39);
  });
  it("weigert een onbekend allotment", () => {
    expect(() => berekenBestelling({ tickets: [{ ticketsoortId: "t1", aantal: 1 }], opties: [], verblijf: { allotmentId: "x", een: 1, delen: 0, extraNachtenVoor: 0, extraNachtenNa: 0 } }, { ticketsoorten: [arrangement], opties: [], allotments: [hotel] }, null)).toThrow(/Onbekend allotment/);
  });
});

describe("verkoopbaarheid van kamers", () => {
  const stand = { allotmentId: "a1", verkocht: 7, gereserveerd: 2 };
  it("telt vrije kamers zonder buffer en kent de releasedatum", () => {
    expect(verblijfVerkoopbaar(hotel, { extraNachtenVoor: 0, extraNachtenNa: 0 }, 1, { vandaag: "2027-05-01", stand })).toEqual({ ok: true, vrij: 1 });
    expect(verblijfVerkoopbaar(hotel, { extraNachtenVoor: 0, extraNachtenNa: 0 }, 2, { vandaag: "2027-05-01", stand })).toEqual({ ok: false, reden: "te_veel" });
    expect(verblijfVerkoopbaar(hotel, { extraNachtenVoor: 0, extraNachtenNa: 0 }, 1, { vandaag: "2027-05-01", stand: { ...stand, verkocht: 8 } })).toEqual({ ok: false, reden: "vol" });
    expect(verblijfVerkoopbaar(hotel, { extraNachtenVoor: 0, extraNachtenNa: 0 }, 1, { vandaag: "2027-08-21", stand })).toEqual({ ok: false, reden: "release_voorbij" });
    expect(verblijfVerkoopbaar(hotel, { extraNachtenVoor: 2, extraNachtenNa: 1 }, 1, { vandaag: "2027-05-01", stand })).toEqual({ ok: false, reden: "te_veel_nachten" });
  });
  it("leest de allotmentstand uit de verkoopstand", () => {
    const s = standenUitRijen([{ soort: "allotment", ref_id: "a1", verkocht: "3", gereserveerd: 1 }]);
    expect(s.allotments.get("a1")).toEqual({ allotmentId: "a1", verkocht: 3, gereserveerd: 1 });
  });
});

describe("annuleringsstaffel", () => {
  it("tot 42 dagen 30 procent, tot 14 dagen 60, daarna alles", () => {
    expect(staffelPercentage(STANDAARD_STAFFEL, 60)).toBe(30);
    expect(staffelPercentage(STANDAARD_STAFFEL, 42)).toBe(30);
    expect(staffelPercentage(STANDAARD_STAFFEL, 20)).toBe(60);
    expect(staffelPercentage(STANDAARD_STAFFEL, 3)).toBe(100);
    expect(staffelPercentage(STANDAARD_STAFFEL, -2)).toBe(100);
  });
  it("valt terug op de standaard bij lege of kromme instellingen", () => {
    expect(staffelUitJson(null)).toBe(STANDAARD_STAFFEL);
    expect(staffelUitJson([{ tot_dagen: "30", percentage: "50" }])).toEqual([{ tot_dagen: 30, percentage: 50 }]);
  });
  it("tickets niet restitueerbaar, verblijf naar de staffel, korting telt mee", () => {
    const regels = [
      { soort: "ticket" as const, omschrijving: "Weekend", bedrag: 390 },
      { soort: "kamer" as const, omschrijving: "Hotel", bedrag: 240, aankomst: "2027-10-01" },
      { soort: "korting" as const, omschrijving: "Korting", bedrag: -39 },
    ];
    const k = annuleringskosten(regels, new Date("2027-08-01T12:00:00Z"), STANDAARD_STAFFEL);
    expect(k.perRegel[1]).toMatchObject({ percentage: 30, kosten: 72 });
    expect(k.kosten).toBe(390 + 72 - 39);
    expect(k.terug).toBe(168);
  });
});
