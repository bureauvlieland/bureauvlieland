// Accommodation types for the logies aanvraag system

export type AccommodationType = 'hotel' | 'vacation_home' | 'group_accommodation' | 'camping' | 'no_preference';

export type AccommodationRequestStatus = 'draft' | 'submitted' | 'processing' | 'quoted' | 'accepted' | 'cancelled' | 'expired';

export type AccommodationQuoteStatus = 'pending' | 'submitted' | 'selected' | 'rejected' | 'expired' | 'declined';

// Compacte logieswens die in de programma-wizard zelf wordt verzameld
// (vóór het volledige AccommodationWizard-traject met kamerverdeling en wensen).
export interface AccommodationWish {
  wanted: boolean;
  type?: AccommodationType;
  locationPreference?: string;
  budgetRange?: string;
}

export const DEFAULT_ACCOMMODATION_WISH: AccommodationWish = { wanted: false };

export interface AccommodationRequest {
  id: string;
  customer_token: string;
  customer_name: string;
  customer_email: string;
  /** Optioneel sinds het korte formulier (december 2026). */
  customer_phone: string | null;
  customer_company: string | null;
  reference_number: string | null;
  
  // Dates and guests. Sinds het korte formulier (december 2026) komt een
  // aanvraag binnen met alleen `period_text`; de datums legt het bureau vast
  // in de Werkbank voordat het offertes uitzet (src/lib/stayPeriod.ts).
  arrival_date: string | null;
  departure_date: string | null;
  /** Vrije tekst van de klant: een datum of "een weekend in mei, flexibel". */
  period_text?: string | null;
  /** Door de klant gevraagd aantal nachten; null is "nog open". */
  nights_requested?: number | null;
  number_of_guests: number;
  
  // Accommodation preferences
  accommodation_type: AccommodationType;
  room_count: number | null;
  room_occupancy: string | null;
  room_types: string[];
  
  // Location and facilities
  location_preference: string[];
  facilities_required: string[];
  
  // Budget and wishes
  budget_range: string | null;
  special_requests: string | null;

  // Verzorging (voorkeur klant)
  board_preference?: string | null;

  
  // Program integration
  wants_activities: boolean;
  linked_program_id: string | null;
  
  // Status
  status: AccommodationRequestStatus;
  admin_notes: string | null;
  
  // Quotes tracking
  quotes_requested_count: number;
  quotes_declined_count: number;
  
  // Guest details (free-text)
  room_assignment?: string | null;
  guest_details_updated_at?: string | null;

  // Timestamps
  created_at: string;
  updated_at: string;
  expires_at: string;
}

export interface AccommodationQuote {
  id: string;
  request_id: string;
  partner_id: string;
  
  // Accommodation details
  accommodation_name: string;
  description: string | null;
  room_configuration: RoomConfiguration[];
  
  // Pricing
  price_total: number;
  price_per_person_per_night: number | null;
  price_includes_vat: boolean;
  vat_rate: number;
  
  // What's included
  includes: string[];
  conditions: string | null;

  // Verzorging
  board_type?: string | null;
  board_notes?: string | null;

  
  // Validity
  valid_until: string;
  
  // Status
  status: AccommodationQuoteStatus;
  submitted_at: string | null;
  selected_at: string | null;

  // Aantalwijziging bij een gekozen offerte (src/lib/accommodationHeadcount.ts)
  priced_for_guests?: number | null;
  headcount_change_requested_at?: string | null;
  headcount_proposal?: unknown;
  headcount_confirmed_at?: string | null;
  
  // Partner notes
  partner_notes: string | null;
  
  // Eigen foto's bij deze aanbieding; leeg = galerij van de partner
  images?: { url: string; alt?: string }[] | null;

  // Quote attachment/link (partner can attach their own quote document)
  quote_attachment_path: string | null;
  quote_attachment_filename: string | null;
  // Pre-signed URL resolved server-side (edge function) for portal display
  quote_attachment_url?: string | null;
  quote_external_url: string | null;

  
  // Invoice tracking
  invoiced_amount: number | null;
  invoiced_number: string | null;
  invoiced_date: string | null;
  invoiced_file_path: string | null;
  commission_percentage: number | null;
  commission_amount: number | null;
  commission_status: string | null;
  commission_invoiced_at: string | null;
  
  // Timestamps
  created_at: string;
  updated_at: string;
  
  // Joined data
  partner?: {
    id: string;
    name: string;
    email: string;
    phone?: string | null;
    website_url?: string | null;
    address_street?: string | null;
    address_postal?: string | null;
    address_city?: string | null;
    location_lat?: number | null;
    location_lng?: number | null;
    location_description?: string | null;
    booking_contact_name?: string | null;
    booking_contact_phone?: string | null;
    contact_email?: string | null;
    gallery_images?: { url: string; alt?: string }[];
    about_text?: string;
    highlight_features?: string[];
    facilities?: string[] | null;
    check_in_time?: string | null;
    check_out_time?: string | null;
  };
}

export interface RoomConfiguration {
  type: string;
  count: number;
  price_per_night: number;
  occupancy: number;
  /**
   * Gekozen kamertype van de partner, met een momentopname van de gegevens op
   * het moment van offreren (het kamertype kan daarna nog wijzigen).
   */
  room_type_id?: string | null;
  description?: string | null;
  bed_configuration?: string | null;
  size_sqm?: number | null;
  facilities?: string[];
  images?: { url: string; alt?: string }[];
}

// Het formulier op /logies-aanvragen staat in src/lib/accommodationRequestForm.ts.

// Options for the wizard
export const ACCOMMODATION_TYPES = [
  { value: 'hotel', label: 'Hotel', icon: '🏨', description: 'Kamers met alle voorzieningen' },
  { value: 'vacation_home', label: 'Vakantiewoning', icon: '🏡', description: 'Appartement of huisje' },
  { value: 'group_accommodation', label: 'Groepsaccommodatie', icon: '🏕️', description: 'Voor grotere groepen' },
  { value: 'camping', label: 'Camping', icon: '⛺', description: 'Kampeerplaatsen of glamping' },
  { value: 'no_preference', label: 'Geen voorkeur', icon: '🔄', description: 'Alle opties bekijken' },
] as const;

export const ROOM_TYPES = [
  { value: 'single', label: 'Eenpersoonskamer' },
  { value: 'double', label: 'Tweepersoonskamer' },
  { value: 'twin', label: 'Twin (2 aparte bedden)' },
  { value: 'triple', label: 'Driepersoonskamer' },
  { value: 'family', label: 'Familiekamer (4+)' },
  { value: 'suite', label: 'Suite' },
] as const;

export const ROOM_OCCUPANCY_OPTIONS = [
  { value: '1', label: '1 persoon per kamer' },
  { value: '2', label: '2 personen per kamer' },
  { value: '3', label: '3 personen per kamer' },
  { value: '4+', label: '4 of meer per kamer' },
  { value: 'mixed', label: 'Gemengd' },
] as const;

export const LOCATION_PREFERENCES = [
  { value: 'village', label: 'In het dorp', icon: '🏘️' },
  { value: 'beach', label: 'Aan het strand', icon: '🏖️' },
  { value: 'nature', label: 'In de natuur', icon: '🌲' },
  { value: 'no_preference', label: 'Geen voorkeur', icon: '📍' },
] as const;

export const FACILITIES = [
  { value: 'breakfast', label: 'Ontbijt' },
  { value: 'half_board', label: 'Halfpension' },
  { value: 'full_board', label: 'Volpension' },
  { value: 'parking', label: 'Parkeren' },
  { value: 'wifi', label: 'WiFi' },
  { value: 'meeting_room', label: 'Vergaderruimte' },
  { value: 'restaurant', label: 'Restaurant' },
  { value: 'bar', label: 'Bar' },
  { value: 'wellness', label: 'Wellness/Sauna' },
  { value: 'accessible', label: 'Rolstoeltoegankelijk' },
  { value: 'pets_allowed', label: 'Huisdieren toegestaan' },
] as const;

export const BUDGET_RANGES = [
  { value: '50-75', label: '€50 - €75 p.p.p.n.' },
  { value: '75-100', label: '€75 - €100 p.p.p.n.' },
  { value: '100-150', label: '€100 - €150 p.p.p.n.' },
  { value: '150+', label: '€150+ p.p.p.n.' },
  { value: 'no_max', label: 'Geen maximum' },
] as const;

// Verzorging (board) — expliciet veld op aanvraag (voorkeur klant) en offerte (partner)
export const BOARD_TYPES = [
  { value: 'room_only', label: 'Logies (alleen overnachting)', icon: '🛏️' },
  { value: 'breakfast', label: 'Logies & ontbijt', icon: '🥐' },
  { value: 'half_board', label: 'Halfpension', icon: '🍽️' },
  { value: 'full_board', label: 'Volpension', icon: '🍲' },
  { value: 'all_inclusive', label: 'All-inclusive', icon: '🥂' },
  { value: 'other', label: 'Anders / in overleg', icon: '💬' },
] as const;

export const BOARD_PREFERENCE_OPTIONS = [
  ...BOARD_TYPES.filter((b) => b.value !== 'other'),
  { value: 'no_preference', label: 'Geen voorkeur — adviseer mij', icon: '🔄' },
] as const;

export type BoardType = (typeof BOARD_TYPES)[number]['value'];

/**
 * Label voor een verzorgingswaarde. Lege/onbekende waarden geven null terug
 * zodat de UI het blok kan verbergen in plaats van een rauwe key te tonen.
 */
export function getBoardLabel(value?: string | null): string | null {
  if (!value) return null;
  const match = [...BOARD_TYPES, ...BOARD_PREFERENCE_OPTIONS].find((b) => b.value === value);
  return match?.label ?? value;
}

/** Tekst die de klant ziet als de verzorging nog niet is vastgelegd. */
export const BOARD_UNKNOWN_LABEL =
  'Nog niet bevestigd — wij checken dit bij de accommodatie';

/**
 * Weergave van de verzorging die nooit leeg is: bekende waarden krijgen hun
 * label, lege waarden de expliciete "nog niet bevestigd"-tekst. Zo ziet de
 * klant altijd of ontbijt/pension is inbegrepen in plaats van niets.
 */
export function getBoardDisplay(value?: string | null): {
  label: string;
  isKnown: boolean;
} {
  const label = getBoardLabel(value);
  return label ? { label, isKnown: true } : { label: BOARD_UNKNOWN_LABEL, isKnown: false };
}

/**
 * Validatie voor het partner-offerteformulier: de kamerindeling is verplicht.
 * Zonder kamers ziet de klant alleen een totaalprijs en weet hij niet waarvoor
 * is geoffreerd (hoeveel kamers, welke bezetting). Geeft de foutmelding terug
 * of null als de invoer klopt.
 */
export function validateRoomConfiguration(
  rooms?: Pick<RoomConfiguration, 'type' | 'count'>[] | null,
): string | null {
  if (!rooms || rooms.length === 0) {
    return 'Vul de kamers in: welke kamertypes en hoeveel van elk';
  }
  if (rooms.some((r) => !r.type?.trim())) return 'Geef elke kamer een kamertype';
  if (rooms.some((r) => !Number.isInteger(Number(r.count)) || Number(r.count) < 1)) {
    return 'Vul bij elke kamer een aantal van minimaal 1 in';
  }
  return null;
}

/**
 * Validatie voor het partner-offerteformulier: verzorging is verplicht en bij
 * "Anders / in overleg" is een toelichting nodig. Geeft de foutmelding terug
 * of null als de invoer klopt.
 */
export function validateBoardSelection(
  boardType?: string | null,
  boardNotes?: string | null,
): string | null {
  if (!boardType) return 'Kies de verzorging (bijv. logies of logies & ontbijt)';
  if (!BOARD_TYPES.some((b) => b.value === boardType)) return 'Kies een geldige verzorging';
  if (boardType === 'other' && !boardNotes?.trim()) {
    return 'Geef een korte toelichting op de verzorging';
  }
  return null;
}
