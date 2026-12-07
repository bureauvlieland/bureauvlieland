import { describe, it, expect } from "vitest";
import { aggregateCommissionStatus, resolveInvoiceCommission } from "../purchaseInvoiceCommission";

describe("resolveInvoiceCommission", () => {
  it("geeft null zonder enige commissiebron", () => {
    expect(resolveInvoiceCommission({})).toBeNull();
    expect(resolveInvoiceCommission({ allocations: [] })).toBeNull();
  });

  it("gebruikt de snapshot op de factuurkop als die er is", () => {
    expect(
      resolveInvoiceCommission({
        supplier_commission_excl_vat: 12.5,
        program_request_item: { commission_amount: 99, commission_status: "invoiced" },
      }),
    ).toEqual({ amount: 12.5, status: "invoiced" });
  });

  it("gebruikt het direct gekoppelde onderdeel", () => {
    expect(
      resolveInvoiceCommission({
        program_request_item: { commission_amount: 58.49, commission_status: "pending" },
      }),
    ).toEqual({ amount: 58.49, status: "pending" });
  });

  it("telt de commissies van de allocaties op bij een verzamelfactuur", () => {
    const result = resolveInvoiceCommission({
      supplier_commission_excl_vat: null,
      program_request_item: null,
      allocations: [
        { program_request_item: { commission_amount: 24.17, commission_status: "pending" } },
        { program_request_item: { commission_amount: 119.73, commission_status: "pending" } },
      ],
    });
    expect(result).toEqual({ amount: 143.9, status: "pending" });
  });

  it("negeert allocaties zonder onderdeel en vat gemengde statussen samen", () => {
    const result = resolveInvoiceCommission({
      allocations: [
        { program_request_item: null },
        { program_request_item: { commission_amount: 10, commission_status: "paid" } },
        { program_request_item: { commission_amount: 5, commission_status: "invoiced" } },
      ],
    });
    expect(result).toEqual({ amount: 15, status: "invoiced" });
  });

  it("telt allocatieregels naar hetzelfde onderdeel (meerdere btw-tarieven) één keer", () => {
    const item = { id: "item-a", commission_amount: 5.41, commission_status: "pending" };
    const result = resolveInvoiceCommission({
      allocations: [
        { program_request_item: item },
        { program_request_item: { ...item } },
        { program_request_item: { id: "item-b", commission_amount: 10, commission_status: "pending" } },
      ],
    });
    expect(result).toEqual({ amount: 15.41, status: "pending" });
  });

  it("rekent zonder onderdeel het activiteitenpercentage van de partner over het bedrag ex btw", () => {
    expect(
      resolveInvoiceCommission({
        partner_id: "vlieland-outdoor-center",
        amount_excl_vat: 1400,
        partner: { commission_percentage: 10 },
      }),
    ).toEqual({ amount: 140, status: "pending" });
  });

  it("volgt voor een losse factuur de status van de commissiefactuur", () => {
    const base = { partner_id: "p", amount_excl_vat: 100, partner: { commission_percentage: 15 } };
    expect(resolveInvoiceCommission({ ...base, commission_invoice_id: "ci", commission_invoice: { status: "draft" } }))
      .toEqual({ amount: 15, status: "pending" });
    expect(resolveInvoiceCommission({ ...base, commission_invoice_id: "ci", commission_invoiced_at: "2026-12-01T00:00:00Z", commission_invoice: { status: "sent" } }))
      .toEqual({ amount: 15, status: "invoiced" });
    expect(resolveInvoiceCommission({ ...base, commission_invoice_id: "ci", commission_invoiced_at: "2026-12-01T00:00:00Z", commission_invoice: { status: "paid" } }))
      .toEqual({ amount: 15, status: "paid" });
  });

  it("geeft Commissievrij voor een vrijgestelde losse factuur en niets bij 0 %", () => {
    expect(
      resolveInvoiceCommission({ partner_id: "p", amount_excl_vat: 100, commission_exempt: true, partner: { commission_percentage: 10 } }),
    ).toEqual({ amount: 0, status: "exempt" });
    expect(
      resolveInvoiceCommission({ partner_id: "rederij", amount_excl_vat: 100, partner: { commission_percentage: 10 } }),
    ).toEqual({ amount: 0, status: "exempt" });
    expect(
      resolveInvoiceCommission({ partner_id: "bazuin", amount_excl_vat: 601.94, partner: { commission_percentage: 0 } }),
    ).toBeNull();
  });

  it("valt niet terug op de partner als de factuur wél aan een onderdeel hangt zonder commissie", () => {
    expect(
      resolveInvoiceCommission({
        partner_id: "p",
        amount_excl_vat: 100,
        partner: { commission_percentage: 10 },
        program_request_item: { id: "i", commission_amount: 0, commission_status: "not_applicable" },
      }),
    ).toBeNull();
  });

  it("valt terug op de logies-offerte", () => {
    expect(
      resolveInvoiceCommission({
        accommodation_quote: { commission_amount: 30, commission_status: "paid" },
      }),
    ).toEqual({ amount: 30, status: "paid" });
  });
});

describe("aggregateCommissionStatus", () => {
  it("is Openstaand zodra één onderdeel nog open staat", () => {
    expect(aggregateCommissionStatus(["paid", "pending"])).toBe("pending");
  });
  it("is Betaald als alles betaald is", () => {
    expect(aggregateCommissionStatus(["paid", "paid"])).toBe("paid");
  });
  it("is Openstaand zonder bekende statussen", () => {
    expect(aggregateCommissionStatus([null, undefined])).toBe("pending");
  });
});
