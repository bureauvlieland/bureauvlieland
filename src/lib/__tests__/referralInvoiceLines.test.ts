import { describe, expect, it } from "vitest";
import {
  invoiceableReferrals,
  isInvoiceable,
  isReferralOnlyInvoice,
  referralInvoiceLine,
  referralInvoicePath,
  referralLineDescription,
  type InvoiceableReferral,
} from "@/lib/referralInvoiceLines";

const basis: InvoiceableReferral = {
  id: "r1",
  partner_id: "paal-50",
  referral_kind: "wedding",
  couple_names: "Anna & Bram",
  status: "booked",
  invoice_status: "to_invoice",
  fee_amount: 550,
  final_wedding_date: "2027-06-12",
  expected_wedding_date: "2027-06-01",
  expected_wedding_precision: "month",
  referred_at: "2026-10-01",
};

describe("isInvoiceable", () => {
  it("alleen geboekt, te factureren en met een vergoeding boven nul", () => {
    expect(isInvoiceable(basis)).toBe(true);
    expect(isInvoiceable({ ...basis, status: "referred" })).toBe(false);
    expect(isInvoiceable({ ...basis, invoice_status: "invoiced" })).toBe(false);
    expect(isInvoiceable({ ...basis, fee_amount: 0 })).toBe(false);
    expect(isInvoiceable({ ...basis, fee_amount: null })).toBe(false);
  });
});

describe("referralInvoiceLine", () => {
  it("maakt één regel: basis = vergoeding, 100 procent, omschrijving met soort, namen en datum", () => {
    expect(referralInvoiceLine(basis)).toEqual({
      wedding_referral_id: "r1",
      item_type: "wedding_referral",
      block_name: "Doorverwijsvergoeding bruiloft",
      customer_label: "Anna & Bram",
      event_date: "2027-06-12",
      invoiced_amount_excl_vat: 550,
      commission_percentage: 100,
      description: "Doorverwijsvergoeding bruiloft Anna & Bram, 12 juni 2027",
    });
  });

  it("een evenement heet evenement en gebruikt de verwachte datum als er geen definitieve is", () => {
    const evenement = { ...basis, referral_kind: "event", couple_names: "Firma Jansen", final_wedding_date: null };
    expect(referralLineDescription(evenement)).toBe("Doorverwijsvergoeding evenement Firma Jansen, juni 2027");
    expect(referralInvoiceLine(evenement).event_date).toBe("2027-06-30");
    expect(referralInvoiceLine(evenement).block_name).toBe("Doorverwijsvergoeding evenement");
  });

  it("zonder enige datum zegt de omschrijving dat de datum nog niet bekend is", () => {
    const zonder = { ...basis, final_wedding_date: null, expected_wedding_date: null };
    expect(referralLineDescription(zonder)).toBe("Doorverwijsvergoeding bruiloft Anna & Bram, datum nog niet bekend");
    expect(referralInvoiceLine(zonder).event_date).toBeNull();
  });
});

describe("invoiceableReferrals", () => {
  const rijen: InvoiceableReferral[] = [
    { ...basis, id: "b", final_wedding_date: "2027-08-01" },
    { ...basis, id: "a", final_wedding_date: "2027-05-01" },
    { ...basis, id: "andere-partner", partner_id: "seeduyn" },
    { ...basis, id: "al-gefactureerd", invoice_status: "invoiced" },
  ];

  it("kiest de te factureren doorverwijzingen van één partner, oudste datum eerst", () => {
    expect(invoiceableReferrals(rijen, "paal-50").map((r) => r.id)).toEqual(["a", "b"]);
  });

  it("beperkt zich tot de gegeven ids", () => {
    expect(invoiceableReferrals(rijen, "paal-50", new Set(["b", "al-gefactureerd"])).map((r) => r.id)).toEqual(["b"]);
  });
});

describe("referralInvoicePath en isReferralOnlyInvoice", () => {
  it("bouwt de link naar Commissiefactuur maken met de ids", () => {
    expect(referralInvoicePath(["r1", "r2"])).toBe("/admin/commissies/factuur-maken?referralIds=r1,r2");
  });

  it("herkent een factuur met alleen doorverwijsvergoedingen", () => {
    expect(isReferralOnlyInvoice([{ item_type: "wedding_referral" }, { itemType: "wedding_referral" }])).toBe(true);
    expect(isReferralOnlyInvoice([{ item_type: "wedding_referral" }, { item_type: "activity" }])).toBe(false);
    expect(isReferralOnlyInvoice([])).toBe(false);
  });
});
