/**
 * Factuur maken vanuit een doorverwijzing (docs/plan-website-2027.md, fase 3).
 *
 * Een geboekte doorverwijzing met factuurstatus "te factureren" wordt één
 * regel op een commissiefactuur voor de partner: grondslag = de vastgelegde
 * vergoeding, 100 procent, met de omschrijving "Doorverwijsvergoeding
 * bruiloft <namen>, <datum>". Meerdere doorverwijzingen van één partner
 * kunnen op één factuur. Pure functies; de pagina "Commissiefactuur maken"
 * leest de doorverwijzingen en bouwt hiermee de regels.
 */
import { format, parseISO } from "date-fns";
import { nl } from "date-fns/locale";
import { effectiveWeddingDate, referralKindOf, type ReferralLike } from "@/lib/weddingReferrals";

/** Waarde van item_type voor een regel die een doorverwijsvergoeding factureert. */
export const REFERRAL_LINE_ITEM_TYPE = "wedding_referral";

export type InvoiceableReferral = Pick<
  ReferralLike,
  | "id"
  | "partner_id"
  | "referral_kind"
  | "couple_names"
  | "status"
  | "invoice_status"
  | "fee_amount"
  | "final_wedding_date"
  | "expected_wedding_date"
  | "expected_wedding_precision"
  | "referred_at"
>;

/** Geboekt, nog te factureren en met een vergoeding boven nul. */
export function isInvoiceable(r: Pick<InvoiceableReferral, "status" | "invoice_status" | "fee_amount">): boolean {
  return r.status === "booked" && r.invoice_status === "to_invoice" && (r.fee_amount ?? 0) > 0;
}

/** De te factureren doorverwijzingen van een partner, oudste datum eerst. */
export function invoiceableReferrals<T extends InvoiceableReferral>(rows: T[], partnerId: string, ids?: Set<string>): T[] {
  return rows
    .filter((r) => r.partner_id === partnerId && isInvoiceable(r) && (!ids || ids.has(r.id)))
    .sort((a, b) => (effectiveWeddingDate(a) ?? a.referred_at).localeCompare(effectiveWeddingDate(b) ?? b.referred_at) || a.couple_names.localeCompare(b.couple_names, "nl"));
}

const datumTekst = (r: InvoiceableReferral): string => {
  if (r.final_wedding_date) return format(parseISO(r.final_wedding_date), "d MMMM yyyy", { locale: nl });
  if (r.expected_wedding_date) {
    return r.expected_wedding_precision === "month"
      ? format(parseISO(r.expected_wedding_date), "MMMM yyyy", { locale: nl })
      : format(parseISO(r.expected_wedding_date), "d MMMM yyyy", { locale: nl });
  }
  return "datum nog niet bekend";
};

/** "Doorverwijsvergoeding bruiloft Anna & Bram, 12 juni 2027". */
export function referralLineDescription(r: InvoiceableReferral): string {
  const soort = referralKindOf(r) === "wedding" ? "bruiloft" : "evenement";
  return `Doorverwijsvergoeding ${soort} ${r.couple_names}, ${datumTekst(r)}`;
}

/** Korte naam van de regel, zoals block_name bij een activiteit. */
export function referralLineBlockName(r: Pick<InvoiceableReferral, "referral_kind">): string {
  return referralKindOf(r) === "wedding" ? "Doorverwijsvergoeding bruiloft" : "Doorverwijsvergoeding evenement";
}

export interface ReferralInvoiceLine {
  wedding_referral_id: string;
  item_type: typeof REFERRAL_LINE_ITEM_TYPE;
  block_name: string;
  customer_label: string;
  /** De definitieve datum, anders de verwachte (bij alleen maand/jaar het einde van de maand). */
  event_date: string | null;
  invoiced_amount_excl_vat: number;
  commission_percentage: 100;
  description: string;
}

/** De factuurregel voor één doorverwijzing: basis = vergoeding, 100 procent. */
export function referralInvoiceLine(r: InvoiceableReferral): ReferralInvoiceLine {
  return {
    wedding_referral_id: r.id,
    item_type: REFERRAL_LINE_ITEM_TYPE,
    block_name: referralLineBlockName(r),
    customer_label: r.couple_names,
    event_date: effectiveWeddingDate(r),
    invoiced_amount_excl_vat: Number(r.fee_amount ?? 0),
    commission_percentage: 100,
    description: referralLineDescription(r),
  };
}

/** De link naar "Commissiefactuur maken" met deze doorverwijzingen als regels. */
export function referralInvoicePath(ids: string[]): string {
  return `/admin/commissies/factuur-maken?referralIds=${ids.map(encodeURIComponent).join(",")}`;
}

/** Alle regels van een factuur zijn doorverwijsvergoedingen: dan heet het geen commissie. */
export function isReferralOnlyInvoice(lines: Array<{ item_type?: string | null; itemType?: string | null }>): boolean {
  return lines.length > 0 && lines.every((l) => (l.item_type ?? l.itemType) === REFERRAL_LINE_ITEM_TYPE);
}
