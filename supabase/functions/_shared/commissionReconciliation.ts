/**
 * Commissie-reconciliatie: matcht onze verkoopwaarde tegen geregistreerde inkoopfacturen.
 *
 * Twee lekken die dit dicht:
 *  1. Verkocht/uitgevoerd, maar de partner heeft nooit een inkoopfactuur ingediend
 *     -> geen commissie, want de commissieflow start pas bij een gekoppelde inkoopfactuur.
 *  2. Inkoopfactuur wél geregistreerd, maar nooit aan een programma-onderdeel gekoppeld
 *     -> valt eveneens buiten de commissieflow.
 *
 * Deze module is puur (geen I/O) zodat hij zowel in de admin-UI als in edge functions
 * gebruikt kan worden en volledig te testen is.
 */

import { resolveCommissionRate, type CommissionPartner, type CommissionRateContext } from "./commissionRates.ts";
import { isLaterPeriod, toDateOnly, type CommissionDefaults } from "./commissionDefaults.ts";
import type { LodgingCommissionComponent } from "./lodgingCommission.ts";

export type ReconStatus =
  | "missing_invoice"
  | "unlinked_invoice"
  | "deviation"
  | "match"
  | "exempt";

/** Soort regel in de werklijst. */
export type ReconItemType = "activity" | "accommodation" | "purchase_invoice";

/**
 * Is de regel al factureerbaar (uitgevoerd), nog een verwachte commissie, of
 * is er geen grondslag (geen verkoopprijs én geen inkoopfactuur)?
 */
export type ReconReadiness = "expected" | "billable" | "unknown_base";

/** Grondslag voor de commissieberekening. */
export type CommissionBasis = "purchase" | "sales";



export interface ReconSettings {
  /** Absolute tolerantie in euro's (ex btw). */
  toleranceEur: number;
  /** Relatieve tolerantie in procenten. */
  tolerancePct: number;
  /**
   * Standaardpercentages met ingangsdatum (`commission_defaults`). Leeg of
   * ontbrekend: de oude standaard van 10 procent.
   */
  commissionDefaults?: CommissionDefaults;
}

export const DEFAULT_RECON_SETTINGS: ReconSettings = {
  toleranceEur: 5,
  tolerancePct: 2,
};

/** Waar het percentage van een regel vandaan komt. */
export type ReconRateSource = "item" | "profile" | "default";

export interface ReconItemInput {
  id: string;
  request_id: string | null;
  provider_id: string | null;
  block_name: string | null;
  /** Verkoopprijs incl. btw zoals wij die aan de klant factureren. */
  quoted_price: number | null;
  vat_rate: number | null;
  commission_percentage: number | null;
  commission_status: string | null;
  commission_basis?: string | null;
  invoiced_number: string | null;
  invoiced_amount: number | null;
  status: string | null;
  block_type?: string | null;
  /** Datum waarop het onderdeel plaatsvond (yyyy-mm-dd). */
  execution_date?: string | null;
  /**
   * Boekingsdatum: klantakkoord op het onderdeel, anders de aanmaakdatum van
   * de aanvraag (via het project). Bepaalt welke standaardperiode geldt.
   */
  booking_date?: string | null;
  /** Bij logies: herkomst van het kamerpercentage, al bepaald door de dataloader. */
  rate_source?: ReconRateSource | null;
  /** Bij logies: ingangsdatum van de standaardperiode die het percentage leverde. */
  rate_period_from?: string | null;
  /** Laatste dag van het onderdeel (logies: vertrekdatum), yyyy-mm-dd. */
  execution_end_date?: string | null;
  /** "activity" (programma-onderdeel) of "accommodation" (logies-offerte). */
  item_type?: ReconItemType;
  /** Admin heeft deze regel definitief commissievrij (gearchiveerd) gemarkeerd. */
  commission_exempt?: boolean | null;
  commission_exempt_reason?: string | null;
  commission_exempt_at?: string | null;
  /** De partner heeft gemeld dat dit onderdeel niet geleverd is. */
  partner_dismissed?: boolean;
  /**
   * Staat op een commissiefactuur die nog niet is verstuurd (concept of
   * definitief). De regel hoort dan niet meer bij "Te factureren".
   */
  in_commission_draft?: boolean;
  /**
   * Logies: de offerte heeft extra's en het extra's-percentage van de partner
   * wijkt af van het logiespercentage. De werklijst laat de admin de regel
   * dan nalopen.
   */
  extras_rate_mismatch?: boolean;
  /**
   * Logies: herkomst van de f&b-grondslag (`accommodation_quotes.fb_base_source`).
   * `manual` = door het bureau gecorrigeerd; de werklijst toont dat.
   */
  fb_base_source?: "purchase_invoice" | "manual" | null;
  /**
   * Per component uitgesplitste commissie (logies: kamer + extra's), elk met het
   * btw-tarief en percentage dat bij dat component hoort. Is dit gezet, dan is het
   * leidend boven `quoted_price × commission_percentage`.
   */
  commission_components?: LodgingCommissionComponent[] | null;
  /**
   * De eindfactuur van de partner is al 1-op-1 op deze offerte toegepast
   * (`accommodation_quotes.purchase_invoice_id`). De offerte ís dan de factuur,
   * minus de toeristenbelasting die er bewust uit gelaten is.
   */
  purchase_invoice_applied?: boolean | null;
  /**
   * Logies: aan wie de accommodatie de geregistreerde eindfactuur
   * (`invoiced_number`/`invoiced_amount` op de offerte) richtte. `customer`
   * = de gast heeft rechtstreeks betaald; de factuur is dan alleen
   * commissiegrondslag (`accommodation_quotes.invoiced_billed_to`).
   */
  invoice_billed_to?: "bureau" | "customer" | null;
}


export interface ReconInvoiceInput {
  id: string;
  partner_id: string | null;
  request_id: string | null;
  item_id: string | null;
  invoice_number: string | null;
  invoice_date: string | null;
  amount_excl_vat: number | null;
  amount_incl_vat: number | null;
  commission_exempt?: boolean | null;
  commission_exempt_reason?: string | null;
  commission_exempt_at?: string | null;
  created_at?: string | null;
  /** Gezet zodra deze inkoopfactuur op een commissiefactuur is meegenomen. */
  commission_invoiced_at?: string | null;
  /** Staat op een commissiefactuur die nog niet is verstuurd. */
  in_commission_draft?: boolean;
  /** item_ids uit partner_purchase_invoice_allocations. */
  allocated_item_ids?: string[];
  /**
   * Bedrag ex btw per gealloceerd item (item_id → bedrag). Als deze gezet is en
   * minstens één allocatie bevat, telt alleen het gealloceerde bedrag mee voor
   * een item (niet het volledige factuurbedrag) — voorkomt dubbeltelling bij
   * verzamelfacturen die over meerdere onderdelen zijn verdeeld.
   */
  allocation_amounts?: Record<string, number> | null;
  /**
   * Aan wie de partner factureerde (`partner_purchase_invoices.billed_to`).
   * `customer` = de gast heeft rechtstreeks betaald: wél grondslag voor de
   * commissie, maar geen post die het bureau doorstuurt of betaalt.
   */
  billed_to?: "bureau" | "customer" | null;
}

export interface ReconProjectInput {
  id: string;
  /** Aanmaakdatum van de aanvraag: de boekingsdatum als het onderdeel geen klantakkoord heeft. */
  booking_date?: string | null;
  reference_number: string | null;
  customer_name: string | null;
  customer_company: string | null;
  selected_dates?: unknown;
  /** Afrondingsfase van het project (ready_for_invoice, fully_invoiced, …). */
  completion_status?: string | null;
  completed_at?: string | null;
  /**
   * Alleen bij een logiesaanvraag (`accommodation_requests`): het programma
   * (`program_requests.id`) waar die aan hangt, of null als er geen is. Een
   * programma-project laat dit leeg.
   */
  program_request_id?: string | null;
}


export interface ReconPartnerInput extends CommissionPartner {
  id: string;
  name: string | null;
  pays_by_direct_debit?: boolean | null;
}

export interface ReconRow {
  key: string;
  status: ReconStatus;
  partnerId: string;
  partnerName: string;
  projectId: string | null;
  /**
   * Het programma (`program_requests.id`) om een taak of mail aan te hangen.
   * Bij programma-onderdelen en inkoopfacturen gelijk aan `projectId`; bij
   * logies is `projectId` de logiesaanvraag en staat hier het gekoppelde
   * programma, of null als de logiesaanvraag los staat.
   */
  programRequestId: string | null;
  projectReference: string | null;
  /** Bedrijfsnaam indien bekend, anders de klantnaam. */
  projectLabel: string | null;
  /** Naam van de contactpersoon/klant (los van bedrijfsnaam). */
  customerName: string | null;

  itemId: string | null;
  invoiceId: string | null;
  /** Soort regel: programma-onderdeel, logies-offerte of losse inkoopfactuur. */
  itemType: ReconItemType;
  label: string;
  /** Verkoopwaarde ex btw. */
  salesExclVat: number | null;
  /** Inkoopfactuurbedrag ex btw. */
  purchaseExclVat: number | null;
  /** purchase - sales (ex btw); positief = partner factureerde meer dan wij verkochten. */
  differenceExclVat: number | null;
  commissionPercentage: number;
  /** Herkomst van het percentage: onderdeel, partnerprofiel of de standaard van de periode. */
  rateSource: ReconRateSource;
  /** Boekingsdatum waarop de standaardperiode is gekozen (null als onbekend). */
  bookingDate: string | null;
  /** Ingangsdatum van de standaardperiode die het percentage leverde; null bij onderdeel of profiel. */
  ratePeriodFrom: string | null;
  /** True als een latere standaardperiode geldt dan de eerste (het "nieuwe tarief"). */
  newRate: boolean;
  /** Commissie die we mislopen/verwachten op basis van de beste beschikbare grondslag. */
  commissionAtRisk: number;
  /** Commissie op basis van onze verkoopwaarde (null als er geen verkoopwaarde is). */
  salesCommission: number | null;
  /** Commissie op basis van de inkoopfactuur (null als er geen factuur is). */
  purchaseCommission: number | null;
  /** Voorgestelde grondslag: inkoop indien beschikbaar, anders verkoop. */
  defaultBasis: CommissionBasis;
  /** True als deze regel commissievrij is (partner, factuur of admin-archivering). */
  commissionExempt: boolean;
  /** Reden die de admin gaf bij het commissievrij markeren. */
  exemptReason: string | null;
  /** Moment van commissievrij markeren. */
  exemptAt: string | null;
  /** Factureerbaar (uitgevoerd) of nog verwacht. */
  readiness: ReconReadiness;
  invoiceNumber: string | null;
  invoiceDate: string | null;
  executionDate: string | null;
  commissionStatus: string | null;
  commissionBasis: string | null;
  /** Aantal dagen sinds uitvoering (missing) of registratie (unlinked). */
  ageDays: number | null;
  /**
   * Uitsplitsing van de commissie over kamer en extra's, elk met eigen btw-tarief
   * en percentage. Gevuld bij logies; leeg bij programma-onderdelen. Is dit gevuld,
   * dan is `commissionAtRisk`/`salesCommission` de som van deze componenten en is
   * `commissionPercentage` slechts het effectieve percentage om te tonen.
   */
  commissionComponents: LodgingCommissionComponent[] | null;
  /** True als niet alle componenten hetzelfde percentage hebben. */
  hasMixedRates: boolean;
  /** Logies: herkomst van de f&b-grondslag; null als er geen aparte f&b-grondslag is. */
  fbBaseSource: "purchase_invoice" | "manual" | null;
  /** De partner meldt: niet geleverd. */
  partnerDismissed?: boolean;
  /** Staat op een nog niet verstuurde commissiefactuur (concept of definitief). */
  inDraft?: boolean;
  /**
   * Inkoopfacturen die in `purchaseExclVat` meetellen, met per factuur het
   * bedrag dat voor déze regel geldt (bij verzamelfacturen het gealloceerde
   * deel). Hiermee is per factuur na te gaan of hij in de werklijst terugkomt.
   */
  purchaseInvoices?: ReconRowInvoice[];
  /**
   * De gast heeft de factuur rechtstreeks aan de partner betaald (alle
   * facturen in de grondslag staan op `billed_to = customer`, of de
   * logiesfactuur op de offerte). De commissie gaat gewoon over het
   * factuurbedrag ex btw; alleen betaalt het bureau deze factuur niet.
   */
  customerPaid: boolean;
}

/** Bijdrage van één inkoopfactuur aan een werklijstregel. */
export interface ReconRowInvoice {
  id: string;
  invoiceNumber: string | null;
  amountExclVat: number;
  /** Aan wie de factuur gericht was; `customer` = de gast betaalde rechtstreeks. */
  billedTo: "bureau" | "customer";
}

/** Is deze inkoopfactuur door de gast betaald in plaats van door het bureau? */
export function isCustomerBilledInvoice(inv: Pick<ReconInvoiceInput, "billed_to">): boolean {
  return inv.billed_to === "customer";
}


/** Voorgestelde grondslag voor een regel. */
export function defaultBasisForRow(row: {
  purchaseExclVat: number | null;
  commissionBasis?: string | null;
}): CommissionBasis {
  if (row.commissionBasis === "sales") return "sales";
  return row.purchaseExclVat !== null ? "purchase" : "sales";
}

/** Commissiebedrag voor een gekozen grondslag; valt terug op de andere grondslag als de gekozene ontbreekt. */
export function commissionForBasis(
  row: Pick<ReconRow, "salesCommission" | "purchaseCommission">,
  basis: CommissionBasis,
): number {
  const chosen = basis === "sales" ? row.salesCommission : row.purchaseCommission;
  if (chosen !== null && chosen !== undefined) return chosen;
  const fallback = basis === "sales" ? row.purchaseCommission : row.salesCommission;
  return fallback ?? 0;
}

/** Grondslagbedrag (ex btw) voor een gekozen grondslag. */
export function basisAmountForBasis(
  row: Pick<ReconRow, "salesExclVat" | "purchaseExclVat">,
  basis: CommissionBasis,
): number {
  const chosen = basis === "sales" ? row.salesExclVat : row.purchaseExclVat;
  if (chosen !== null && chosen !== undefined) return chosen;
  const fallback = basis === "sales" ? row.purchaseExclVat : row.salesExclVat;
  return fallback ?? 0;
}

/**
 * Statussen waarbij de commissie al is afgehandeld en de regel dus uit de werklijst mag.
 *
 * LET OP: `not_applicable` staat hier bewust NIET bij. Dat is de databasedefault van
 * `program_request_items.commission_status` en betekent "nog niet in de commissieflow
 * opgepakt", niet "commissievrij". Vrijstelling loopt via `commissionExempt`
 * (commissievrije partner of `commission_exempt` op de inkoopfactuur) of 0% commissie.
 */
export const COMMISSION_SETTLED_STATUSES = ["invoiced", "paid"];

/**
 * Itemstatussen waarbij het werk daadwerkelijk is uitgevoerd. Pas dan mag de regel
 * in "Te factureren" staan; daarvoor is het een verwachte commissie.
 */
export const EXECUTED_ITEM_STATUSES = ["executed", "invoiced", "completed"];

/** Projectafronding-statussen waarbij het project de facturatiefase in is. */
export const COMPLETED_PROJECT_STATUSES = [
  "ready_for_invoice",
  "partially_invoiced",
  "fully_invoiced",
  "completed",
];

/**
 * Is dit onderdeel/logies al uitgevoerd (en dus factureerbaar), of nog verwacht?
 *
 * Factureerbaar is een onderdeel als:
 *  - de status "uitgevoerd" is, of het project is afgerond;
 *  - het logies is en de vertrekdatum voorbij is (de afsluiting loopt niet
 *    automatisch voor logies);
 *  - de datum voorbij is én er een inkoopfactuur ligt: de partner heeft dan
 *    gefactureerd, dus het werk is geleverd.
 * Een verstreken datum zonder inkoopfactuur blijft "verwacht".
 */
export function readinessForItem(input: {
  status?: string | null;
  projectCompleted?: boolean | null;
  hasPurchaseInvoice?: boolean | null;
  itemType?: ReconItemType | null;
  /** yyyy-mm-dd; logies: vertrekdatum, anders de uitvoerdatum. */
  endDate?: string | null;
  now?: Date;
}): ReconReadiness {
  if (input.status && EXECUTED_ITEM_STATUSES.includes(input.status)) return "billable";
  if (input.projectCompleted) return "billable";
  const daysPast = daysSince(input.endDate ?? null, input.now);
  const datePassed = daysPast !== null && daysPast >= 1;
  if (datePassed && (input.itemType === "accommodation" || input.hasPurchaseInvoice)) {
    return "billable";
  }
  return "expected";
}

/** Regels die nog gefactureerd moeten worden: uitgevoerd, niet commissievrij en niet afgehandeld. */
export function isBillableRow(row: ReconRow): boolean {
  if (row.inDraft) return false;
  if (row.readiness !== "billable") return false;
  if (row.commissionExempt) return false;
  if (row.commissionStatus && COMMISSION_SETTLED_STATUSES.includes(row.commissionStatus)) return false;
  return row.commissionPercentage > 0;
}

/** Regels waarvoor we geen grondslag hebben: geen verkoopprijs en geen inkoopfactuur. */
export function isUnknownBaseRow(row: ReconRow): boolean {
  if (row.inDraft) return false;
  if (row.readiness !== "unknown_base") return false;
  if (row.commissionExempt) return false;
  if (row.commissionStatus && COMMISSION_SETTLED_STATUSES.includes(row.commissionStatus)) return false;
  return row.commissionPercentage > 0;
}

/** Regels die nog moeten plaatsvinden: verwachte commissie, nog niet factureerbaar. */
export function isExpectedRow(row: ReconRow): boolean {
  if (row.inDraft) return false;
  if (row.readiness !== "expected") return false;
  if (row.commissionExempt) return false;
  if (row.commissionStatus && COMMISSION_SETTLED_STATUSES.includes(row.commissionStatus)) return false;
  return row.commissionPercentage > 0;
}

/** Regels die op een nog niet verstuurde commissiefactuur staan. */
export function isInDraftRow(row: ReconRow): boolean {
  if (!row.inDraft) return false;
  if (row.commissionExempt) return false;
  if (row.commissionStatus && COMMISSION_SETTLED_STATUSES.includes(row.commissionStatus)) return false;
  return true;
}

/** Regels die de admin definitief buiten de commissieflow heeft gezet. */
export function isArchivedRow(row: ReconRow): boolean {
  return row.commissionExempt === true;
}



/** Partners waarvoor commissie principieel niet van toepassing is. */
export const COMMISSION_FREE_PARTNER_IDS = new Set<string>([
  "rederij",
  "bureau",
]);

const MS_PER_DAY = 24 * 60 * 60 * 1000;

const round2 = (value: number): number => Math.round(value * 100) / 100;

export function daysSince(dateStr: string | null | undefined, now: Date = new Date()): number | null {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return null;
  return Math.floor((now.getTime() - d.getTime()) / MS_PER_DAY);
}

export function toNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = typeof value === "number" ? value : parseFloat(String(value));
  return Number.isFinite(n) ? n : null;
}

/** Haalt de eerste datum uit selected_dates (jsonb array of string). */
export function firstSelectedDate(selectedDates: unknown): string | null {
  if (Array.isArray(selectedDates) && selectedDates.length > 0) {
    const first = selectedDates[0];
    return typeof first === "string" ? first : null;
  }
  if (typeof selectedDates === "string" && selectedDates) return selectedDates;
  return null;
}

export function exclVatFromIncl(inclVat: number, vatRate: number | null): number {
  const rate = vatRate === null || vatRate === undefined ? 21 : vatRate;
  return inclVat / (1 + rate / 100);
}

/** Binnen tolerantie? */
export function isWithinTolerance(
  sales: number,
  purchase: number,
  settings: ReconSettings = DEFAULT_RECON_SETTINGS,
): boolean {
  const diff = Math.abs(purchase - sales);
  if (diff <= settings.toleranceEur) return true;
  const base = Math.max(Math.abs(sales), 0.01);
  return (diff / base) * 100 <= settings.tolerancePct;
}

/** Is deze factuur op enige manier aan een programma-onderdeel of logies-offerte gekoppeld? */
/** Onderdelen die geen werklijstregel opleveren: bureau-regels en zelf geregeld werk. */
export function isRowlessItem(item: Pick<ReconItemInput, "block_type">): boolean {
  return item.block_type === "bureau" || item.block_type === "self_arranged";
}

/**
 * Hangt de factuur aan een onderdeel dat een regel oplevert? Koppelingen naar
 * onderdelen in `rowlessItemIds` tellen niet: die factuur moet als losse
 * (project)factuur terugkomen, anders verdwijnt hij uit de werklijst.
 */
export function invoiceIsLinked(
  invoice: ReconInvoiceInput,
  itemsByInvoiceNumber: Set<string>,
  rowlessItemIds: Set<string> = new Set(),
): boolean {
  if (invoice.item_id && !rowlessItemIds.has(invoice.item_id)) return true;
  if ((invoice.allocated_item_ids ?? []).some((id) => !rowlessItemIds.has(id))) return true;
  if (invoice.invoice_number && itemsByInvoiceNumber.has(invoiceKey(invoice.partner_id, invoice.invoice_number))) {
    return true;
  }
  return false;
}

/**
 * Per inkoopfactuur het bedrag (ex btw) dat in de werklijst terugkomt: de som
 * van de bijdragen aan regels met commissie (niet vrijgesteld, percentage > 0).
 * Een factuur die ontbreekt in de uitkomst telt nergens mee.
 */
export function worklistInvoiceCoverage(rows: ReconRow[]): Map<string, number> {
  const covered = new Map<string, number>();
  for (const row of rows) {
    if (row.commissionExempt || row.commissionPercentage <= 0) continue;
    for (const inv of row.purchaseInvoices ?? []) {
      // Een verzamelfactuur is per project opgesplitst in virtuele facturen
      // (`<id>::<request_id>`); de dekking hoort bij de echte factuur.
      const id = inv.id.split("::")[0];
      covered.set(id, (covered.get(id) ?? 0) + inv.amountExclVat);
    }
  }
  return covered;
}

/**
 * Per inkoopfactuur het bedrag ex btw dat bewust níet is doorbelast
 * (`charge_status = 'skipped'`, bv. toeristenbelasting). Dat deel hoort niet
 * in de commissiegrondslag en mag dus ook niet als "ontbreekt in de
 * werklijst" worden aangemerkt.
 */
export function skippedAmountByInvoice(
  lines: Pick<ReconInvoiceLineInput, "invoice_id" | "charge_status" | "amount_excl_vat">[],
): Map<string, number> {
  const skipped = new Map<string, number>();
  for (const line of lines) {
    if (line.charge_status !== "skipped") continue;
    skipped.set(line.invoice_id, (skipped.get(line.invoice_id) ?? 0) + (toNumber(line.amount_excl_vat) ?? 0));
  }
  return skipped;
}

export interface WorklistCoverageGap {
  invoiceId: string;
  invoiceNumber: string | null;
  partnerName: string;
  /** Factuurbedrag ex btw minus het bewust niet-doorbelaste deel. */
  expected: number;
  inWorklist: number;
  gap: number;
}

export interface WorklistCoverageResult {
  /** Som van wat per factuur in de werklijst had moeten terugkomen. */
  expected: number;
  /** Som van de gaten (kan negatief zijn bij overdekking). */
  missing: number;
  gaps: WorklistCoverageGap[];
}

/**
 * Vergelijkt per inkoopfactuur het verwachte bedrag met wat de werklijst
 * dekt. Het verwachte bedrag is het factuurbedrag ex btw zonder regels die
 * bewust niet zijn doorbelast (toeristenbelasting): die staan terecht buiten
 * de grondslag. Verschillen onder 5 cent zijn afronding.
 */
export function worklistCoverageGaps(input: {
  invoices: Array<Pick<ReconInvoiceInput, "id" | "partner_id" | "invoice_number" | "amount_excl_vat">>;
  covered: Map<string, number>;
  skippedByInvoice?: Map<string, number>;
  partnerName?: (partnerId: string | null) => string | undefined;
}): WorklistCoverageResult {
  const result: WorklistCoverageResult = { expected: 0, missing: 0, gaps: [] };
  for (const inv of input.invoices) {
    const amount = toNumber(inv.amount_excl_vat) ?? 0;
    const skipped = input.skippedByInvoice?.get(inv.id) ?? 0;
    const expected = round2(amount - skipped);
    const inWorklist = input.covered.get(inv.id) ?? 0;
    result.expected += expected;
    const gap = expected - inWorklist;
    if (Math.abs(gap) < 0.05) continue;
    result.missing += gap;
    result.gaps.push({
      invoiceId: inv.id,
      invoiceNumber: inv.invoice_number ?? null,
      partnerName: input.partnerName?.(inv.partner_id) ?? inv.partner_id ?? "onbekende partner",
      expected,
      inWorklist,
      gap,
    });
  }
  result.expected = round2(result.expected);
  result.missing = round2(result.missing);
  return result;
}

export function describeWorklistCoverageGap(gap: WorklistCoverageGap): string {
  const number = gap.invoiceNumber ?? "zonder nummer";
  if (gap.inWorklist === 0) {
    return `${number} (${gap.partnerName}, € ${gap.expected.toFixed(2)}, ontbreekt volledig)`;
  }
  if (gap.gap < 0) {
    return `${number} (${gap.partnerName}, € ${(-gap.gap).toFixed(2)} méér in werklijst dan € ${gap.expected.toFixed(2)})`;
  }
  return `${number} (${gap.partnerName}, € ${gap.gap.toFixed(2)} van € ${gap.expected.toFixed(2)} niet in werklijst)`;
}

export function invoiceKey(partnerId: string | null | undefined, invoiceNumber: string | null | undefined): string {
  return `${(partnerId ?? "").trim().toLowerCase()}::${(invoiceNumber ?? "").trim().toLowerCase()}`;
}

/** Eén regel van een verzamelfactuur, met het project waar hij bij hoort. */
export interface ReconInvoiceLineInput {
  invoice_id: string;
  request_id: string | null;
  item_id: string | null;
  charge_status: string;
  amount_excl_vat: number | null;
}

/**
 * Een verzamelfactuur (kop zonder project) uiteen in één virtuele factuur per
 * project van haar regels, zodat elk project zijn eigen losse-factuurregel in
 * de werklijst krijgt. Niet-doorbelaste regels (toeristenbelasting, intern)
 * vallen buiten de grondslag; de verdeling per onderdeel volgt uit de regels
 * met een bestemming. Facturen mét project blijven ongemoeid.
 */
export function splitCollectiveInvoices(
  invoices: ReconInvoiceInput[],
  lines: ReconInvoiceLineInput[],
): ReconInvoiceInput[] {
  const linesByInvoice = new Map<string, ReconInvoiceLineInput[]>();
  for (const line of lines) {
    const arr = linesByInvoice.get(line.invoice_id) ?? [];
    arr.push(line);
    linesByInvoice.set(line.invoice_id, arr);
  }

  const out: ReconInvoiceInput[] = [];
  for (const inv of invoices) {
    const invLines = inv.request_id ? [] : (linesByInvoice.get(inv.id) ?? []);
    const projectIds = [...new Set(invLines.map((l) => l.request_id).filter((id): id is string => !!id))];
    if (projectIds.length === 0) {
      out.push(inv);
      continue;
    }
    for (const requestId of projectIds) {
      const projectLines = invLines.filter((l) => l.request_id === requestId && l.charge_status !== "skipped");
      const amountExcl = projectLines.reduce((s, l) => s + (toNumber(l.amount_excl_vat) ?? 0), 0);
      const allocationAmounts: Record<string, number> = {};
      for (const l of projectLines) {
        if (!l.item_id || !(l.charge_status === "charged" || l.charge_status === "kept_quote")) continue;
        allocationAmounts[l.item_id] = (allocationAmounts[l.item_id] ?? 0) + (toNumber(l.amount_excl_vat) ?? 0);
      }
      const allocatedIds = Object.keys(allocationAmounts);
      out.push({
        ...inv,
        id: `${inv.id}::${requestId}`,
        request_id: requestId,
        item_id: null,
        amount_excl_vat: Math.round(amountExcl * 100) / 100,
        amount_incl_vat: null,
        allocated_item_ids: allocatedIds,
        allocation_amounts: allocatedIds.length > 0 ? allocationAmounts : null,
      });
    }
  }
  return out;
}

export interface BuildReconInput {
  items: ReconItemInput[];
  invoices: ReconInvoiceInput[];
  projects: ReconProjectInput[];
  partners: ReconPartnerInput[];
  settings?: ReconSettings;
  now?: Date;
}

/**
 * Bouwt één regel per programma-onderdeel dat commissie zou moeten opleveren,
 * plus één regel per inkoopfactuur die nergens aan gekoppeld is.
 */
export function buildReconciliationRows(input: BuildReconInput): ReconRow[] {
  const settings = input.settings ?? DEFAULT_RECON_SETTINGS;
  const now = input.now ?? new Date();
  const today = toDateOnly(now) ?? now.toISOString().slice(0, 10);
  const defaults = settings.commissionDefaults ?? [];
  const rateContext = (bookingDate: string | null): CommissionRateContext => ({ defaults, bookingDate, today });
  const isNewRate = (periodFrom: string | null): boolean =>
    periodFrom !== null && isLaterPeriod(defaults, { from: periodFrom, activity: 0, lodging: 0, fb: 0 });

  const partnerMap = new Map(input.partners.map((p) => [p.id, p]));
  const projectMap = new Map(input.projects.map((p) => [p.id, p]));

  // Onderdelen die nooit een regel opleveren: bureau-regels en zelf geregeld
  // werk. Een inkoopfactuur die alléén daaraan hangt (op maat ingevoerde
  // kosten waar de partner toch voor factureert) mag niet als "gekoppeld"
  // verdwijnen: hij valt terug op de projectregel in stap 2, net als een
  // factuur zonder onderdeel. Zo viel € 9.071 aan Stortemelk- en
  // Bagagevervoer-facturen stil uit de werklijst.
  const rowlessItemIds = new Set<string>(
    input.items.filter((i) => isRowlessItem(i)).map((i) => i.id),
  );

  // Index: alle factuurnummers die aan een item hangen (voor koppelingsdetectie).
  const linkedInvoiceNumbers = new Set<string>();
  for (const item of input.items) {
    if (item.invoiced_number && !rowlessItemIds.has(item.id)) {
      linkedInvoiceNumbers.add(invoiceKey(item.provider_id, item.invoiced_number));
    }
  }
  const isLinked = (inv: ReconInvoiceInput) => invoiceIsLinked(inv, linkedInvoiceNumbers, rowlessItemIds);

  // Index: facturen per item (via item_id, allocaties of factuurnummer).
  // Per koppeling bewaren we het bedrag dat voor díT item meetelt: bij
  // verzamelfacturen met allocaties is dat het gealloceerde deelbedrag.
  const invoicesByItem = new Map<string, { inv: ReconInvoiceInput; amount: number | null }[]>();
  const amountForItem = (itemId: string, inv: ReconInvoiceInput): number | null => {
    const allocs = inv.allocation_amounts;
    if (allocs && Object.keys(allocs).length > 0) {
      const allocAmount = allocs[itemId];
      return allocAmount === undefined ? 0 : toNumber(allocAmount);
    }
    return toNumber(inv.amount_excl_vat);
  };
  const pushInvoice = (itemId: string, inv: ReconInvoiceInput) => {
    const arr = invoicesByItem.get(itemId) ?? [];
    if (!arr.some((e) => e.inv.id === inv.id)) arr.push({ inv, amount: amountForItem(itemId, inv) });
    invoicesByItem.set(itemId, arr);
  };

  for (const inv of input.invoices) {
    if (inv.item_id) pushInvoice(inv.item_id, inv);
    for (const allocId of inv.allocated_item_ids ?? []) pushInvoice(allocId, inv);
  }
  for (const item of input.items) {
    if (!item.invoiced_number) continue;
    const key = invoiceKey(item.provider_id, item.invoiced_number);
    for (const inv of input.invoices) {
      if (invoiceKey(inv.partner_id, inv.invoice_number) === key) pushInvoice(item.id, inv);
    }
  }

  const rows: ReconRow[] = [];

  // Een inkoopfactuur die alleen aan een project hangt (op maat gefactureerd,
  // bv. vanuit overige kosten) is voldoende om commissie over te rekenen. De
  // onderdelen van dezelfde partner in dat project zonder eigen factuur zijn
  // dan gedekt en mogen niet óók als "factuur ontbreekt" meetellen.
  const projectLevelInvoiceKeys = new Set<string>();
  for (const inv of input.invoices) {
    if (!inv.request_id || inv.commission_exempt === true) continue;
    if (isLinked(inv)) continue;
    projectLevelInvoiceKeys.add(`${inv.partner_id ?? ""}::${inv.request_id}`);
  }

  // ── 1. Regels vanuit de verkoopkant (programma-onderdelen) ──────────────
  for (const item of input.items) {
    const partnerId = item.provider_id ?? "";
    if (!partnerId) continue;
    if (rowlessItemIds.has(item.id)) continue;
    if (
      item.request_id &&
      !item.invoiced_number &&
      !invoicesByItem.has(item.id) &&
      projectLevelInvoiceKeys.has(`${partnerId}::${item.request_id}`)
    ) {
      continue;
    }

    const partner = partnerMap.get(partnerId);
    const project = item.request_id ? projectMap.get(item.request_id) : undefined;
    const quoted = toNumber(item.quoted_price);
    const salesExcl = quoted === null ? null : exclVatFromIncl(quoted, toNumber(item.vat_rate));
    // Logies valt terug op het logiespercentage van de partner, niet op het
    // activiteitenpercentage. Beide staan in `partners`; eerder werd alleen het
    // activiteitenpercentage geraadpleegd.
    const components = item.commission_components ?? null;
    const hasComponents = !!components && components.length > 0;
    const componentCommission = hasComponents
      ? round2(components!.reduce((sum, c) => sum + c.commissionAmount, 0))
      : null;
    const componentBase = hasComponents
      ? round2(components!.reduce((sum, c) => sum + c.baseExclVat, 0))
      : null;

    // Bij logies met componenten is het rijpercentage alleen ter weergave: het is
    // het percentage dat de som van de componenten oplevert over de som van de
    // grondslagen. Reken ermee via `salesCommission`, niet via dit getal.
    const bookingDate = toDateOnly(item.booking_date ?? null) ?? toDateOnly(project?.booking_date ?? null);
    const eigenPct = toNumber(item.commission_percentage);
    const resolved = eigenPct === null && !hasComponents
      ? resolveCommissionRate(partner, item.item_type === "accommodation" ? "lodging" : "activity", rateContext(bookingDate))
      : null;
    const commissionPct = hasComponents
      ? (componentBase === 0 ? 0 : round2((componentCommission! / componentBase!) * 100))
      : (eigenPct ?? resolved!.rate);
    // Herkomst: bij logies met componenten heeft de dataloader die al bepaald.
    const rateSource: ReconRateSource = hasComponents
      ? (item.rate_source ?? (eigenPct !== null ? "item" : "profile"))
      : (eigenPct !== null ? "item" : resolved!.source);
    const ratePeriodFrom = hasComponents
      ? (item.rate_period_from ?? null)
      : (resolved?.period?.from ?? null);

    const activeInvoices = (invoicesByItem.get(item.id) ?? []).filter((e) => e.inv.commission_exempt !== true);
    const purchaseExcl = activeInvoices.length > 0
      ? activeInvoices.reduce((sum, e) => sum + (e.amount ?? 0), 0)
      : (toNumber(item.invoiced_amount) !== null && item.invoiced_number ? toNumber(item.invoiced_amount) : null);

    // Logies waarvan de eindfactuur al 1-op-1 op de offerte staat: de offerte ís
    // de factuur, mét de juiste tarieven per component en zónder de
    // toeristenbelasting die er bewust uit is gelaten. Het ruwe factuurbedrag
    // gebruiken zou die belasting weer meetellen én de percentages platslaan.
    const invoiceApplied = item.purchase_invoice_applied === true;
    const salesBase = componentBase ?? salesExcl;

    const executionDate = item.execution_date ?? firstSelectedDate(project?.selected_dates);

    const archived = item.commission_exempt === true;

    let status: ReconStatus;
    if (archived || COMMISSION_FREE_PARTNER_IDS.has(partnerId) || commissionPct <= 0) {
      status = "exempt";
    } else if (purchaseExcl === null) {
      status = "missing_invoice";
    } else if (invoiceApplied) {
      // De offerte is overschreven mét deze factuur; een afwijking is per definitie
      // uitgesloten. Het verschil dat overblijft is de toeristenbelasting.
      status = "match";
    } else if (salesBase === null || isWithinTolerance(salesBase, purchaseExcl, settings)) {
      status = "match";
    } else {
      status = "deviation";
    }

    const basisAmount = purchaseExcl ?? salesBase ?? 0;
    // Per component rekenen kan alleen over onze eigen offerteregels. Ligt er een
    // inkoopfactuur die niet op de offerte is toegepast, dan telt die als grondslag.
    const useComponentsForRisk = hasComponents && (purchaseExcl === null || invoiceApplied);
    const exemptItem = status === "exempt";
    // Is de factuur al op de offerte toegepast, dan is de verkoopkant de
    // authoritatieve grondslag — niet het ruwe factuurbedrag.
    const commissionBasis = invoiceApplied ? "sales" : (item.commission_basis ?? "purchase");
    const projectCompleted = Boolean(
      project?.completed_at ||
        (project?.completion_status &&
          COMPLETED_PROJECT_STATUSES.includes(project.completion_status)),
    );
    // De gast betaalde rechtstreeks: alle facturen in de grondslag zijn aan
    // de gast gericht, of (logies zonder gekoppelde inkoopfactuur) de
    // eindfactuur op de offerte is dat. De grondslag blijft hetzelfde.
    const customerPaid = activeInvoices.length > 0
      ? activeInvoices.every((e) => isCustomerBilledInvoice(e.inv))
      : purchaseExcl !== null && item.invoice_billed_to === "customer";
    const hasBase = salesBase !== null || purchaseExcl !== null;
    const readiness = !hasBase && !exemptItem
      ? "unknown_base"
      : readinessForItem({
        status: item.status,
        projectCompleted,
        hasPurchaseInvoice: purchaseExcl !== null,
        itemType: item.item_type ?? "activity",
        endDate: item.execution_end_date ?? executionDate,
        now,
      });


    rows.push({
      key: `item:${item.id}`,
      status,
      partnerId,
      partnerName: partner?.name ?? partnerId,
      projectId: item.request_id,
      programRequestId: item.item_type === "accommodation"
        ? (project?.program_request_id ?? null)
        : item.request_id,
      projectReference: project?.reference_number ?? null,
      projectLabel: project?.customer_company || project?.customer_name || null,
      customerName: project?.customer_name ?? null,

      itemId: item.id,
      invoiceId: activeInvoices[0]?.inv.id ?? null,
      itemType: item.item_type ?? "activity",
      label: item.block_name ?? "Onbekend onderdeel",
      salesExclVat: salesBase,
      purchaseExclVat: purchaseExcl,
      differenceExclVat: salesBase !== null && purchaseExcl !== null ? purchaseExcl - salesBase : null,
      commissionPercentage: commissionPct,
      rateSource,
      bookingDate,
      ratePeriodFrom,
      newRate: isNewRate(ratePeriodFrom),
      commissionAtRisk: exemptItem
        ? 0
        : (useComponentsForRisk ? componentCommission! : basisAmount * (commissionPct / 100)),
      // Bij logies met componenten is de som van de componenten de verkoopcommissie:
      // elk component tegen zijn eigen tarief en percentage.
      salesCommission: exemptItem
        ? 0
        : componentCommission ?? (salesExcl === null ? null : salesExcl * (commissionPct / 100)),

      purchaseCommission: exemptItem || purchaseExcl === null
        ? (exemptItem ? 0 : null)
        : purchaseExcl * (commissionPct / 100),
      defaultBasis: defaultBasisForRow({ purchaseExclVat: purchaseExcl, commissionBasis }),
      commissionExempt: exemptItem,
      exemptReason: item.commission_exempt_reason ?? null,
      exemptAt: item.commission_exempt_at ?? null,
      readiness,
      invoiceNumber: activeInvoices[0]?.inv.invoice_number ?? item.invoiced_number,
      invoiceDate: activeInvoices[0]?.inv.invoice_date ?? null,

      executionDate,
      commissionStatus: item.commission_status,
      commissionBasis,
      ageDays: daysSince(executionDate, now),
      commissionComponents: components,
      hasMixedRates: components
        ? new Set(components.map((c) => c.commissionPct)).size > 1
        : false,
      fbBaseSource: item.fb_base_source ?? null,
      partnerDismissed: item.partner_dismissed === true,
      inDraft: item.in_commission_draft === true,
      purchaseInvoices: activeInvoices.map((e) => ({
        id: e.inv.id,
        invoiceNumber: e.inv.invoice_number,
        amountExclVat: e.amount ?? 0,
        billedTo: isCustomerBilledInvoice(e.inv) ? "customer" : "bureau",
      })),
      customerPaid,
    });
  }

  // ── 2. Regels vanuit de inkoopkant (facturen zonder koppeling) ──────────
  // Sinds het werkblad Doorbelasten kan een factuur deels aan onderdelen
  // hangen en deels aan kostenposten (bureau-regels, dus "rowless"). Dat
  // kostenpostdeel heeft wél allocaties maar levert hierboven geen regel op;
  // het komt hier terug als restregel, zodat de commissie erover niet stil
  // verdwijnt. Niet-doorbelaste regels (toeristenbelasting) hebben géén
  // allocatie en blijven buiten de grondslag, zoals de huisregel wil.
  const rowlessAllocatedExcl = (inv: ReconInvoiceInput): number => {
    const allocs = inv.allocation_amounts;
    if (!allocs) return 0;
    let sum = 0;
    for (const [itemId, amount] of Object.entries(allocs)) {
      if (rowlessItemIds.has(itemId)) sum += toNumber(amount) ?? 0;
    }
    return sum;
  };
  const allocatedExcl = (inv: ReconInvoiceInput): number | null => {
    const allocs = inv.allocation_amounts;
    if (!allocs || Object.keys(allocs).length === 0) return null;
    return Object.values(allocs).reduce((s, a) => s + (toNumber(a) ?? 0), 0);
  };

  for (const inv of input.invoices) {
    const linked = isLinked(inv);
    const remainder = linked ? rowlessAllocatedExcl(inv) : 0;
    if (linked && remainder <= 0.005) continue;

    const partnerId = inv.partner_id ?? "";
    const partner = partnerMap.get(partnerId);
    const project = inv.request_id ? projectMap.get(inv.request_id) : undefined;
    // Een verdeelde factuur telt alleen wat verdeeld is (niet-doorbelaste
    // regels vallen buiten de grondslag); een factuur zonder verdeling telt
    // het hele bedrag, zoals voorheen.
    const purchaseExcl = linked ? remainder : (allocatedExcl(inv) ?? toNumber(inv.amount_excl_vat));
    // Een losse inkoopfactuur hangt aan geen onderdeel, dus geldt het
    // activiteitenpercentage van de partner. Peildatum: de boekingsdatum van
    // het project, anders de factuurdatum.
    const invoiceBookingDate = toDateOnly(project?.booking_date ?? null) ?? toDateOnly(inv.invoice_date ?? null);
    const invoiceRate = resolveCommissionRate(partner, "activity", rateContext(invoiceBookingDate));
    const commissionPct = invoiceRate.rate;
    const exempt = inv.commission_exempt === true || COMMISSION_FREE_PARTNER_IDS.has(partnerId);
    const purchaseCommission = exempt ? 0 : (purchaseExcl ?? 0) * (commissionPct / 100);

    rows.push({
      key: linked ? `invoice:${inv.id}:rest` : `invoice:${inv.id}`,
      // Aan een project gekoppeld is genoeg; alleen een factuur zonder project
      // én zonder onderdeel blijft "niet gekoppeld".
      status: exempt ? "exempt" : inv.request_id ? "match" : "unlinked_invoice",
      partnerId,
      partnerName: partner?.name ?? partnerId,
      projectId: inv.request_id,
      programRequestId: inv.request_id,
      projectReference: project?.reference_number ?? null,
      projectLabel: project?.customer_company || project?.customer_name || null,
      customerName: project?.customer_name ?? null,

      itemId: null,
      invoiceId: inv.id,
      itemType: "purchase_invoice",
      label: linked
        ? `Inkoopfactuur ${inv.invoice_number ?? "zonder nummer"} (overige kosten)`
        : `Inkoopfactuur ${inv.invoice_number ?? "zonder nummer"}`,
      salesExclVat: null,
      purchaseExclVat: purchaseExcl,
      differenceExclVat: null,
      commissionPercentage: commissionPct,
      rateSource: invoiceRate.source,
      bookingDate: invoiceBookingDate,
      ratePeriodFrom: invoiceRate.period?.from ?? null,
      newRate: isNewRate(invoiceRate.period?.from ?? null),
      commissionAtRisk: exempt ? 0 : (purchaseExcl ?? 0) * (commissionPct / 100),
      salesCommission: null,
      purchaseCommission,
      defaultBasis: "purchase",
      commissionExempt: exempt,
      exemptReason: inv.commission_exempt_reason ?? null,
      exemptAt: inv.commission_exempt_at ?? null,
      // Losse inkoopfacturen zijn per definitie geleverd werk: altijd factureerbaar.
      readiness: "billable",
      invoiceNumber: inv.invoice_number,
      invoiceDate: inv.invoice_date,

      executionDate: null,
      commissionStatus: inv.commission_invoiced_at ? "invoiced" : null,
      commissionBasis: null,
      ageDays: daysSince(inv.invoice_date ?? inv.created_at ?? null, now),
      commissionComponents: null,
      hasMixedRates: false,
      fbBaseSource: null,
      inDraft: inv.in_commission_draft === true,
      purchaseInvoices: [{
        id: inv.id,
        invoiceNumber: inv.invoice_number,
        amountExclVat: purchaseExcl ?? 0,
        billedTo: isCustomerBilledInvoice(inv) ? "customer" : "bureau",
      }],
      customerPaid: isCustomerBilledInvoice(inv),
    });
  }


  return rows;
}

export interface ReconSummary {
  total: number;
  missingInvoice: number;
  unlinkedInvoice: number;
  deviation: number;
  match: number;
  exempt: number;
  /** Som van commissie die nu buiten beeld valt (missing + unlinked). */
  commissionAtRisk: number;
  /** Aantal regels dat aandacht vraagt. */
  openCount: number;
}

export function summarizeReconciliation(rows: ReconRow[]): ReconSummary {
  const summary: ReconSummary = {
    total: rows.length,
    missingInvoice: 0,
    unlinkedInvoice: 0,
    deviation: 0,
    match: 0,
    exempt: 0,
    commissionAtRisk: 0,
    openCount: 0,
  };

  for (const row of rows) {
    switch (row.status) {
      case "missing_invoice":
        summary.missingInvoice++;
        summary.commissionAtRisk += row.commissionAtRisk;
        break;
      case "unlinked_invoice":
        summary.unlinkedInvoice++;
        summary.commissionAtRisk += row.commissionAtRisk;
        break;
      case "deviation":
        summary.deviation++;
        break;
      case "match":
        summary.match++;
        break;
      case "exempt":
        summary.exempt++;
        break;
    }
  }

  summary.openCount = summary.missingInvoice + summary.unlinkedInvoice + summary.deviation;
  return summary;
}

export const RECON_STATUS_LABELS: Record<ReconStatus, string> = {
  missing_invoice: "Inkoopfactuur ontbreekt",
  unlinked_invoice: "Factuur niet gekoppeld",
  deviation: "Afwijking",
  match: "Match",
  exempt: "Commissievrij",
};
