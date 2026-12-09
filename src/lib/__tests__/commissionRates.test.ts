import { describe, it, expect } from "vitest";
import { getCommissionRate, commissionKindForExtra, EXTRA_CATEGORY_LABELS } from "@/lib/commissionRates";

describe("commissionRates", () => {
  it("geen partner → default 10%", () => {
    expect(getCommissionRate(null, "activity")).toBe(10);
    expect(getCommissionRate(undefined, "lodging")).toBe(10);
  });

  it("activity gebruikt commission_percentage", () => {
    expect(getCommissionRate({ commission_percentage: 12 }, "activity")).toBe(12);
  });

  it("activity null valt terug op 10", () => {
    expect(getCommissionRate({ commission_percentage: null }, "activity")).toBe(10);
  });

  it("lodging gebruikt accommodation_commission_percentage", () => {
    expect(getCommissionRate({ accommodation_commission_percentage: 15 }, "lodging")).toBe(15);
  });

  it("lodging null valt terug op 10", () => {
    expect(getCommissionRate({ accommodation_commission_percentage: null }, "lodging")).toBe(10);
  });

  it("extras gebruikt extras_commission_percentage", () => {
    expect(getCommissionRate({ extras_commission_percentage: 0 }, "extras")).toBe(0);
  });

  it("extras valt terug op accommodation_commission_percentage", () => {
    expect(getCommissionRate({ accommodation_commission_percentage: 8 }, "extras")).toBe(8);
  });

  it("extras valt uiteindelijk terug op 10", () => {
    expect(getCommissionRate({}, "extras")).toBe(10);
  });

  it("EXTRA_CATEGORY_LABELS bevat verwachte categorieën", () => {
    expect(EXTRA_CATEGORY_LABELS.fb).toBe("F&B (eten & drinken)");
    expect(EXTRA_CATEGORY_LABELS.facilities).toBe("Faciliteiten");
    expect(EXTRA_CATEGORY_LABELS.transport).toBe("Transport");
    expect(EXTRA_CATEGORY_LABELS.other).toBe("Overig");
  });
});

describe("f&b-percentage (fase 3)", () => {
  it("eigen f&b-percentage, anders extra's, anders kamer, anders de standaard van de periode", () => {
    const defaults = [{ from: "2027-01-01", activity: 20, lodging: 15, fb: 8 }];
    const ctx = { defaults, bookingDate: "2027-03-01" };
    expect(getCommissionRate({ fb_commission_percentage: 5, extras_commission_percentage: 12 }, "fb", ctx)).toBe(5);
    expect(getCommissionRate({ extras_commission_percentage: 12 }, "fb", ctx)).toBe(12);
    expect(getCommissionRate({ accommodation_commission_percentage: 10 }, "fb", ctx)).toBe(10);
    expect(getCommissionRate({}, "fb", ctx)).toBe(8);
    expect(getCommissionRate({}, "extras", ctx)).toBe(15);
  });

  it("kiest de soort op de categorie van de extra", () => {
    expect(commissionKindForExtra("fb")).toBe("fb");
    expect(commissionKindForExtra("facilities")).toBe("extras");
    expect(commissionKindForExtra(null)).toBe("extras");
  });
});
