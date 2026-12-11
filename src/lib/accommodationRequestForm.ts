import type { AccommodationType } from "@/types/accommodation";

/**
 * Het korte logiesformulier op /logies-aanvragen (besluit Erwin, 11 december
 * 2026): alleen naam, e-mailadres, periode en aantal personen zijn verplicht.
 * De periode is vrije tekst ("een weekend in mei, flexibel"); de datums legt
 * het bureau pas vast in de Werkbank voordat het offertes uitzet. Deze module
 * bevat de validatie en de vertaling naar een rij in accommodation_requests,
 * los van React, zodat beide getest kunnen worden.
 */
export interface AccommodationRequestFormData {
  customer_name: string;
  customer_email: string;
  /** Vrije tekst: een datum of een omschrijving van de periode. */
  period_text: string;
  /** Als tekst, zodat het veld leeg kan zijn tijdens het typen. */
  number_of_guests: string;
  customer_phone: string;
  customer_company: string;
  /** Als tekst; leeg betekent "nog open". */
  nights_requested: string;
  /** Leeg betekent geen voorkeur. */
  accommodation_type: AccommodationType | "";
  special_requests: string;
  wants_activities: boolean;
}

export type AccommodationRequestFormField = keyof AccommodationRequestFormData;

export type AccommodationRequestFormErrors = Partial<Record<AccommodationRequestFormField, string>>;

export const EMPTY_ACCOMMODATION_REQUEST_FORM: AccommodationRequestFormData = {
  customer_name: "",
  customer_email: "",
  period_text: "",
  number_of_guests: "",
  customer_phone: "",
  customer_company: "",
  nights_requested: "",
  accommodation_type: "",
  special_requests: "",
  wants_activities: false,
};

/** De keuzes in het formulier; "Vakantiewoning" blijft als waarde bestaan voor oude aanvragen. */
export const ACCOMMODATION_FORM_TYPES: ReadonlyArray<{ value: AccommodationType; label: string }> = [
  { value: "hotel", label: "Hotel" },
  { value: "group_accommodation", label: "Groepsaccommodatie" },
  { value: "camping", label: "Camping" },
  { value: "no_preference", label: "Geen voorkeur" },
];

/** Ruim genoeg voor elke groep op het eiland; vangt alleen typefouten af. */
export const MAX_GUESTS = 500;
export const MAX_NIGHTS = 60;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidEmail(value: string): boolean {
  return EMAIL_RE.test(value.trim());
}

/** Geheel getal uit een tekstveld; null als het leeg is of geen getal. */
export function parseWholeNumber(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (!/^\d+$/.test(trimmed)) return null;
  return Number.parseInt(trimmed, 10);
}

export function validateAccommodationRequestForm(data: AccommodationRequestFormData): AccommodationRequestFormErrors {
  const errors: AccommodationRequestFormErrors = {};

  if (!data.customer_name.trim()) errors.customer_name = "Vul uw naam in.";

  if (!data.customer_email.trim()) errors.customer_email = "Vul uw e-mailadres in.";
  else if (!isValidEmail(data.customer_email)) errors.customer_email = "Dit e-mailadres lijkt niet te kloppen.";

  if (!data.period_text.trim()) errors.period_text = "Vul de periode in, een datum of bijvoorbeeld: een weekend in mei.";

  const guests = parseWholeNumber(data.number_of_guests);
  if (!data.number_of_guests.trim()) errors.number_of_guests = "Vul het aantal personen in.";
  else if (guests === null || guests < 1) errors.number_of_guests = "Vul een heel getal in, minimaal 1.";
  else if (guests > MAX_GUESTS) errors.number_of_guests = `Vul een aantal tot ${MAX_GUESTS} in, of bel ons.`;

  if (data.nights_requested.trim()) {
    const nights = parseWholeNumber(data.nights_requested);
    if (nights === null || nights < 1) errors.nights_requested = "Vul een heel aantal nachten in, of laat het veld leeg.";
    else if (nights > MAX_NIGHTS) errors.nights_requested = `Vul een aantal tot ${MAX_NIGHTS} in, of zet het in de opmerkingen.`;
  }

  return errors;
}

export function isAccommodationRequestFormValid(data: AccommodationRequestFormData): boolean {
  return Object.keys(validateAccommodationRequestForm(data)).length === 0;
}

/** De rij voor accommodation_requests; alleen de velden die het formulier kent. */
export interface AccommodationRequestInsert {
  customer_name: string;
  customer_email: string;
  customer_phone: string | null;
  customer_company: string | null;
  period_text: string;
  nights_requested: number | null;
  arrival_date: null;
  departure_date: null;
  number_of_guests: number;
  accommodation_type: AccommodationType;
  special_requests: string | null;
  wants_activities: boolean;
  status: "submitted";
}

export function buildAccommodationRequestInsert(
  data: AccommodationRequestFormData,
  options: { wantsActivities?: boolean } = {},
): AccommodationRequestInsert {
  const errors = validateAccommodationRequestForm(data);
  if (Object.keys(errors).length > 0) {
    throw new Error(`Formulier is niet geldig: ${Object.keys(errors).join(", ")}`);
  }
  return {
    customer_name: data.customer_name.trim(),
    customer_email: data.customer_email.trim().toLowerCase(),
    customer_phone: data.customer_phone.trim() || null,
    customer_company: data.customer_company.trim() || null,
    period_text: data.period_text.trim(),
    nights_requested: parseWholeNumber(data.nights_requested),
    arrival_date: null,
    departure_date: null,
    number_of_guests: parseWholeNumber(data.number_of_guests) as number,
    accommodation_type: data.accommodation_type || "no_preference",
    special_requests: data.special_requests.trim() || null,
    wants_activities: options.wantsActivities ?? data.wants_activities,
    status: "submitted",
  };
}
