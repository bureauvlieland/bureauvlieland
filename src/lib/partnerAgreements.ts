/**
 * Partnerafspraken met akkoord in het portaal
 * (docs/plan-bruiloftsdoorverwijzingen.md → Partnerafspraken).
 *
 * Een afspraak heeft een vaste sleutel en versies; alleen de laatste
 * gepubliceerde versie per sleutel telt. Een partner is "akkoord" als hij die
 * versie heeft geaccepteerd, "verouderd" als hij een eerdere versie
 * accepteerde, en anders "open".
 */
import { differenceInCalendarDays, parseISO } from "date-fns";

export type AgreementStatus = "draft" | "published" | "withdrawn";
export type AgreementAppliesTo = "all" | "wedding_referral_partners" | "accommodation_partners" | "activity_partners";
export type AgreementState = "accepted" | "outdated" | "open";

export const AGREEMENT_STATUS_LABEL: Record<AgreementStatus, string> = {
  draft: "Concept",
  published: "Gepubliceerd",
  withdrawn: "Ingetrokken",
};

export const APPLIES_TO_LABEL: Record<AgreementAppliesTo, string> = {
  all: "Alle actieve partners",
  wedding_referral_partners: "Partners die bruiloftsdoorverwijzingen ontvangen",
  accommodation_partners: "Logiespartners",
  activity_partners: "Activiteitenpartners",
};

export const AGREEMENT_STATE_LABEL: Record<AgreementState, string> = {
  accepted: "Akkoord",
  outdated: "Eerdere versie akkoord",
  open: "Wacht op akkoord",
};

/** Sleutel van de doorverwijsregeling bruiloften; het doorverwijsdialoog controleert hierop. */
export const WEDDING_REFERRAL_AGREEMENT_KEY = "wedding_referral";

export interface AgreementLike {
  id: string;
  key: string;
  version: number;
  title: string;
  status: string;
  applies_to: string;
  effective_from: string;
  published_at: string | null;
}

export interface AcceptanceLike {
  agreement_id: string;
  partner_id: string;
  version: number;
  accepted_at: string;
}

export interface AgreementPartnerLike {
  id: string;
  name: string;
  is_active: boolean;
  receives_wedding_referrals: boolean;
  /** `activity_provider`, `accommodation` of `both`; leeg telt als activiteitenaanbieder (de databasedefault). */
  partner_type?: string | null;
}

/** Is de partner een logiespartner? `both` telt mee. */
export function isAccommodationPartner(partner: Pick<AgreementPartnerLike, "partner_type">): boolean {
  const t = partner.partner_type ?? "activity_provider";
  return t === "accommodation" || t === "both";
}

/** Is de partner een activiteitenaanbieder? `both` telt mee. */
export function isActivityPartner(partner: Pick<AgreementPartnerLike, "partner_type">): boolean {
  const t = partner.partner_type ?? "activity_provider";
  return t === "activity_provider" || t === "both";
}

/**
 * Geldt een afspraak voor deze partner? Inactieve partners tellen nergens mee.
 * Dezelfde regel staat in de database als `partner_agreement_applies()`.
 */
export function appliesToPartner(agreement: Pick<AgreementLike, "applies_to">, partner: AgreementPartnerLike): boolean {
  if (!partner.is_active) return false;
  switch (agreement.applies_to) {
    case "wedding_referral_partners":
      return partner.receives_wedding_referrals;
    case "accommodation_partners":
      return isAccommodationPartner(partner);
    case "activity_partners":
      return isActivityPartner(partner);
    default:
      return true;
  }
}

/** Per sleutel de laatste gepubliceerde versie. */
export function currentAgreements<T extends AgreementLike>(agreements: T[]): T[] {
  const perKey = new Map<string, T>();
  for (const a of agreements) {
    if (a.status !== "published") continue;
    const huidig = perKey.get(a.key);
    if (!huidig || a.version > huidig.version) perKey.set(a.key, a);
  }
  return [...perKey.values()].sort((a, b) => a.title.localeCompare(b.title, "nl"));
}

/**
 * Sleutel zoals de admin hem intypt, genormaliseerd: kleine letters, cijfers,
 * laag of liggend streepje (bijv. `wedding_referral`, `commissie-logies`).
 * Een sleutel moet na normalisatie gelijk blijven aan wat er in de database
 * staat, anders komt "Nieuwe versie" onder een andere sleutel terecht.
 */
export function normalizeAgreementKey(input: string): string {
  return input.toLowerCase().replace(/[^a-z0-9_-]+/g, "_").replace(/^[_-]+|[_-]+$/g, "").slice(0, 60);
}

/** Het volgende versienummer voor een sleutel. */
export function nextVersion(agreements: Pick<AgreementLike, "key" | "version">[], key: string): number {
  return agreements.filter((a) => a.key === key).reduce((max, a) => Math.max(max, a.version), 0) + 1;
}

export interface PartnerAgreementState<A extends AgreementLike = AgreementLike, C extends AcceptanceLike = AcceptanceLike> {
  agreement: A;
  state: AgreementState;
  /** Akkoord op precies deze versie. */
  acceptance: C | null;
  /** Laatste akkoord op een eerdere versie van dezelfde afspraak. */
  previous: C | null;
}

/** Stand van één (huidige) afspraak voor één partner. */
export function partnerAgreementState<A extends AgreementLike, C extends AcceptanceLike>(
  agreement: A,
  allAgreements: AgreementLike[],
  acceptances: C[],
  partnerId: string,
): PartnerAgreementState<A, C> {
  const eigen = acceptances.filter((c) => c.partner_id === partnerId);
  const acceptance = eigen.find((c) => c.agreement_id === agreement.id) ?? null;
  if (acceptance) return { agreement, state: "accepted", acceptance, previous: null };
  const eerdereIds = new Set(allAgreements.filter((a) => a.key === agreement.key && a.version < agreement.version).map((a) => a.id));
  const previous = eigen
    .filter((c) => eerdereIds.has(c.agreement_id))
    .sort((a, b) => b.version - a.version)[0] ?? null;
  return { agreement, state: previous ? "outdated" : "open", acceptance: null, previous };
}

/** Wat een partner in het portaal te zien krijgt: de huidige afspraken die voor hem gelden, met zijn stand. */
export function agreementsForPartner<A extends AgreementLike, C extends AcceptanceLike>(
  agreements: A[],
  acceptances: C[],
  partner: AgreementPartnerLike,
): PartnerAgreementState<A, C>[] {
  return currentAgreements(agreements)
    .filter((a) => appliesToPartner(a, partner))
    .map((a) => partnerAgreementState(a, agreements, acceptances, partner.id));
}

/** De afspraken waar de partner nog akkoord op moet geven (nieuw of nieuwe versie). */
export function openAgreementsForPartner<A extends AgreementLike, C extends AcceptanceLike>(
  agreements: A[],
  acceptances: C[],
  partner: AgreementPartnerLike,
): PartnerAgreementState<A, C>[] {
  return agreementsForPartner(agreements, acceptances, partner).filter((s) => s.state !== "accepted");
}

export interface AcceptanceMatrixRow<A extends AgreementLike = AgreementLike, C extends AcceptanceLike = AcceptanceLike> {
  agreement: A;
  partners: Array<{ partner: AgreementPartnerLike } & Pick<PartnerAgreementState<A, C>, "state" | "acceptance" | "previous">>;
  accepted: number;
  open: number;
}

/** Voor de admin: per huidige afspraak de stand van elke partner waarvoor hij geldt. */
export function acceptanceMatrix<A extends AgreementLike, C extends AcceptanceLike>(
  agreements: A[],
  acceptances: C[],
  partners: AgreementPartnerLike[],
): AcceptanceMatrixRow<A, C>[] {
  return currentAgreements(agreements).map((agreement) => {
    const rows = partners
      .filter((p) => appliesToPartner(agreement, p))
      .sort((a, b) => a.name.localeCompare(b.name, "nl"))
      .map((partner) => {
        const s = partnerAgreementState(agreement, agreements, acceptances, partner.id);
        return { partner, state: s.state, acceptance: s.acceptance, previous: s.previous };
      });
    return {
      agreement,
      partners: rows,
      accepted: rows.filter((r) => r.state === "accepted").length,
      open: rows.filter((r) => r.state !== "accepted").length,
    };
  });
}

/**
 * Mag de partner het portaal gebruiken? Zolang een gepubliceerde afspraak
 * wacht op akkoord (nieuw of nieuwe versie), ziet de partner alleen de pagina
 * Afspraken. Een beheerder kan dat per partner uitstellen tot en met een
 * datum (`agreements_deferred_until`); een beheerder die meekijkt wordt nooit
 * geblokkeerd. `today` als `JJJJ-MM-DD`.
 */
export function agreementGate<A extends AgreementLike, C extends AcceptanceLike>(
  agreements: A[],
  acceptances: C[],
  partner: AgreementPartnerLike & { agreements_deferred_until?: string | null },
  today: string,
  opts: { isImpersonating?: boolean } = {},
): { blocked: boolean; open: PartnerAgreementState<A, C>[]; deferredUntil: string | null } {
  const open = openAgreementsForPartner(agreements, acceptances, partner);
  const deferredUntil = partner.agreements_deferred_until ?? null;
  const uitgesteld = deferredUntil !== null && deferredUntil >= today;
  return { blocked: open.length > 0 && !uitgesteld && !opts.isImpersonating, open, deferredUntil };
}

/** Paden in het portaal die ook zonder akkoord bereikbaar blijven. */
export function agreementGateAllows(pathname: string): boolean {
  return pathname === "/partner/afspraken" || pathname === "/partner/login" || pathname === "/partner/reset-password";
}

/** Dagen dat een gepubliceerde afspraak open staat, gerekend vanaf publicatie (of ingangsdatum als die later is). */
export function daysOpen(agreement: Pick<AgreementLike, "published_at" | "effective_from">, today: string): number {
  const start = agreement.published_at ? agreement.published_at.slice(0, 10) : agreement.effective_from;
  const vanaf = start > agreement.effective_from ? start : agreement.effective_from;
  return Math.max(0, differenceInCalendarDays(parseISO(today), parseISO(vanaf)));
}

/** Heeft de partner de huidige doorverwijsregeling bruiloften geaccepteerd? Null als er geen gepubliceerde regeling is. */
export function weddingAgreementAccepted(
  agreements: AgreementLike[],
  acceptances: AcceptanceLike[],
  partner: AgreementPartnerLike,
): { agreement: AgreementLike; state: AgreementState } | null {
  const huidig = currentAgreements(agreements).find((a) => a.key === WEDDING_REFERRAL_AGREEMENT_KEY);
  if (!huidig || !appliesToPartner(huidig, partner)) return null;
  return { agreement: huidig, state: partnerAgreementState(huidig, agreements, acceptances, partner.id).state };
}

// ── Publicatiemail ───────────────────────────────────────────────────────

/** E-mailtype in `email_log` van de mail die partners krijgen als een afspraak wordt gepubliceerd. */
export const AGREEMENT_PUBLISHED_EMAIL_TYPE = "partner_agreement_published";
export const AGREEMENT_REMINDER_EMAIL_TYPE = "partner_agreement_reminder";

export interface AgreementMailLogLike {
  /** email_type uit email_log; ontbreekt die, dan telt de regel als publicatiemail. */
  email_type?: string | null;
  status: string;
  related_partner_id: string | null;
  sent_at: string | null;
  metadata: unknown;
}

export interface AgreementMailSummary {
  /** Partners die de mail hebben gekregen (verstuurd, afgeleverd, geopend of geklikt). */
  sent: number;
  /** Partners waarvoor elke poging mislukte. */
  failed: number;
  /** Partners die een herinnering kregen omdat hun akkoord uitbleef. */
  reminded: number;
  /** Laatste moment van versturen, of null. */
  lastSentAt: string | null;
}

const GELUKT = new Set(["sent", "delivered", "opened", "clicked"]);

function agreementIdOf(entry: AgreementMailLogLike): string | null {
  const m = entry.metadata;
  if (m && typeof m === "object" && "agreement_id" in m) {
    const id = (m as { agreement_id?: unknown }).agreement_id;
    return typeof id === "string" ? id : null;
  }
  return null;
}

/**
 * Per afspraak hoeveel partners de publicatiemail kregen. Eén partner telt
 * één keer, ook als hij meer mails kreeg; een mislukte poging telt alleen als
 * er geen geslaagde is.
 */
export function agreementMailSummaries(entries: AgreementMailLogLike[]): Map<string, AgreementMailSummary> {
  const perAfspraak = new Map<string, { ok: Set<string>; mislukt: Set<string>; herinnerd: Set<string>; laatste: string | null }>();
  for (const e of entries) {
    const id = agreementIdOf(e);
    if (!id) continue;
    const bucket = perAfspraak.get(id) ?? { ok: new Set<string>(), mislukt: new Set<string>(), herinnerd: new Set<string>(), laatste: null };
    const partner = e.related_partner_id ?? "";
    if (e.email_type === AGREEMENT_REMINDER_EMAIL_TYPE) {
      if (GELUKT.has(e.status)) bucket.herinnerd.add(partner);
    } else if (GELUKT.has(e.status)) {
      bucket.ok.add(partner);
      if (e.sent_at && (!bucket.laatste || e.sent_at > bucket.laatste)) bucket.laatste = e.sent_at;
    } else {
      bucket.mislukt.add(partner);
    }
    perAfspraak.set(id, bucket);
  }
  const out = new Map<string, AgreementMailSummary>();
  for (const [id, b] of perAfspraak) {
    const failed = [...b.mislukt].filter((p) => !b.ok.has(p)).length;
    out.set(id, { sent: b.ok.size, failed, reminded: b.herinnerd.size, lastSentAt: b.laatste });
  }
  return out;
}

// ── Commissiepercentages in een afspraak (fase 4) ────────────────────────────

export type CommissionTermKind = "activity" | "lodging" | "fb";

/** Percentages die een afspraak draagt; een ontbrekende soort werkt niet door. */
export type CommissionTerms = Partial<Record<CommissionTermKind, number>>;

export const COMMISSION_TERM_LABEL: Record<CommissionTermKind, string> = {
  activity: "Activiteiten",
  lodging: "Logies",
  fb: "F&b",
};

export const COMMISSION_TERM_KINDS: CommissionTermKind[] = ["activity", "lodging", "fb"];

/** Een sleutel die met `commissie` begint draagt percentages; de sheet toont dan de velden. */
export function isCommissionAgreementKey(key: string): boolean {
  return normalizeAgreementKey(key).startsWith("commissie");
}

/** Leest `commission_terms`; ongeldige of lege waarden vallen weg, niets over = null. */
export function parseCommissionTerms(raw: unknown): CommissionTerms | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const out: CommissionTerms = {};
  for (const kind of COMMISSION_TERM_KINDS) {
    const v = (raw as Record<string, unknown>)[kind];
    const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN;
    if (Number.isFinite(n) && n >= 0 && n <= 100) out[kind] = n;
  }
  return Object.keys(out).length > 0 ? out : null;
}

/** "activiteiten 20%, logies 15%, f&b 8%" */
export function commissionTermsSummary(terms: CommissionTerms | null | undefined): string {
  if (!terms) return "";
  return COMMISSION_TERM_KINDS.filter((k) => terms[k] != null)
    .map((k) => `${COMMISSION_TERM_LABEL[k].toLowerCase()} ${terms[k]}%`)
    .join(", ");
}

export interface CommissionProfileLike {
  commission_percentage?: number | null;
  accommodation_commission_percentage?: number | null;
  extras_commission_percentage?: number | null;
  fb_commission_percentage?: number | null;
  /** Normtarief activiteiten volgens de bijlage voor deze partner (bv. 15 voor bootvervoer); leeg = het algemene percentage. */
  standard_commission_percentage?: number | null;
}

export interface AgreedCommissionPartnerLike extends CommissionProfileLike {
  agreed_commission_terms?: unknown;
  agreed_commission_at?: string | null;
  agreed_commission_agreement_id?: string | null;
}

export type AgreedCommissionStatus = "match" | "deviates" | "default";

export interface AgreedCommissionLine {
  kind: CommissionTermKind;
  label: string;
  /** Het normtarief: het partnerspecifieke normtarief voor activiteiten, anders het percentage uit de afspraak. */
  agreed: number;
  /** Het gevulde profielveld; null = het profiel volgt de standaard. */
  profile: number | null;
  /** Wat de partner betaalt: het profiel, of anders de standaard. */
  paid: number | null;
  status: AgreedCommissionStatus;
}

/**
 * Het gevulde profielveld voor deze soort; dezelfde terugval als
 * `commissionRates.ts`: f&b valt terug op extra's. Null = volgt de standaard.
 */
function profileValue(partner: CommissionProfileLike, kind: CommissionTermKind): number | null {
  const v = kind === "activity"
    ? partner.commission_percentage
    : kind === "lodging"
      ? partner.accommodation_commission_percentage
      : partner.fb_commission_percentage ?? partner.extras_commission_percentage;
  return v == null ? null : Number(v);
}

/**
 * Vergelijkt de percentages van een afspraak met het profiel. Het profiel
 * gaat voor bij het rekenen; een leeg veld volgt de standaard, die vanaf de
 * ingangsdatum gelijk is aan de afspraak. Alleen een gevuld, afwijkend veld
 * is "deviates". Het portaal gebruikt dit vóór het akkoord, zodat een
 * partner met een eigen afspraak ziet dat die voorgaat op de bijlage.
 */
/**
 * Vergelijkt de norm uit een bijlage met wat de partner werkelijk betaalt.
 * `paid` is het profiel, of anders `standaard(kind)` (de standaardperiode die
 * voor de bijlage geldt); zonder beide blijft de status "default".
 */
export function compareCommissionTerms(
  terms: CommissionTerms | null | undefined,
  partner: CommissionProfileLike,
  standaard?: (kind: CommissionTermKind) => number | null | undefined,
): AgreedCommissionLine[] {
  if (!terms) return [];
  return COMMISSION_TERM_KINDS.filter((k) => terms[k] != null).map((kind) => {
    const norm = kind === "activity" && partner.standard_commission_percentage != null ? Number(partner.standard_commission_percentage) : null;
    const agreed = norm ?? (terms[kind] as number);
    const profile = profileValue(partner, kind);
    const fallback = standaard?.(kind);
    const paid = profile ?? (fallback == null ? null : Number(fallback));
    const status: AgreedCommissionStatus = paid === null ? "default" : paid === agreed ? "match" : "deviates";
    return { kind, label: COMMISSION_TERM_LABEL[kind], agreed, profile, paid, status };
  });
}

/** De geaccepteerde percentages (`agreed_commission_terms`) tegen het profiel. */
export function compareAgreedCommission(partner: AgreedCommissionPartnerLike): AgreedCommissionLine[] {
  return compareCommissionTerms(parseCommissionTerms(partner.agreed_commission_terms), partner);
}
