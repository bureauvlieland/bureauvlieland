/**
 * Zuivere logica van het commissieraster in de admin
 * (`components/admin/PartnerCommissionGrid.tsx`), apart zodat het testbaar is.
 */
export interface CommissionGridRow {
  id: string;
  name: string;
  partner_type: string | null;
  commission_percentage: number | null;
  accommodation_commission_percentage: number | null;
  fb_commission_percentage: number | null;
  extras_commission_percentage: number | null;
  standard_commission_percentage: number | null;
}

export type CommissionGridPctField = "commission_percentage" | "accommodation_commission_percentage" | "fb_commission_percentage" | "extras_commission_percentage";

/** Concept per rij: percentages als tekst, zodat een half getikt getal niet verdwijnt; `standard` is "default" of een getal. */
export type CommissionGridDraft = Record<CommissionGridPctField, string> & { standard: string };

export const COMMISSION_GRID_PCT_FIELDS: CommissionGridPctField[] = [
  "commission_percentage",
  "accommodation_commission_percentage",
  "fb_commission_percentage",
  "extras_commission_percentage",
];

/** Leeg = null; anders een getal van 0 tot 100, of undefined als het niet klopt. */
export function parsePct(v: string): number | null | undefined {
  if (v.trim() === "") return null;
  const n = Number(v.replace(",", "."));
  return Number.isFinite(n) && n >= 0 && n <= 100 ? n : undefined;
}

/** De wijziging van een rij als update voor de database; null als er niets veranderde, undefined bij een fout. */
export function rowUpdate(row: CommissionGridRow, draft: CommissionGridDraft): Partial<CommissionGridRow> | null | undefined {
  const out: Partial<CommissionGridRow> = {};
  for (const f of COMMISSION_GRID_PCT_FIELDS) {
    const n = parsePct(draft[f]);
    if (n === undefined) return undefined;
    if (n !== row[f]) out[f] = n;
  }
  const norm = draft.standard === "default" ? null : Number(draft.standard);
  if (norm !== row.standard_commission_percentage) out.standard_commission_percentage = norm;
  return Object.keys(out).length === 0 ? null : out;
}

