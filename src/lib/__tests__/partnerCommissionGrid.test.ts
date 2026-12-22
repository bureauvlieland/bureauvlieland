import { describe, expect, it } from "vitest";
import { parsePct, rowUpdate } from "@/lib/partnerCommissionGrid";

const row = {
  id: "neptunus",
  name: "Neptunus",
  partner_type: "activity_provider",
  commission_percentage: 10,
  accommodation_commission_percentage: null,
  fb_commission_percentage: null,
  extras_commission_percentage: null,
  standard_commission_percentage: 15,
};
const draft = { commission_percentage: "10", accommodation_commission_percentage: "", fb_commission_percentage: "", extras_commission_percentage: "", standard: "15" };

describe("commissieraster", () => {
  it("leeg is null, komma mag, buiten 0-100 is fout", () => {
    expect(parsePct("")).toBeNull();
    expect(parsePct("12,5")).toBe(12.5);
    expect(parsePct("101")).toBeUndefined();
    expect(parsePct("abc")).toBeUndefined();
  });
  it("stuurt alleen de veranderde velden", () => {
    expect(rowUpdate(row, draft)).toBeNull();
    expect(rowUpdate(row, { ...draft, commission_percentage: "" })).toEqual({ commission_percentage: null });
    expect(rowUpdate(row, { ...draft, standard: "default" })).toEqual({ standard_commission_percentage: null });
    expect(rowUpdate(row, { ...draft, commission_percentage: "x" })).toBeUndefined();
  });
});
