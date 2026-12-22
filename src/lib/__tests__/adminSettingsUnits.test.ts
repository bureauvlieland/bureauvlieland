import { describe, expect, it } from "vitest";
import { formatSettingNumber, settingUnit } from "@/lib/settingUnits";

describe("eenheid van een numerieke instelling", () => {
  it("leidt de eenheid af uit id, label en categorie", () => {
    expect(settingUnit({ id: "bureau_payment_term_days", label: "Standaard betaaltermijn (dagen)", category: "bureau" })).toBe("days");
    expect(settingUnit({ id: "commission_missing_invoice_days", category: "commission" })).toBe("days");
    expect(settingUnit({ id: "commission_match_tolerance_eur", label: "Match-tolerantie (€)", category: "commission" })).toBe("eur");
    expect(settingUnit({ id: "commission_match_tolerance_pct", category: "commission" })).toBe("pct");
    expect(settingUnit({ id: "price_change_reapproval_pct", category: "pricing" })).toBe("pct");
    expect(settingUnit({ id: "price_change_reapproval_abs_eur", category: "pricing" })).toBe("eur");
    expect(settingUnit({ id: "tourist_tax_pp_per_day", category: "pricing" })).toBe("eur");
    expect(settingUnit({ id: "nature_contribution_pp", category: "pricing" })).toBe("eur");
    expect(settingUnit({ id: "default_vat_rate", category: "vat" })).toBe("pct");
    expect(settingUnit({ id: "google_reviews_show_count", category: "system" })).toBe("none");
    expect(settingUnit({ id: "request_expiry_days", label: "Geldigheidsduur Aanvragen", category: "system" })).toBe("days");
  });
  it("schrijft het getal met de eenheid", () => {
    expect(formatSettingNumber(2.58, "eur")).toBe("€\u00a02,58");
    expect(formatSettingNumber(14, "days")).toBe("14 dagen");
    expect(formatSettingNumber(1, "days")).toBe("1 dag");
    expect(formatSettingNumber(21, "pct")).toBe("21%");
    expect(formatSettingNumber(3, "none")).toBe("3");
  });
});
