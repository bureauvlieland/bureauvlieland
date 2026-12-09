/**
 * Bepaalt welke commissie (en welke status) de Commissie-kolom in het
 * Inkoopfacturen-overzicht toont voor één inkoopfactuur.
 *
 * Bronnen, in volgorde:
 * 1. Snapshot op de factuurkop (supplier_commission_excl_vat).
 * 2. Het direct gekoppelde programma-onderdeel (item_id).
 * 3. De onderdelen die via allocaties aan de factuur hangen (verzamelfactuur).
 *    Meerdere allocatieregels naar hetzelfde onderdeel (één per btw-tarief)
 *    tellen één keer: de commissie staat op het onderdeel, niet op de regel.
 * 4. Een gekoppelde logies-offerte.
 * 5. Zonder enige koppeling: het activiteitenpercentage van de partner over
 *    het factuurbedrag ex btw. Een factuur hoeft niet aan een onderdeel te
 *    hangen om commissie op te leveren; de werklijst rekent precies zo
 *    (`commissionReconciliation.ts`, "losse inkoopfacturen").
 */
import { COMMISSION_FREE_PARTNER_IDS } from "../../supabase/functions/_shared/commissionReconciliation";
import { getCommissionRate, type CommissionRateContext } from "../../supabase/functions/_shared/commissionRates";

export type CommissionStatus = "pending" | "invoiced" | "paid" | "exempt" | string;

interface CommissionCarrier {
  id?: string;
  commission_amount?: number | null;
  commission_status?: string | null;
}

export interface CommissionSourceInvoice {
  partner_id?: string | null;
  invoice_date?: string | null;
  amount_excl_vat?: number | null;
  supplier_commission_excl_vat?: number | null;
  commission_exempt?: boolean | null;
  commission_invoice_id?: string | null;
  commission_invoiced_at?: string | null;
  commission_invoice?: { status?: string | null } | null;
  partner?: { commission_percentage?: number | null } | null;
  program_request_item?: CommissionCarrier | null;
  allocations?: Array<{ program_request_item?: CommissionCarrier | null }> | null;
  accommodation_quote?: CommissionCarrier | null;
}

export interface ResolvedCommission {
  amount: number;
  status: CommissionStatus;
}

const num = (v: unknown) => Number(v || 0);

/**
 * Vat de statussen van meerdere onderdelen samen tot één status voor de kolom.
 * Zolang één onderdeel nog open staat is het geheel "Openstaand".
 */
export function aggregateCommissionStatus(statuses: Array<string | null | undefined>): CommissionStatus {
  const known = statuses.filter((s): s is string => !!s);
  if (known.length === 0) return "pending";
  if (known.some((s) => s === "pending")) return "pending";
  if (known.every((s) => s === "paid")) return "paid";
  if (known.some((s) => s === "invoiced")) return "invoiced";
  return known[0];
}

/** Allocatieregels naar hetzelfde onderdeel tellen als één onderdeel. */
function uniqueAllocationItems(invoice: CommissionSourceInvoice): CommissionCarrier[] {
  const seen = new Set<string>();
  const out: CommissionCarrier[] = [];
  for (const a of invoice.allocations || []) {
    const item = a.program_request_item;
    if (!item) continue;
    if (item.id) {
      if (seen.has(item.id)) continue;
      seen.add(item.id);
    }
    out.push(item);
  }
  return out;
}

/**
 * Status van een losse inkoopfactuur, afgeleid van de commissiefactuur waar
 * hij op staat (zelfde afleiding als voor onderdelen in de database-trigger).
 */
function looseInvoiceStatus(invoice: CommissionSourceInvoice): CommissionStatus {
  if (invoice.commission_invoice?.status === "paid") return "paid";
  if (invoice.commission_invoiced_at) return "invoiced";
  return "pending";
}

/**
 * @param rateCtx Standaardpercentages (commission_defaults). Zonder context geldt
 *   voor een leeg profielveld de oude standaard van 10 procent.
 */
export function resolveInvoiceCommission(invoice: CommissionSourceInvoice, rateCtx?: CommissionRateContext): ResolvedCommission | null {
  const stamped = num(invoice.supplier_commission_excl_vat);
  const item = invoice.program_request_item;
  const allocationItems = uniqueAllocationItems(invoice);
  const quote = invoice.accommodation_quote;

  const itemComm = num(item?.commission_amount);
  const allocComm = allocationItems.reduce((s, i) => s + num(i.commission_amount), 0);
  const quoteComm = num(quote?.commission_amount);

  const amount = Number((stamped || itemComm || allocComm || quoteComm).toFixed(2));
  if (amount) {
    let status: CommissionStatus;
    if (item?.commission_status) {
      status = item.commission_status;
    } else if (allocationItems.length > 0) {
      status = aggregateCommissionStatus(allocationItems.map((i) => i.commission_status));
    } else if (quote?.commission_status) {
      status = quote.commission_status;
    } else {
      status = "pending";
    }
    return { amount, status };
  }

  // Geen onderdeel, allocatie of offerte: de factuur hangt alleen aan een
  // partner. Dan geldt het activiteitenpercentage van die partner.
  const linked = !!item || allocationItems.length > 0 || !!quote;
  if (linked) return null;

  const exempt = invoice.commission_exempt === true
    || (!!invoice.partner_id && COMMISSION_FREE_PARTNER_IDS.has(invoice.partner_id));
  if (exempt) return { amount: 0, status: "exempt" };

  // Losse factuur: geen boekingsdatum bekend, de factuurdatum is de peildatum.
  const pct = getCommissionRate(
    invoice.partner ?? null,
    "activity",
    rateCtx ? { ...rateCtx, bookingDate: rateCtx.bookingDate ?? invoice.invoice_date ?? null } : undefined,
  );
  const base = num(invoice.amount_excl_vat);
  const looseAmount = Number((base * pct / 100).toFixed(2));
  if (!looseAmount) return null;

  return { amount: looseAmount, status: looseInvoiceStatus(invoice) };
}
