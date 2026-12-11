import { differenceInCalendarDays, format, isValid, parseISO } from "date-fns";
import { nl } from "date-fns/locale";

/**
 * Periode van een logiesaanvraag. Sinds het korte formulier (december 2026)
 * kan een aanvraag binnenkomen zonder datums, met alleen een vrije tekst
 * ("een weekend in mei, flexibel") en eventueel een aantal nachten. Deze
 * helpers tonen dan die tekst in plaats van een lege of ongeldige datum.
 */
export interface StayPeriodSource {
  arrival_date?: string | null;
  departure_date?: string | null;
  period_text?: string | null;
  nights_requested?: number | null;
}

export const PERIOD_UNKNOWN_LABEL = "Periode nog niet vastgelegd";

function toDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const d = parseISO(value);
  return isValid(d) ? d : null;
}

/** Beide datums bekend en in de goede volgorde. */
export function hasStayDates(source: StayPeriodSource): boolean {
  const arrival = toDate(source.arrival_date);
  const departure = toDate(source.departure_date);
  return !!arrival && !!departure && departure > arrival;
}

/** Aantal nachten uit de datums, anders het gevraagde aantal, anders null. */
export function stayNights(source: StayPeriodSource): number | null {
  const arrival = toDate(source.arrival_date);
  const departure = toDate(source.departure_date);
  if (arrival && departure) {
    const nights = differenceInCalendarDays(departure, arrival);
    if (nights > 0) return nights;
  }
  return source.nights_requested && source.nights_requested > 0 ? source.nights_requested : null;
}

export function formatNights(nights: number | null | undefined): string | null {
  if (!nights || nights < 1) return null;
  return `${nights} ${nights === 1 ? "nacht" : "nachten"}`;
}

/**
 * "vr 8 mei tot zo 10 mei 2027" als de datums bekend zijn, anders de tekst
 * van de klant, anders een vaste melding. `style: "long"` schrijft de
 * weekdag en maand uit, voor in een mail.
 */
export function formatStayPeriod(
  source: StayPeriodSource,
  options: { style?: "short" | "long"; unknown?: string } = {},
): string {
  const arrival = toDate(source.arrival_date);
  const departure = toDate(source.departure_date);
  if (arrival && departure) {
    const pattern = options.style === "long" ? "EEEE d MMMM yyyy" : "EEE d MMM yyyy";
    const shortPattern = options.style === "long" ? "EEEE d MMMM" : "EEE d MMM";
    return `${format(arrival, shortPattern, { locale: nl })} tot ${format(departure, pattern, { locale: nl })}`;
  }
  const text = source.period_text?.trim();
  if (text) return text;
  return options.unknown ?? PERIOD_UNKNOWN_LABEL;
}

/** Periode plus het aantal nachten, als dat bekend is: "een weekend in mei · 2 nachten". */
export function formatStayPeriodWithNights(source: StayPeriodSource): string {
  const nights = formatNights(stayNights(source));
  const period = formatStayPeriod(source);
  return nights ? `${period} · ${nights}` : period;
}
