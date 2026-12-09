/**
 * Het ene aanvraagformulier (`/programma-op-maat`, plan klantreis en
 * ondertekening, fase 2; plan website 2027, fase 1): de vragen vooraan
 * (overnachting, budget), de vinkjes "wat heeft u nodig", de soorten uitje,
 * de voorinvulling vanuit een voorbeeldprogramma en de samenvatting die in
 * `program_description`, de notities en de bevestigingsmail terechtkomt.
 * Puur, zodat het getest kan worden zonder React of database.
 */
import type { ProgramTemplate } from "@/types/programTemplate";

export type NeedKey = "activiteiten" | "eten" | "vervoer";

/**
 * Overnachting is sinds fase 1 van het plan website 2027 een eigen vraag
 * vooraan (ja of nee), geen vinkje meer tussen de andere behoeften.
 */
export const NEEDS: ReadonlyArray<{ key: NeedKey; label: string; hint: string }> = [
  { key: "activiteiten", label: "Activiteiten", hint: "Excursies, sport, entertainment, locaties" },
  { key: "eten", label: "Eten en drinken", hint: "Lunch, borrel of diner met de hele groep" },
  { key: "vervoer", label: "Boot en fietsen", hint: "Overtocht en fietsen op het eiland" },
];

/**
 * Budgetindicatie per persoon, verplicht in het formulier. De klant kiest,
 * wij noemen geen tarief; de grenzen volgen de prijsindicatie in de FAQ.
 * "onbekend" is een geldig antwoord: de vraag is verplicht, het antwoord mag
 * open zijn.
 */
export const BUDGET_BANDS: ReadonlyArray<{ key: string; label: string }> = [
  { key: "tot_100", label: "Tot € 100 per persoon" },
  { key: "100_250", label: "€ 100 tot € 250 per persoon" },
  { key: "250_450", label: "€ 250 tot € 450 per persoon" },
  { key: "boven_450", label: "Meer dan € 450 per persoon" },
  { key: "onbekend", label: "Weet ik nog niet, graag advies" },
];

export function budgetBandLabel(key: string | null | undefined): string | null {
  if (!key) return null;
  return BUDGET_BANDS.find((b) => b.key === key)?.label ?? null;
}

export function isBudgetBand(value: string | null | undefined): boolean {
  return !!value && BUDGET_BANDS.some((b) => b.key === value);
}

const NEED_KEYS = new Set<string>(NEEDS.map((n) => n.key));

/** Oude paden en hun vinkje: `/catering-aanvragen` werd `?nodig=eten`. */
const NEED_ALIASES: Record<string, NeedKey> = {
  catering: "eten",
  boot: "vervoer",
  fietsen: "vervoer",
};

/** Waarden in `?nodig=` die de overnachtingsvraag op "ja" zetten (ook het oude pad `/logies-aanvragen`). */
const ACCOMMODATION_PARAMS = new Set(["overnachting", "logies"]);

export const EVENT_TYPES: ReadonlyArray<{ value: string; label: string; programType: "zakelijk" | "prive" }> = [
  { value: "bedrijfsuitje", label: "Bedrijfsuitje", programType: "zakelijk" },
  { value: "teamuitje", label: "Teamuitje / teambuilding", programType: "zakelijk" },
  { value: "heisessie", label: "Heisessie / MT-dag", programType: "zakelijk" },
  { value: "incentive", label: "Incentive reis", programType: "zakelijk" },
  { value: "zakelijk_evenement", label: "Zakelijk evenement", programType: "zakelijk" },
  { value: "familieweekend", label: "Familieweekend", programType: "prive" },
  { value: "groepsweekend", label: "Groepsweekend", programType: "prive" },
  { value: "jubileum", label: "Jubileum", programType: "prive" },
  { value: "bruiloft", label: "Bruiloft", programType: "prive" },
  { value: "anders", label: "Anders", programType: "zakelijk" },
];

/** `?nodig=eten,overnachting` (of een alias zoals `catering`) naar vinkjes, zonder dubbelen. */
export function parseNeedsParam(value: string | null | undefined): NeedKey[] {
  if (!value) return [];
  const out: NeedKey[] = [];
  for (const raw of value.split(",")) {
    const key = raw.trim().toLowerCase();
    const resolved = NEED_KEYS.has(key) ? (key as NeedKey) : NEED_ALIASES[key];
    if (resolved && !out.includes(resolved)) out.push(resolved);
  }
  return out;
}

/** `?nodig=overnachting` of `?nodig=logies`: de overnachtingsvraag staat dan vooraf op ja. */
export function parseAccommodationParam(value: string | null | undefined): boolean {
  if (!value) return false;
  return value.split(",").some((raw) => ACCOMMODATION_PARAMS.has(raw.trim().toLowerCase()));
}

/** `?soort=heisessie` naar een geldige soort, anders null. */
export function parseEventTypeParam(value: string | null | undefined): string | null {
  if (!value) return null;
  const key = value.trim().toLowerCase();
  return EVENT_TYPES.some((t) => t.value === key) ? key : null;
}

/** Welke vinkjes passen bij een voorbeeldprogramma, afgeleid van zijn onderdelen. */
export function needsFromTemplate(template: Pick<ProgramTemplate, "duration_days" | "items">): NeedKey[] {
  const needs = new Set<NeedKey>();
  for (const item of template.items ?? []) {
    const category = item.block?.category;
    if (!category) continue;
    if (category === "catering") needs.add("eten");
    else if (category === "vervoer") needs.add("vervoer");
    else if (category === "services" || category === "overig") continue;
    else needs.add("activiteiten");
  }
  return NEEDS.map((n) => n.key).filter((k) => needs.has(k));
}

/** Een meerdaags voorbeeld zet de overnachtingsvraag vooraf op ja. */
export function accommodationFromTemplate(template: Pick<ProgramTemplate, "duration_days">): boolean {
  return (template.duration_days ?? 1) > 1;
}

/** De tekst voor "Uw wensen" als de bezoeker vanuit een voorbeeldprogramma komt. */
export function wishesFromTemplate(template: Pick<ProgramTemplate, "name" | "duration_days" | "items">): string {
  const days = template.duration_days === 1 ? "1 dag" : `${template.duration_days} dagen`;
  const lines = [`Voorbeeldprogramma als startpunt: ${template.name} (${days}).`];
  const items = [...(template.items ?? [])]
    .filter((i) => i.block?.name)
    .sort((a, b) => a.day_index - b.day_index || a.sort_order - b.sort_order);
  if (items.length > 0) {
    const multiDay = (template.duration_days ?? 1) > 1;
    const byDay = new Map<number, string[]>();
    for (const item of items) {
      const list = byDay.get(item.day_index) ?? [];
      list.push(item.block!.name);
      byDay.set(item.day_index, list);
    }
    for (const [day, names] of [...byDay.entries()].sort((a, b) => a[0] - b[0])) {
      lines.push(multiDay ? `Dag ${day + 1}: ${names.join(", ")}` : names.join(", "));
    }
  }
  lines.push("Graag aanpassen aan onze groep:");
  return lines.join("\n");
}

export interface RequestSummaryInput {
  programType: "zakelijk" | "prive";
  eventType: string | null;
  needs: NeedKey[];
  /** De vraag vooraan: met overnachting (true), dagprogramma (false) of niet gevraagd (undefined, oude aanvragen). */
  wantsAccommodation?: boolean | null;
  /** Aantal nachten, alleen bij overnachting en alleen als de klant het invulde. */
  nights?: number | null;
  /** Sleutel uit `BUDGET_BANDS`. */
  budgetBand?: string | null;
  periodText?: string | null;
  templateName?: string | null;
}

/** "met overnachting, 2 nachten" / "met overnachting" / "dagprogramma zonder overnachting". */
export function accommodationPhrase(wantsAccommodation: boolean | null | undefined, nights?: number | null): string | null {
  if (wantsAccommodation === null || wantsAccommodation === undefined) return null;
  if (!wantsAccommodation) return "dagprogramma zonder overnachting";
  const n = nights && nights > 0 ? Math.floor(nights) : null;
  return n ? `met overnachting, ${n} ${n === 1 ? "nacht" : "nachten"}` : "met overnachting";
}

export function eventTypeLabel(value: string | null | undefined): string | null {
  if (!value) return null;
  return EVENT_TYPES.find((t) => t.value === value)?.label ?? null;
}

export function needsLabels(needs: NeedKey[]): string[] {
  return NEEDS.filter((n) => needs.includes(n.key)).map((n) => n.label.toLowerCase());
}

/**
 * Eén regel voor `program_description`, zichtbaar bovenaan het project in de
 * admin en in de Werkbank: "Maatwerk zakelijk · Heisessie · met overnachting,
 * 2 nachten · budget € 100 tot € 250 per persoon · activiteiten, eten en
 * drinken · periode: voorjaar 2027 · voorbeeld: Eilanddag compleet". Zo ziet
 * Erwin in één oogopslag of hij de aanvraag zelf doet of doorverwijst.
 */
export function describeRequest(input: RequestSummaryInput): string {
  const parts = [`Maatwerk ${input.programType}`];
  const type = eventTypeLabel(input.eventType);
  if (type) parts.push(type);
  const accommodation = accommodationPhrase(input.wantsAccommodation, input.nights);
  if (accommodation) parts.push(accommodation);
  const budget = budgetBandLabel(input.budgetBand);
  if (budget) parts.push(`budget ${budget.charAt(0).toLowerCase()}${budget.slice(1)}`);
  const needs = needsLabels(input.needs);
  if (needs.length > 0) parts.push(needs.join(", "));
  if (input.periodText?.trim()) parts.push(`periode: ${input.periodText.trim()}`);
  if (input.templateName) parts.push(`voorbeeld: ${input.templateName}`);
  return parts.join(" · ");
}

/** Dezelfde samenvatting als eerste alinea van de notities, voor de mail en het dossier. */
export function summaryForNotes(input: RequestSummaryInput): string {
  const lines: string[] = [];
  const type = eventTypeLabel(input.eventType);
  if (type) lines.push(`Soort: ${type}`);
  if (input.wantsAccommodation !== null && input.wantsAccommodation !== undefined) {
    const n = input.wantsAccommodation && input.nights && input.nights > 0 ? Math.floor(input.nights) : null;
    lines.push(
      `Overnachting: ${input.wantsAccommodation ? `ja${n ? `, ${n} ${n === 1 ? "nacht" : "nachten"}` : ""}` : "nee, dagprogramma"}`,
    );
  }
  const budget = budgetBandLabel(input.budgetBand);
  if (budget) lines.push(`Budget: ${budget}`);
  const needs = needsLabels(input.needs);
  if (needs.length > 0) lines.push(`Gewenst: ${needs.join(", ")}`);
  if (input.periodText?.trim()) lines.push(`Periode: ${input.periodText.trim()}`);
  return lines.join("\n");
}
