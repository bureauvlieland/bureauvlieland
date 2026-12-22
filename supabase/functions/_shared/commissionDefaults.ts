/**
 * Standaardcommissiepercentages met ingangsdatum
 * (docs/plan-partnerafspraken-commissie.md, fase 5).
 *
 * De instelling `commission_defaults` in `app_settings` is een lijst periodes:
 * elke periode heeft een ingangsdatum en een percentage voor activiteiten,
 * logies en f&b. Welke periode geldt, hangt af van de boekingsdatum van het
 * onderdeel (klantakkoord, anders aanmaakdatum van de aanvraag), niet van de
 * uitvoerings- of factuurdatum: een boeking uit 2026 die in 2027 wordt
 * uitgevoerd houdt het oude percentage.
 *
 * Het partnerprofiel gaat altijd voor. Alleen een leeg profielveld valt terug
 * op de standaard van de periode (`commissionRates.ts`).
 */

export interface CommissionDefaultPeriod {
  /** Ingangsdatum (ISO, YYYY-MM-DD). */
  from: string;
  /** Percentage over activiteiten, catering en vervoer. */
  activity: number;
  /** Percentage over de kamerprijs. */
  lodging: number;
  /** Percentage over eten en drinken bij logies. Overige extra's volgen het logiespercentage. */
  fb: number;
}

export type CommissionDefaults = CommissionDefaultPeriod[];

/** Wat er gold voordat de instelling bestond: overal 10. */
export const LEGACY_COMMISSION_DEFAULTS: CommissionDefaults = [
  { from: "2000-01-01", activity: 10, lodging: 10, fb: 10 },
];

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const pct = (v: unknown): number | null => {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN;
  return Number.isFinite(n) && n >= 0 && n <= 100 ? n : null;
};

/**
 * Leest de instelling. Ongeldige periodes worden overgeslagen; levert dat
 * niets op, dan geldt de oude standaard van 10 procent. Gesorteerd op
 * ingangsdatum, oudste eerst.
 */
export function parseCommissionDefaults(raw: unknown): CommissionDefaults {
  if (!Array.isArray(raw)) return LEGACY_COMMISSION_DEFAULTS;
  const out: CommissionDefaults = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const e = entry as Record<string, unknown>;
    const from = typeof e.from === "string" ? e.from.slice(0, 10) : "";
    if (!ISO_DATE.test(from)) continue;
    const activity = pct(e.activity);
    const lodging = pct(e.lodging);
    const fb = pct(e.fb) ?? lodging;
    if (activity === null || lodging === null || fb === null) continue;
    out.push({ from, activity, lodging, fb });
  }
  if (out.length === 0) return LEGACY_COMMISSION_DEFAULTS;
  out.sort((a, b) => a.from.localeCompare(b.from));
  // Twee periodes op dezelfde dag: de laatste in de lijst wint.
  return out.filter((p, i) => i === out.length - 1 || out[i + 1].from !== p.from);
}

/** Alleen de datum (YYYY-MM-DD) van een ISO-tijdstip of datum; null als er niets bruikbaars staat. */
export function toDateOnly(value: string | Date | null | undefined): string | null {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value.toISOString().slice(0, 10);
  const s = value.slice(0, 10);
  return ISO_DATE.test(s) ? s : null;
}

/**
 * De periode die op de peildatum geldt: de laatste met een ingangsdatum op of
 * voor die dag. Ligt de peildatum voor de eerste periode, dan geldt de eerste.
 * Zonder peildatum geldt `today`.
 */
export function commissionPeriodFor(
  defaults: CommissionDefaults,
  bookingDate: string | null | undefined,
  today: string,
): CommissionDefaultPeriod {
  const list = defaults.length > 0 ? defaults : LEGACY_COMMISSION_DEFAULTS;
  const date = toDateOnly(bookingDate) ?? toDateOnly(today) ?? today;
  let gekozen = list[0];
  for (const p of list) {
    if (p.from <= date) gekozen = p;
    else break;
  }
  return gekozen;
}

export type CommissionDefaultKind = "activity" | "lodging" | "fb";

/** Het standaardpercentage voor een soort op een peildatum. */
export function defaultCommissionRate(
  defaults: CommissionDefaults,
  kind: CommissionDefaultKind,
  bookingDate: string | null | undefined,
  today: string,
): number {
  return commissionPeriodFor(defaults, bookingDate, today)[kind];
}

/**
 * De eerstvolgende periode die ná vandaag ingaat, of null als er geen
 * aangekondigde wijziging is. Het portaal toont zo "nu 10%, vanaf 1 januari
 * 2027 20%" bij een partner zonder eigen percentage.
 */
export function nextCommissionPeriod(defaults: CommissionDefaults, today: string): CommissionDefaultPeriod | null {
  const list = defaults.length > 0 ? defaults : LEGACY_COMMISSION_DEFAULTS;
  const date = toDateOnly(today) ?? today;
  return list.find((p) => p.from > date) ?? null;
}

/**
 * Is de periode die geldt een latere dan de eerste? Dan is het percentage
 * "nieuw" en wil de werklijst dat laten zien.
 */
export function isLaterPeriod(defaults: CommissionDefaults, period: CommissionDefaultPeriod): boolean {
  const list = defaults.length > 0 ? defaults : LEGACY_COMMISSION_DEFAULTS;
  return list.length > 1 && period.from !== list[0].from;
}
