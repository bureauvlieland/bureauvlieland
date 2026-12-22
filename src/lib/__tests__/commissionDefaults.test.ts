import { describe, expect, it } from "vitest";
import {
  commissionPeriodFor,
  defaultCommissionRate,
  isLaterPeriod,
  LEGACY_COMMISSION_DEFAULTS,
  nextCommissionPeriod,
  parseCommissionDefaults,
  toDateOnly,
} from "@/lib/commissionDefaults";
import { getCommissionRate, resolveCommissionRate } from "@/lib/commissionRates";

const periodes = parseCommissionDefaults([
  { from: "2027-01-01", activity: 20, lodging: 15, fb: 8 },
  { from: "2000-01-01", activity: 10, lodging: 10, fb: 10 },
]);

describe("standaardpercentages met ingangsdatum", () => {
  it("leest en sorteert de instelling, slaat onzin over en valt terug op 10 procent", () => {
    expect(periodes.map((p) => p.from)).toEqual(["2000-01-01", "2027-01-01"]);
    expect(parseCommissionDefaults(null)).toBe(LEGACY_COMMISSION_DEFAULTS);
    expect(parseCommissionDefaults([{ from: "gisteren", activity: 20, lodging: 15, fb: 8 }])).toBe(LEGACY_COMMISSION_DEFAULTS);
    expect(parseCommissionDefaults([{ from: "2027-01-01", activity: "20", lodging: 15 }])).toEqual([{ from: "2027-01-01", activity: 20, lodging: 15, fb: 15 }]);
    expect(parseCommissionDefaults([{ from: "2027-01-01", activity: 120, lodging: 15, fb: 8 }])).toBe(LEGACY_COMMISSION_DEFAULTS);
  });

  it("kiest de periode op de boekingsdatum, niet op vandaag", () => {
    const vandaag = "2027-03-01";
    expect(commissionPeriodFor(periodes, "2026-12-15", vandaag).from).toBe("2000-01-01");
    expect(commissionPeriodFor(periodes, "2026-12-31T23:59:00Z", vandaag).from).toBe("2000-01-01");
    expect(commissionPeriodFor(periodes, "2027-01-01", vandaag).from).toBe("2027-01-01");
    expect(commissionPeriodFor(periodes, "2027-01-01T08:00:00+01:00", vandaag).from).toBe("2027-01-01");
    expect(commissionPeriodFor(periodes, "1999-05-05", vandaag).from).toBe("2000-01-01");
  });

  it("zonder boekingsdatum geldt vandaag", () => {
    expect(commissionPeriodFor(periodes, null, "2026-12-09").from).toBe("2000-01-01");
    expect(commissionPeriodFor(periodes, null, "2027-01-02").from).toBe("2027-01-01");
    expect(defaultCommissionRate(periodes, "activity", null, "2027-01-02")).toBe(20);
    expect(defaultCommissionRate(periodes, "lodging", "2026-06-01", "2027-01-02")).toBe(10);
  });

  it("weet of de gekozen periode een latere is", () => {
    expect(isLaterPeriod(periodes, commissionPeriodFor(periodes, "2027-02-01", "2027-02-01"))).toBe(true);
    expect(isLaterPeriod(periodes, commissionPeriodFor(periodes, "2026-02-01", "2027-02-01"))).toBe(false);
    expect(isLaterPeriod(LEGACY_COMMISSION_DEFAULTS, LEGACY_COMMISSION_DEFAULTS[0])).toBe(false);
  });

  it("toDateOnly knipt tijdstippen af en weigert onzin", () => {
    expect(toDateOnly("2027-01-01T10:00:00Z")).toBe("2027-01-01");
    expect(toDateOnly(new Date("2026-05-05T12:00:00Z"))).toBe("2026-05-05");
    expect(toDateOnly("")).toBeNull();
    expect(toDateOnly("morgen")).toBeNull();
  });
});

describe("getCommissionRate met peildatum", () => {
  const ctx2026 = { defaults: periodes, bookingDate: "2026-11-20", today: "2027-02-01" };
  const ctx2027 = { defaults: periodes, bookingDate: "2027-01-10", today: "2027-02-01" };

  it("een leeg profiel volgt de standaard van de boekingsdatum", () => {
    expect(getCommissionRate({ commission_percentage: null }, "activity", ctx2026)).toBe(10);
    expect(getCommissionRate({ commission_percentage: null }, "activity", ctx2027)).toBe(20);
    expect(getCommissionRate({ accommodation_commission_percentage: null }, "lodging", ctx2027)).toBe(15);
    expect(getCommissionRate(null, "lodging", ctx2027)).toBe(15);
  });

  it("extra's zonder eigen percentage volgen het logiespercentage, ook in de standaard", () => {
    expect(getCommissionRate({}, "extras", ctx2027)).toBe(15);
    expect(getCommissionRate({ accommodation_commission_percentage: 12 }, "extras", ctx2027)).toBe(12);
    expect(getCommissionRate({ extras_commission_percentage: 0, accommodation_commission_percentage: 12 }, "extras", ctx2027)).toBe(0);
  });

  it("het profiel gaat voor op de standaard", () => {
    expect(getCommissionRate({ commission_percentage: 12 }, "activity", ctx2027)).toBe(12);
    expect(getCommissionRate({ commission_percentage: 0 }, "activity", ctx2027)).toBe(0);
    expect(resolveCommissionRate({ commission_percentage: 12 }, "activity", ctx2027)).toEqual({ rate: 12, source: "profile", period: null });
  });

  it("vertelt waar het percentage vandaan komt", () => {
    const r = resolveCommissionRate({}, "activity", ctx2027);
    expect(r.source).toBe("default");
    expect(r.period?.from).toBe("2027-01-01");
    expect(resolveCommissionRate({}, "activity").period).toBeNull();
  });

  it("zonder context blijft de oude standaard van 10 gelden", () => {
    expect(getCommissionRate(null, "activity")).toBe(10);
    expect(getCommissionRate({}, "extras")).toBe(10);
  });
});

describe("nextCommissionPeriod", () => {
  const defaults = [
    { from: "2000-01-01", activity: 10, lodging: 10, fb: 10 },
    { from: "2027-01-01", activity: 20, lodging: 10, fb: 8 },
  ];
  it("geeft de eerstvolgende periode na vandaag", () => {
    expect(nextCommissionPeriod(defaults, "2026-12-22")?.from).toBe("2027-01-01");
    expect(nextCommissionPeriod(defaults, "2026-12-31")?.activity).toBe(20);
  });
  it("is null zodra de laatste periode is ingegaan", () => {
    expect(nextCommissionPeriod(defaults, "2027-01-01")).toBeNull();
    expect(nextCommissionPeriod([], "2026-12-22")).toBeNull();
  });
});
