import { type AccommodationSetup, accommodationSetupChanged, normalizeAccommodationSetup, summarizeBoard, summarizeRooms } from "@/lib/accommodationSetup";

/**
 * Opnieuw uitvragen van logiesoffertes nadat de uitvraag is veranderd
 * (kamerindeling of verzorging). De partner ziet de reden in het portaal
 * (reset_reason) en krijgt een mail met de nieuwe uitvraag; de oude offerte
 * gaat terug naar "wachtend".
 */

/** Offertes die zinvol opnieuw uitgevraagd kunnen worden. */
export const RESETTABLE_QUOTE_STATUSES = ["pending", "submitted", "selected"] as const;

export function isResettableQuoteStatus(status: string | null | undefined): boolean {
  return (RESETTABLE_QUOTE_STATUSES as readonly string[]).includes(status ?? "");
}

/**
 * Korte reden voor de partner, bijv.
 * "Kamerindeling gewijzigd: 8 kamers · tweepersoonskamer → 16 kamers · eenpersoonskamer".
 * Null als er niets is veranderd.
 */
export function describeSetupChange(
  before: Partial<AccommodationSetup> | null | undefined,
  after: Partial<AccommodationSetup> | null | undefined,
): string | null {
  if (!accommodationSetupChanged(before, after)) return null;
  const a = normalizeAccommodationSetup(before);
  const b = normalizeAccommodationSetup(after);
  const parts: string[] = [];
  const roomsBefore = summarizeRooms(a);
  const roomsAfter = summarizeRooms(b);
  if (roomsBefore !== roomsAfter) {
    parts.push(`Kamerindeling gewijzigd: ${(roomsBefore ?? "niet opgegeven").toLowerCase()} → ${(roomsAfter ?? "niet opgegeven").toLowerCase()}`);
  }
  const boardBefore = summarizeBoard(a);
  const boardAfter = summarizeBoard(b);
  if (boardBefore !== boardAfter) {
    parts.push(`Verzorging gewijzigd: ${(boardBefore ?? "niet opgegeven").toLowerCase()} → ${(boardAfter ?? "niet opgegeven").toLowerCase()}`);
  }
  return parts.join(". ");
}

/** Reden wanneer de admin zelf op "opnieuw uitvragen" drukt zonder dat we de oude waarden kennen. */
export function describeCurrentSetup(setup: Partial<AccommodationSetup> | null | undefined): string {
  const rooms = summarizeRooms(setup);
  const board = summarizeBoard(setup);
  const summary = [rooms, board].filter(Boolean).join(" · ");
  return summary ? `Uitvraag gewijzigd: ${summary.toLowerCase()}` : "Uitvraag gewijzigd";
}

export interface ReRequestEmailInput {
  customerName: string;
  customerCompany?: string | null;
  periodLine: string;
  nights?: number | null;
  numberOfGuests: number;
  setup: Partial<AccommodationSetup> | null | undefined;
  reason: string;
}

/** Mail aan de partner: wat is veranderd en wat we nu vragen. */
export function buildReRequestEmail(input: ReRequestEmailInput): { subject: string; body: string } {
  const rooms = summarizeRooms(input.setup);
  const board = summarizeBoard(input.setup);
  const who = `${input.customerName}${input.customerCompany ? ` (${input.customerCompany})` : ""}`;
  const subject = `Gewijzigde uitvraag logies — ${input.customerName} (${input.numberOfGuests} gasten)`;
  const body = `Hoi,

De logiesaanvraag van **${who}** is gewijzigd: ${input.reason}.

**Nieuwe uitvraag:**
- Periode: ${input.periodLine}${input.nights ? ` (${input.nights} ${input.nights === 1 ? "nacht" : "nachten"})` : ""}
- Aantal gasten: ${input.numberOfGuests} personen
- Gewenste kamers: ${rooms ?? "niet opgegeven"}
- Gewenste verzorging: ${board ?? "niet opgegeven"}

Jullie eerdere offerte staat daarom weer op "wachtend". Willen jullie een aangepaste offerte indienen via het partnerportaal, met de kamerindeling erbij? Past de nieuwe uitvraag niet bij jullie aanbod, dan kunnen jullie de aanvraag daar ook afwijzen.

Met vriendelijke groet,
Bureau Vlieland`;
  return { subject, body };
}
