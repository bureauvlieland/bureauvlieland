import { describe, it, expect } from "vitest";
import { bepaalEditieStatus } from "@/lib/evenementen/editieStatus";
import { vervalActie, gereserveerdTot, betaaltermijnTot } from "@/lib/evenementen/betaaltermijn";
import { overgangVoorMollie } from "@/lib/evenementen/mollieStatus";
import { bootTekst } from "@/lib/evenementen/boot";

const nu = new Date("2027-03-01T12:00:00Z");
const pool = { id: "p", naam: "Zaal", maximum: 10, buffer: 0 };
const editie = { status: "open", verkoopOpen: null, verkoopSluit: null, begin: "2027-09-25" };

describe("bepaalEditieStatus", () => {
  it("handmatige statussen winnen", () => {
    expect(bepaalEditieStatus({ ...editie, status: "concept" }, [pool], [], nu)).toBe("concept");
    expect(bepaalEditieStatus({ ...editie, status: "afgelast" }, [pool], [], nu)).toBe("afgelast");
  });
  it("gesloten buiten het venster of na de datum", () => {
    expect(bepaalEditieStatus({ ...editie, verkoopOpen: "2027-04-01T00:00:00Z" }, [pool], [], nu)).toBe("gesloten");
    expect(bepaalEditieStatus({ ...editie, begin: "2027-02-01" }, [pool], [], nu)).toBe("gesloten");
  });
  it("vol als alle pools vol zijn, laatste plaatsen als er één krap is", () => {
    expect(bepaalEditieStatus(editie, [pool], [{ poolId: "p", verkocht: 10, gereserveerd: 0 }], nu)).toBe("vol");
    expect(bepaalEditieStatus(editie, [pool], [{ poolId: "p", verkocht: 8, gereserveerd: 0 }], nu)).toBe("laatste_plaatsen");
    expect(bepaalEditieStatus(editie, [pool], [], nu)).toBe("open");
  });
});

describe("betaaltermijn", () => {
  it("reserveert vijftien minuten en geeft twee dagen", () => {
    expect(gereserveerdTot(nu).toISOString()).toBe("2027-03-01T12:15:00.000Z");
    expect(betaaltermijnTot(nu).toISOString()).toBe("2027-03-03T12:00:00.000Z");
  });
  it("herinnert na een dag en laat vervallen na de termijn", () => {
    const b = { status: "wacht_op_betaling", aangemaaktOp: new Date("2027-02-28T12:00:00Z"), herinnerdOp: null, betaaltermijnTot: new Date("2027-03-02T12:00:00Z") };
    expect(vervalActie(b, nu)).toBe("herinneren");
    expect(vervalActie({ ...b, herinnerdOp: nu }, nu)).toBe("niets");
    expect(vervalActie(b, new Date("2027-03-02T12:00:00Z"))).toBe("vervallen");
    expect(vervalActie({ ...b, status: "betaald" }, new Date("2027-03-05T12:00:00Z"))).toBe("niets");
  });
});

describe("overgangVoorMollie", () => {
  it("is idempotent voor betaald", () => {
    expect(overgangVoorMollie("wacht_op_betaling", { status: "paid", bedrag: 79.5, terugbetaald: 0 })).toEqual({ actie: "betaald" });
    expect(overgangVoorMollie("betaald", { status: "paid", bedrag: 79.5, terugbetaald: 0 })).toEqual({ actie: "niets" });
  });
  it("zet een mislukte poging terug naar wacht op betaling, de reservering blijft", () => {
    expect(overgangVoorMollie("gereserveerd", { status: "expired", bedrag: 79.5, terugbetaald: 0 })).toEqual({ actie: "mislukt", nieuweStatus: "wacht_op_betaling" });
    expect(overgangVoorMollie("wacht_op_betaling", { status: "failed", bedrag: 79.5, terugbetaald: 0 })).toEqual({ actie: "niets" });
  });
  it("herkent terugbetalingen, geheel of gedeeltelijk", () => {
    expect(overgangVoorMollie("betaald", { status: "paid", bedrag: 79.5, terugbetaald: 79.5 })).toEqual({ actie: "terugbetaald", bedrag: 79.5, volledig: true });
    expect(overgangVoorMollie("betaald", { status: "paid", bedrag: 79.5, terugbetaald: 20 })).toEqual({ actie: "terugbetaald", bedrag: 20, volledig: false });
  });
});

describe("bootTekst", () => {
  it("met code en zonder code", () => {
    expect(bootTekst({ doeksenCode: "FILM30", doeksenTekst: null })).toMatchObject({ code: "FILM30", kop: "Uw overtocht met korting" });
    expect(bootTekst({ doeksenCode: null, doeksenTekst: null })).toMatchObject({ code: null, kop: "Uw overtocht" });
    expect(bootTekst({ doeksenCode: null, doeksenTekst: null }, "UNIEK1").code).toBe("UNIEK1");
  });
});
