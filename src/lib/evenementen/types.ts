/**
 * Domeintypen van de evenementen- en ticketmodule
 * (docs/plan-thematische-reizen.md, fase 1). Pure typen, geen Supabase.
 *
 * Bedragen zijn euro's inclusief btw als `number` (twee decimalen), zoals
 * overal in de applicatie. Datums en tijdstippen zijn ISO-strings.
 */

export type EditieStatus = "concept" | "open" | "laatste_plaatsen" | "vol" | "gesloten" | "afgelast";

export type BestellingStatus =
  | "gereserveerd"
  | "wacht_op_betaling"
  | "betaald"
  | "geannuleerd"
  | "terugbetaald"
  | "vervallen";

export type TicketStatus = "geldig" | "gebruikt" | "geannuleerd";

export type KortingSoort = "percentage" | "bedrag" | "ticketsoort_zichtbaar" | "optie_gratis";

export type OptiePer = "persoon" | "bestelling";

export type Verkoper = "organisator" | "partner";

export interface Pool {
  id: string;
  naam: string;
  maximum: number;
  /** Plaatsen die niet verkocht worden, voor afvallers en gasten aan de deur. */
  buffer: number;
}

/** Stand van een pool: wat definitief is en wat tijdelijk vastgehouden wordt. */
export interface PoolStand {
  poolId: string;
  verkocht: number;
  gereserveerd: number;
}

export interface Ticketsoort {
  id: string;
  naam: string;
  prijs: number;
  btwTarief: number;
  poolId: string | null;
  maximum: number | null;
  verkoopOpen: string | null;
  verkoopSluit: string | null;
  minPerBestelling: number;
  maxPerBestelling: number;
  zichtbaarheid: "openbaar" | "met_code";
  bevatLogies: boolean;
  nachten: number | null;
}

export interface Optie {
  id: string;
  naam: string;
  prijs: number;
  btwTarief: number;
  per: OptiePer;
  poolId: string | null;
  alleenMetCode: boolean;
}

export interface Kortingscode {
  id: string;
  code: string;
  soort: KortingSoort;
  /** Percentage (0 tot 100) of bedrag in euro's; bij de andere soorten genegeerd. */
  waarde: number | null;
  /** Ticketsoort- en optie-ids waarvoor de code geldt; leeg betekent alle. */
  geldigVoorTicketsoorten: string[];
  geldigVoorOpties: string[];
  maxGebruik: number | null;
  gebruikt: number;
  geldigVan: string | null;
  geldigTot: string | null;
}

export interface GekozenTicket {
  ticketsoortId: string;
  aantal: number;
}

export interface GekozenOptie {
  optieId: string;
  aantal: number;
}

export type Verzorging = "logies" | "logies_ontbijt" | "halfpension";

/** twee: twee personen op een tweepersoonskamer; een: alleen met toeslag; delen: alleen, kamer delen met een andere gast. */
export type Bezetting = "twee" | "een" | "delen";

/** Kamers van één kamertype van één hotel voor één editie (fase 2). Bedragen inclusief btw. */
export interface Allotment {
  id: string;
  partnerId: string;
  partnerNaam: string;
  kamertype: string;
  maxBezetting: number;
  /** Toegezegde kamers. */
  aantal: number;
  /** Per persoon per nacht op een tweepersoonskamer. */
  bijdragePp: number;
  /** Per nacht, voor wie alleen op een kamer slaapt. */
  toeslagEenpersoons: number;
  /** Extra nacht per persoon per nacht; null betekent gelijk aan de bijdrage. */
  verlengingPrijsPerNacht: number | null;
  maxExtraNachten: number;
  btwTarief: number;
  verzorging: Verzorging;
  aankomst: string;
  vertrek: string;
  releasedatum: string | null;
}

/** Stand van een allotment in kamers. */
export interface AllotmentStand {
  allotmentId: string;
  verkocht: number;
  gereserveerd: number;
}

/** Wat de gast kiest voor het verblijf; wie niet alleen of delend is, slaapt met z'n tweeën. */
export interface Verblijfwens {
  allotmentId: string;
  /** Personen alleen op een kamer, met toeslag. */
  een: number;
  /** Personen die een kamer delen met een andere gast, zonder toeslag. */
  delen: number;
  extraNachtenVoor: number;
  extraNachtenNa: number;
}

export interface Bestelwens {
  tickets: GekozenTicket[];
  opties: GekozenOptie[];
  code?: string | null;
  verblijf?: Verblijfwens | null;
}

export interface Bestelregel {
  soort: "ticket" | "kamer" | "optie" | "korting";
  verwijzing: string;
  omschrijving: string;
  aantal: number;
  prijsPerStuk: number;
  btwTarief: number;
  bedrag: number;
  verkoper: Verkoper;
  /** Alleen bij soort 'kamer'. */
  allotmentId?: string;
  bezetting?: Bezetting;
  kamers?: number;
  nachten?: number;
  aankomst?: string;
  vertrek?: string;
}

export interface Bestelberekening {
  regels: Bestelregel[];
  aantalPersonen: number;
  totaal: number;
  korting: number;
  btwPerTarief: Array<{ tarief: number; grondslag: number; btw: number }>;
  codeToegepast: Kortingscode | null;
}
