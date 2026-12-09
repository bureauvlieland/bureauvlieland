/**
 * Eén bron voor commissiepercentages per partner.
 *
 * Staat in `_shared` zodat de admin-UI, de reconciliatie en de edge functions
 * gegarandeerd hetzelfde percentage hanteren. Eerder stonden er losse terugvallen
 * van 10 % en 15 % verspreid door de code, waardoor de pro forma aan de partner
 * een ander bedrag noemde dan de werklijst van het bureau.
 * - 'activity' → `partner.commission_percentage`
 * - 'lodging'  → `partner.accommodation_commission_percentage`
 * - 'extras'   → `partner.extras_commission_percentage` ?? accommodation
 * - 'fb'       → `partner.fb_commission_percentage` ?? extras ?? accommodation
 *
 * Een leeg profielveld betekent "volg de standaard". Die standaard komt uit
 * `commission_defaults` (`commissionDefaults.ts`) en hangt af van de
 * boekingsdatum; zonder context geldt de oude standaard van 10 procent.
 *
 * Achtergrond: hotels rekenen vaak een ander percentage over extras (F&B,
 * faciliteiten) dan over kamerprijs. Bv. Badhotel Bruin = 10% kamer / 0% extras,
 * Zeezicht = 10% / 10%.
 */
import {
  commissionPeriodFor,
  LEGACY_COMMISSION_DEFAULTS,
  toDateOnly,
  type CommissionDefaultPeriod,
  type CommissionDefaults,
} from "./commissionDefaults.ts";

export type CommissionKind = "activity" | "lodging" | "extras" | "fb";

/** Categorie van een logies-extra; `fb` heeft een eigen percentage (fase 3). */
export type LodgingExtraCategory = "fb" | "facilities" | "transport" | "other";

/** Welke soort percentage hoort bij een extra van deze categorie? */
export function commissionKindForExtra(category: string | null | undefined): CommissionKind {
  return category === "fb" ? "fb" : "extras";
}

export interface CommissionPartner {
  commission_percentage?: number | null;
  accommodation_commission_percentage?: number | null;
  extras_commission_percentage?: number | null;
  fb_commission_percentage?: number | null;
}

/** Waar het percentage vandaan komt. */
export type CommissionRateSource = "profile" | "default";

export interface CommissionRateContext {
  /** De periodes uit de instelling; leeg = de oude standaard van 10 procent. */
  defaults?: CommissionDefaults | null;
  /** Boekingsdatum van het onderdeel; leeg = vandaag. */
  bookingDate?: string | Date | null;
  /** Vandaag (ISO-datum); standaard de systeemdatum. */
  today?: string | Date | null;
}

export interface ResolvedCommissionRate {
  rate: number;
  source: CommissionRateSource;
  /** De periode waaruit de standaard komt; null als het profiel het percentage leverde. */
  period: CommissionDefaultPeriod | null;
}

const DEFAULT_RATE = 10;

const vandaag = (ctx?: CommissionRateContext): string =>
  toDateOnly(ctx?.today ?? null) ?? new Date().toISOString().slice(0, 10);

function profileRate(partner: CommissionPartner | null | undefined, kind: CommissionKind): number | null {
  if (!partner) return null;
  if (kind === "activity") {
    return partner.commission_percentage == null ? null : Number(partner.commission_percentage);
  }
  if (kind === "lodging") {
    return partner.accommodation_commission_percentage == null ? null : Number(partner.accommodation_commission_percentage);
  }
  if (kind === "fb" && partner.fb_commission_percentage != null) return Number(partner.fb_commission_percentage);
  if (partner.extras_commission_percentage != null) return Number(partner.extras_commission_percentage);
  if (partner.accommodation_commission_percentage != null) return Number(partner.accommodation_commission_percentage);
  return null;
}

/** Percentage met herkomst: profiel, of de standaard van de periode op de boekingsdatum. */
export function resolveCommissionRate(
  partner: CommissionPartner | null | undefined,
  kind: CommissionKind,
  ctx?: CommissionRateContext,
): ResolvedCommissionRate {
  const eigen = profileRate(partner, kind);
  if (eigen !== null) return { rate: eigen, source: "profile", period: null };
  if (!ctx) return { rate: DEFAULT_RATE, source: "default", period: null };
  const defaults = ctx.defaults && ctx.defaults.length > 0 ? ctx.defaults : LEGACY_COMMISSION_DEFAULTS;
  const period = commissionPeriodFor(defaults, toDateOnly(ctx.bookingDate ?? null), vandaag(ctx));
  // Standaard per soort: f&b heeft een eigen percentage; overige extra's
  // volgen het logiespercentage.
  const rate = kind === "activity" ? period.activity : kind === "fb" ? period.fb : period.lodging;
  return { rate, source: "default", period };
}

export function getCommissionRate(
  partner: CommissionPartner | null | undefined,
  kind: CommissionKind,
  ctx?: CommissionRateContext,
): number {
  return resolveCommissionRate(partner, kind, ctx).rate;
}

export const EXTRA_CATEGORY_LABELS: Record<string, string> = {
  fb: "F&B (eten & drinken)",
  facilities: "Faciliteiten",
  transport: "Transport",
  other: "Overig",
};

export type ExtraCategory = keyof typeof EXTRA_CATEGORY_LABELS;
