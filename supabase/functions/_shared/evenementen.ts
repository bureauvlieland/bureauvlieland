/**
 * Domeinlogica van de evenementen- en ticketmodule voor de edge functions.
 *
 * Dit is de Deno-kopie van `src/lib/evenementen/` (zelfde functies, zelfde
 * tests in geest): capaciteit, kortingscodes, prijsberekening, betaaltermijn
 * en de vertaling van een Mollie-status naar wat er met een bestelling
 * gebeurt. Wie hier iets wijzigt, wijzigt het ook in `src/lib/evenementen/`.
 */

export type BestellingStatus =
  | "gereserveerd"
  | "wacht_op_betaling"
  | "betaald"
  | "geannuleerd"
  | "terugbetaald"
  | "vervallen";

export type KortingSoort = "percentage" | "bedrag" | "ticketsoort_zichtbaar" | "optie_gratis";
export type Verkoper = "organisator" | "partner";

export interface Pool {
  id: string;
  naam: string;
  maximum: number;
  buffer: number;
}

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
  per: "persoon" | "bestelling";
  poolId: string | null;
  alleenMetCode: boolean;
}

export interface Kortingscode {
  id: string;
  code: string;
  soort: KortingSoort;
  waarde: number | null;
  geldigVoorTicketsoorten: string[];
  geldigVoorOpties: string[];
  maxGebruik: number | null;
  gebruikt: number;
  geldigVan: string | null;
  geldigTot: string | null;
}

export type Verzorging = "logies" | "logies_ontbijt" | "halfpension";
export type Bezetting = "twee" | "een" | "delen";

export interface Allotment {
  id: string;
  partnerId: string;
  partnerNaam: string;
  kamertype: string;
  maxBezetting: number;
  aantal: number;
  bijdragePp: number;
  toeslagEenpersoons: number;
  verlengingPrijsPerNacht: number | null;
  maxExtraNachten: number;
  btwTarief: number;
  verzorging: Verzorging;
  aankomst: string;
  vertrek: string;
  releasedatum: string | null;
}

export interface AllotmentStand {
  allotmentId: string;
  verkocht: number;
  gereserveerd: number;
}

export interface Verblijfwens {
  allotmentId: string;
  een: number;
  delen: number;
  extraNachtenVoor: number;
  extraNachtenNa: number;
}

export interface Bestelwens {
  tickets: Array<{ ticketsoortId: string; aantal: number }>;
  opties: Array<{ optieId: string; aantal: number }>;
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

// Geld ------------------------------------------------------------------------------------

export const rondCenten = (n: number): number => Math.round((n + Number.EPSILON) * 100) / 100;

export const btwUitIncl = (incl: number, tarief: number): number =>
  tarief <= 0 ? 0 : rondCenten(incl - incl / (1 + tarief / 100));

/** Bedrag zoals Mollie het wil: twee decimalen, punt als scheidingsteken. */
export const mollieBedrag = (n: number): string => rondCenten(n).toFixed(2);

// Capaciteit --------------------------------------------------------------------------------

export function beschikbaar(pool: Pool, stand: PoolStand | undefined): number {
  const bezet = (stand?.verkocht ?? 0) + (stand?.gereserveerd ?? 0);
  return Math.max(0, pool.maximum - pool.buffer - bezet);
}

export type Verkoopbaarheid =
  | { ok: true; vrij: number | null }
  | { ok: false; reden: "nog_niet_open" | "gesloten" | "vol" | "te_weinig" | "te_veel" | "niet_zichtbaar" };

export function verkoopbaar(
  soort: Ticketsoort,
  aantal: number,
  ctx: { nu: Date; pool?: Pool | null; stand?: PoolStand; soortBezet?: number; codeOntgrendelt?: boolean },
): Verkoopbaarheid {
  if (soort.zichtbaarheid === "met_code" && !ctx.codeOntgrendelt) return { ok: false, reden: "niet_zichtbaar" };
  if (soort.verkoopOpen && new Date(soort.verkoopOpen) > ctx.nu) return { ok: false, reden: "nog_niet_open" };
  if (soort.verkoopSluit && new Date(soort.verkoopSluit) <= ctx.nu) return { ok: false, reden: "gesloten" };
  if (aantal < soort.minPerBestelling) return { ok: false, reden: "te_weinig" };
  if (aantal > soort.maxPerBestelling) return { ok: false, reden: "te_veel" };

  let vrij: number | null = null;
  if (ctx.pool) vrij = beschikbaar(ctx.pool, ctx.stand);
  if (soort.maximum !== null) {
    const eigenVrij = Math.max(0, soort.maximum - (ctx.soortBezet ?? 0));
    vrij = vrij === null ? eigenVrij : Math.min(vrij, eigenVrij);
  }
  if (vrij !== null && vrij < aantal) return { ok: false, reden: vrij <= 0 ? "vol" : "te_veel" };
  return { ok: true, vrij };
}

export const VERKOOPBAAR_TEKST: Record<Exclude<Verkoopbaarheid, { ok: true }>["reden"], string> = {
  nog_niet_open: "De verkoop is nog niet open.",
  gesloten: "De verkoop is gesloten.",
  vol: "Dit is helaas uitverkocht.",
  te_weinig: "Kies minimaal het aantal dat bij dit ticket hoort.",
  te_veel: "Er zijn niet zoveel plaatsen meer beschikbaar.",
  niet_zichtbaar: "Dit ticket is alleen met een code te bestellen.",
};

// Kortingscodes -----------------------------------------------------------------------------

export type CodeControle =
  | { ok: true; code: Kortingscode }
  | { ok: false; reden: "onbekend" | "verlopen" | "nog_niet_geldig" | "opgebruikt" };

export const normaliseerCode = (s: string): string => s.trim().toUpperCase().replace(/\s+/g, "");

export function controleerCode(invoer: string | null | undefined, codes: Kortingscode[], nu: Date): CodeControle {
  if (!invoer || !normaliseerCode(invoer)) return { ok: false, reden: "onbekend" };
  const genorm = normaliseerCode(invoer);
  const code = codes.find((c) => normaliseerCode(c.code) === genorm);
  if (!code) return { ok: false, reden: "onbekend" };
  if (code.geldigVan && new Date(code.geldigVan) > nu) return { ok: false, reden: "nog_niet_geldig" };
  if (code.geldigTot && new Date(code.geldigTot) < nu) return { ok: false, reden: "verlopen" };
  if (code.maxGebruik !== null && code.gebruikt >= code.maxGebruik) return { ok: false, reden: "opgebruikt" };
  return { ok: true, code };
}

export const CODE_TEKST: Record<Exclude<CodeControle, { ok: true }>["reden"], string> = {
  onbekend: "Deze code kennen wij niet.",
  verlopen: "Deze code is verlopen.",
  nog_niet_geldig: "Deze code is nog niet geldig.",
  opgebruikt: "Deze code is al gebruikt.",
};

export const codeGeldtVoorTicketsoort = (code: Kortingscode, ticketsoortId: string): boolean =>
  code.geldigVoorTicketsoorten.length === 0 || code.geldigVoorTicketsoorten.includes(ticketsoortId);

export const codeGeldtVoorOptie = (code: Kortingscode, optieId: string): boolean =>
  code.geldigVoorOpties.length === 0 || code.geldigVoorOpties.includes(optieId);

/** Ontgrendelt deze code een ticketsoort die alleen met code te zien is? */
export const codeOntgrendelt = (code: Kortingscode | null, soort: Ticketsoort): boolean =>
  !!code && code.soort === "ticketsoort_zichtbaar" && codeGeldtVoorTicketsoort(code, soort.id);

// Prijs -------------------------------------------------------------------------------------

export function berekenBestelling(
  wens: Bestelwens,
  catalogus: { ticketsoorten: Ticketsoort[]; opties: Optie[]; allotments?: Allotment[] },
  code: Kortingscode | null,
): Bestelberekening {
  const regels: Bestelregel[] = [];
  let aantalPersonen = 0;

  for (const t of wens.tickets) {
    if (t.aantal <= 0) continue;
    const soort = catalogus.ticketsoorten.find((s) => s.id === t.ticketsoortId);
    if (!soort) throw new Error(`Onbekende ticketsoort ${t.ticketsoortId}`);
    aantalPersonen += t.aantal;
    regels.push({
      soort: "ticket",
      verwijzing: soort.id,
      omschrijving: soort.naam,
      aantal: t.aantal,
      prijsPerStuk: soort.prijs,
      btwTarief: soort.btwTarief,
      bedrag: rondCenten(soort.prijs * t.aantal),
      verkoper: "organisator",
    });
  }

  if (wens.verblijf && aantalPersonen > 0) {
    const allotment = (catalogus.allotments ?? []).find((a) => a.id === wens.verblijf!.allotmentId);
    if (!allotment) throw new Error(`Onbekend allotment ${wens.verblijf.allotmentId}`);
    regels.push(...berekenVerblijf(wens.verblijf, allotment, aantalPersonen));
  }

  for (const o of wens.opties) {
    if (o.aantal <= 0) continue;
    const optie = catalogus.opties.find((x) => x.id === o.optieId);
    if (!optie) throw new Error(`Onbekende optie ${o.optieId}`);
    const aantal = optie.per === "bestelling" ? 1 : o.aantal;
    const gratis = code?.soort === "optie_gratis" && codeGeldtVoorOptie(code, optie.id);
    const prijs = gratis ? 0 : optie.prijs;
    regels.push({
      soort: "optie",
      verwijzing: optie.id,
      omschrijving: gratis ? `${optie.naam} (gratis met code)` : optie.naam,
      aantal,
      prijsPerStuk: prijs,
      btwTarief: optie.btwTarief,
      bedrag: rondCenten(prijs * aantal),
      verkoper: "organisator",
    });
  }

  let korting = 0;
  if (code && (code.soort === "percentage" || code.soort === "bedrag")) {
    const grondslag = regels
      .filter((r) => r.soort === "ticket" && codeGeldtVoorTicketsoort(code, r.verwijzing))
      .reduce((s, r) => s + r.bedrag, 0);
    if (grondslag > 0) {
      korting = code.soort === "percentage"
        ? rondCenten(grondslag * ((code.waarde ?? 0) / 100))
        : Math.min(grondslag, rondCenten(code.waarde ?? 0));
      if (korting > 0) {
        const eerste = regels.find((r) => r.soort === "ticket" && codeGeldtVoorTicketsoort(code, r.verwijzing))!;
        regels.push({
          soort: "korting",
          verwijzing: code.id,
          omschrijving: `Korting (${code.code})`,
          aantal: 1,
          prijsPerStuk: -korting,
          btwTarief: eerste.btwTarief,
          bedrag: -korting,
          verkoper: "organisator",
        });
      }
    }
  }

  const perTarief = new Map<number, number>();
  for (const r of regels) perTarief.set(r.btwTarief, rondCenten((perTarief.get(r.btwTarief) ?? 0) + r.bedrag));
  const btwPerTarief = [...perTarief.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([tarief, incl]) => ({ tarief, grondslag: rondCenten(incl - btwUitIncl(incl, tarief)), btw: btwUitIncl(incl, tarief) }));

  const totaal = rondCenten(regels.reduce((s, r) => s + r.bedrag, 0));
  return { regels, aantalPersonen, totaal, korting, btwPerTarief, codeToegepast: code };
}

// Betaaltermijn -----------------------------------------------------------------------------

export const RESERVERING_MINUTEN = 15;
export const BETAALTERMIJN_DAGEN = 2;
export const HERINNERING_NA_DAGEN = 1;

const plusMinuten = (d: Date, m: number) => new Date(d.getTime() + m * 60_000);
const plusDagen = (d: Date, n: number) => new Date(d.getTime() + n * 86_400_000);

export const gereserveerdTot = (nu: Date): Date => plusMinuten(nu, RESERVERING_MINUTEN);
export const betaaltermijnTot = (nu: Date): Date => plusDagen(nu, BETAALTERMIJN_DAGEN);
export const herinneringVanaf = (bestelMoment: Date): Date => plusDagen(bestelMoment, HERINNERING_NA_DAGEN);

export type VervalActie = "niets" | "herinneren" | "vervallen";

export function vervalActie(
  b: { status: string; aangemaaktOp: Date; herinnerdOp: Date | null; betaaltermijnTot: Date | null },
  nu: Date,
): VervalActie {
  if (b.status !== "wacht_op_betaling") return "niets";
  if (b.betaaltermijnTot && nu >= b.betaaltermijnTot) return "vervallen";
  if (!b.herinnerdOp && nu >= herinneringVanaf(b.aangemaaktOp)) return "herinneren";
  return "niets";
}

// Mollie ------------------------------------------------------------------------------------

export type MollieStatus = "open" | "pending" | "authorized" | "paid" | "canceled" | "expired" | "failed";

export type Overgang =
  | { actie: "betaald" }
  | { actie: "mislukt"; nieuweStatus: "wacht_op_betaling" }
  | { actie: "terugbetaald"; bedrag: number; volledig: boolean }
  | { actie: "niets" };

export function overgangVoorMollie(
  bestellingStatus: string,
  betaling: { status: MollieStatus; bedrag: number; terugbetaald: number },
): Overgang {
  if (betaling.terugbetaald > 0 && bestellingStatus !== "terugbetaald") {
    return { actie: "terugbetaald", bedrag: betaling.terugbetaald, volledig: betaling.terugbetaald >= betaling.bedrag - 0.005 };
  }
  if (betaling.status === "paid") {
    return bestellingStatus === "betaald" || bestellingStatus === "terugbetaald" ? { actie: "niets" } : { actie: "betaald" };
  }
  if (betaling.status === "canceled" || betaling.status === "expired" || betaling.status === "failed") {
    return bestellingStatus === "gereserveerd" ? { actie: "mislukt", nieuweStatus: "wacht_op_betaling" } : { actie: "niets" };
  }
  return { actie: "niets" };
}

// Boot --------------------------------------------------------------------------------------

export const DOEKSEN_URL = "https://www.rederij-doeksen.nl";

export function bootTekst(
  editie: { doeksenCode: string | null; doeksenTekst: string | null },
  uitgegevenCode?: string | null,
): { kop: string; tekst: string; code: string | null } {
  const code = uitgegevenCode ?? editie.doeksenCode ?? null;
  if (code) {
    return {
      kop: "Uw overtocht met korting",
      tekst: editie.doeksenTekst?.trim() || `Boek uw retour zelf bij Rederij Doeksen op ${DOEKSEN_URL} en gebruik daarbij uw kortingscode.`,
      code,
    };
  }
  return {
    kop: "Uw overtocht",
    tekst: editie.doeksenTekst?.trim() ||
      `De boot is niet bij de prijs inbegrepen. Boek uw retour op tijd bij Rederij Doeksen op ${DOEKSEN_URL}; rond evenementen zijn de boten snel vol.`,
    code: null,
  };
}

/**
 * Kies een persoonlijke Doeksen-code uit de voorraad van de editie: de
 * eerste die nog niet aan een bestelling is uitgegeven. Zonder voorraad valt
 * de bestelling terug op de algemene code (die kan ook leeg zijn).
 */
export function kiesDoeksenCode(
  editie: { doeksenCode: string | null; doeksenCodes: string[] },
  uitgegeven: Array<string | null>,
): string | null {
  const bezet = new Set(uitgegeven.filter((c): c is string => !!c));
  const vrij = editie.doeksenCodes.find((c) => c && !bezet.has(c));
  return vrij ?? editie.doeksenCode ?? null;
}

// Rijen uit de database naar domeinobjecten -------------------------------------------------

export interface TicketsoortRij {
  id: string;
  naam: string;
  prijs: number | string;
  btw_tarief: number | string;
  pool_id: string | null;
  maximum: number | null;
  verkoop_open: string | null;
  verkoop_sluit: string | null;
  min_per_bestelling: number;
  max_per_bestelling: number;
  zichtbaarheid: string;
  bevat_logies: boolean;
  nachten: number | null;
}

export interface OptieRij {
  id: string;
  naam: string;
  prijs: number | string;
  btw_tarief: number | string;
  per: string;
  pool_id: string | null;
  alleen_met_code: boolean;
}

export interface KortingscodeRij {
  id: string;
  code: string;
  soort: string;
  waarde: number | string | null;
  geldig_voor: { ticketsoorten?: unknown; opties?: unknown } | null;
  max_gebruik: number | null;
  gebruikt: number;
  geldig_van: string | null;
  geldig_tot: string | null;
}

const idLijst = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);

export const ticketsoortUitRij = (r: TicketsoortRij): Ticketsoort => ({
  id: r.id,
  naam: r.naam,
  prijs: Number(r.prijs),
  btwTarief: Number(r.btw_tarief),
  poolId: r.pool_id,
  maximum: r.maximum,
  verkoopOpen: r.verkoop_open,
  verkoopSluit: r.verkoop_sluit,
  minPerBestelling: r.min_per_bestelling,
  maxPerBestelling: r.max_per_bestelling,
  zichtbaarheid: r.zichtbaarheid === "met_code" ? "met_code" : "openbaar",
  bevatLogies: r.bevat_logies,
  nachten: r.nachten,
});

export const optieUitRij = (r: OptieRij): Optie => ({
  id: r.id,
  naam: r.naam,
  prijs: Number(r.prijs),
  btwTarief: Number(r.btw_tarief),
  per: r.per === "bestelling" ? "bestelling" : "persoon",
  poolId: r.pool_id,
  alleenMetCode: r.alleen_met_code,
});

export const kortingscodeUitRij = (r: KortingscodeRij): Kortingscode => ({
  id: r.id,
  code: r.code,
  soort: r.soort as KortingSoort,
  waarde: r.waarde === null ? null : Number(r.waarde),
  geldigVoorTicketsoorten: idLijst(r.geldig_voor?.ticketsoorten),
  geldigVoorOpties: idLijst(r.geldig_voor?.opties),
  maxGebruik: r.max_gebruik,
  gebruikt: r.gebruikt,
  geldigVan: r.geldig_van,
  geldigTot: r.geldig_tot,
});

/** `editie_verkoopstand`-rijen naar stand per pool, per ticketsoort en per optie. */
export function standenUitRijen(rijen: Array<{ soort: string; ref_id: string; verkocht: number | string; gereserveerd: number | string }>) {
  const pools = new Map<string, PoolStand>();
  const soorten = new Map<string, number>();
  const opties = new Map<string, number>();
  const allotments = new Map<string, AllotmentStand>();
  for (const r of rijen) {
    const verkocht = Number(r.verkocht) || 0;
    const gereserveerd = Number(r.gereserveerd) || 0;
    if (r.soort === "pool") pools.set(r.ref_id, { poolId: r.ref_id, verkocht, gereserveerd });
    else if (r.soort === "ticketsoort") soorten.set(r.ref_id, verkocht + gereserveerd);
    else if (r.soort === "optie") opties.set(r.ref_id, verkocht + gereserveerd);
    else if (r.soort === "allotment") allotments.set(r.ref_id, { allotmentId: r.ref_id, verkocht, gereserveerd });
  }
  return { pools, soorten, opties, allotments };
}

// Verblijf (fase 2) -------------------------------------------------------------------------
// Kopie van src/lib/evenementen/logies.ts.

export const VERZORGING_LABEL: Record<Verzorging, string> = {
  logies: "Alleen overnachting",
  logies_ontbijt: "Overnachting met ontbijt",
  halfpension: "Halfpension",
};

export const BEZETTING_LABEL: Record<Bezetting, string> = {
  twee: "tweepersoonskamer",
  een: "eenpersoonskamer",
  delen: "gedeelde tweepersoonskamer",
};

const DAG = 86_400_000;

const datum = (iso: string): Date => new Date(`${iso}T12:00:00Z`);
const isoDatum = (d: Date): string => d.toISOString().slice(0, 10);

export const nachtenTussen = (aankomst: string, vertrek: string): number =>
  Math.max(0, Math.round((datum(vertrek).getTime() - datum(aankomst).getTime()) / DAG));

export const schuifDatum = (iso: string, dagen: number): string => isoDatum(new Date(datum(iso).getTime() + dagen * DAG));

/** Hoeveel kamers heeft een gezelschap nodig? Wie deelt, telt voor een halve kamer, naar boven afgerond. */
export const kamersNodig = (verdeling: { twee: number; een: number; delen: number }): number =>
  verdeling.twee + verdeling.een + Math.ceil(verdeling.delen / 2);

export type Verdeling =
  | { ok: true; twee: number; tweePersonen: number; een: number; delen: number }
  | { ok: false; reden: "te_veel" | "oneven" };

/**
 * Wie alleen slaapt of deelt is gekozen; de rest slaapt met z'n tweeën. Dat
 * moet een even aantal zijn, anders blijft er iemand over.
 */
export function verdeelBezetting(personen: number, een: number, delen: number): Verdeling {
  const rest = personen - een - delen;
  if (rest < 0) return { ok: false, reden: "te_veel" };
  if (rest % 2 !== 0) return { ok: false, reden: "oneven" };
  return { ok: true, twee: rest / 2, tweePersonen: rest, een, delen };
}

export const VERDELING_TEKST: Record<Exclude<Verdeling, { ok: true }>["reden"], string> = {
  te_veel: "Er zijn meer kamerkeuzes dan personen.",
  oneven: "Er blijft één persoon over. Kies voor die persoon een eenpersoonskamer of een gedeelde kamer.",
};

/** Vrije kamers in een allotment; geen buffer, de partner heeft het aantal toegezegd. */
export function allotmentVrij(allotment: Allotment, stand: AllotmentStand | undefined): number {
  return Math.max(0, allotment.aantal - (stand?.verkocht ?? 0) - (stand?.gereserveerd ?? 0));
}

export type VerblijfVerkoopbaarheid =
  | { ok: true; vrij: number }
  | { ok: false; reden: "vol" | "te_veel" | "release_voorbij" | "te_veel_nachten" };

export function verblijfVerkoopbaar(
  allotment: Allotment,
  wens: Pick<Verblijfwens, "extraNachtenVoor" | "extraNachtenNa">,
  kamers: number,
  ctx: { vandaag: string; stand?: AllotmentStand },
): VerblijfVerkoopbaarheid {
  if (allotment.releasedatum && allotment.releasedatum < ctx.vandaag) return { ok: false, reden: "release_voorbij" };
  if (wens.extraNachtenVoor + wens.extraNachtenNa > allotment.maxExtraNachten || wens.extraNachtenVoor < 0 || wens.extraNachtenNa < 0) {
    return { ok: false, reden: "te_veel_nachten" };
  }
  const vrij = allotmentVrij(allotment, ctx.stand);
  if (kamers > vrij) return { ok: false, reden: vrij <= 0 ? "vol" : "te_veel" };
  return { ok: true, vrij };
}

export const VERBLIJF_TEKST: Record<Exclude<VerblijfVerkoopbaarheid, { ok: true }>["reden"], string> = {
  vol: "Dit hotel is voor deze editie vol.",
  te_veel: "Er zijn niet zoveel kamers meer vrij in dit hotel.",
  release_voorbij: "De kamers van dit hotel zijn niet meer via ons te boeken.",
  te_veel_nachten: "Zoveel extra nachten kunnen wij hier niet boeken.",
};

/** Prijs per persoon voor het hele verblijf bij een bezetting, inclusief extra nachten en toeslag. */
export function prijsPerPersoon(allotment: Allotment, bezetting: Bezetting, extraNachten: number): number {
  const standaard = nachtenTussen(allotment.aankomst, allotment.vertrek);
  const verlenging = allotment.verlengingPrijsPerNacht ?? allotment.bijdragePp;
  const toeslag = bezetting === "een" ? allotment.toeslagEenpersoons * (standaard + extraNachten) : 0;
  return rondCenten(allotment.bijdragePp * standaard + verlenging * extraNachten + toeslag);
}

/**
 * De kamerregels van een bestelling: één regel per bezetting, in naam van de
 * partner. Gooit bij een onmogelijke verdeling; controleer eerst met
 * `verdeelBezetting`.
 */
export function berekenVerblijf(wens: Verblijfwens, allotment: Allotment, personen: number): Bestelregel[] {
  const v = verdeelBezetting(personen, wens.een, wens.delen);
  if (v.ok === false) throw new Error(VERDELING_TEKST[v.reden]);
  const extra = wens.extraNachtenVoor + wens.extraNachtenNa;
  const aankomst = schuifDatum(allotment.aankomst, -wens.extraNachtenVoor);
  const vertrek = schuifDatum(allotment.vertrek, wens.extraNachtenNa);
  const nachten = nachtenTussen(aankomst, vertrek);
  const regels: Bestelregel[] = [];
  const maak = (bezetting: Bezetting, aantal: number, kamers: number) => {
    if (aantal <= 0) return;
    const prijs = prijsPerPersoon(allotment, bezetting, extra);
    regels.push({
      soort: "kamer",
      verwijzing: allotment.id,
      omschrijving: `${allotment.partnerNaam}, ${allotment.kamertype} (${BEZETTING_LABEL[bezetting]}), ${nachten} ${nachten === 1 ? "nacht" : "nachten"}${extra > 0 ? ` waarvan ${extra} extra` : ""}, ${VERZORGING_LABEL[allotment.verzorging].toLowerCase()}`,
      aantal,
      prijsPerStuk: prijs,
      btwTarief: allotment.btwTarief,
      bedrag: rondCenten(prijs * aantal),
      verkoper: "partner",
      allotmentId: allotment.id,
      bezetting,
      kamers,
      nachten,
      aankomst,
      vertrek,
    });
  };
  maak("twee", v.tweePersonen, v.twee);
  maak("een", v.een, v.een);
  maak("delen", v.delen, Math.ceil(v.delen / 2));
  return regels;
}

/** Laagste prijs per persoon voor het standaardverblijf, voor "vanaf" op de pagina. */
export const vanafPrijs = (allotments: Allotment[]): number | null =>
  allotments.length ? Math.min(...allotments.map((a) => prijsPerPersoon(a, "twee", 0))) : null;

// Annulering (besluit 10) -------------------------------------------------------------------

export interface StaffelTrede {
  /** Tot zoveel dagen voor aankomst geldt dit percentage. */
  tot_dagen: number;
  percentage: number;
}

export const STANDAARD_STAFFEL: StaffelTrede[] = [
  { tot_dagen: 42, percentage: 30 },
  { tot_dagen: 14, percentage: 60 },
  { tot_dagen: 0, percentage: 100 },
];

export function staffelUitJson(json: unknown): StaffelTrede[] {
  if (!Array.isArray(json)) return STANDAARD_STAFFEL;
  const treden = json
    .filter((t): t is Record<string, unknown> => !!t && typeof t === "object")
    .map((t) => ({ tot_dagen: Number(t.tot_dagen), percentage: Number(t.percentage) }))
    .filter((t) => Number.isFinite(t.tot_dagen) && Number.isFinite(t.percentage));
  return treden.length ? treden : STANDAARD_STAFFEL;
}

/** Percentage kosten bij annuleren zoveel dagen voor aankomst. */
export function staffelPercentage(staffel: StaffelTrede[], dagenVoorAankomst: number): number {
  const trede = [...staffel].sort((a, b) => b.tot_dagen - a.tot_dagen).find((t) => dagenVoorAankomst >= t.tot_dagen);
  return trede ? Math.min(100, Math.max(0, trede.percentage)) : 100;
}

export interface Annuleringskosten {
  kosten: number;
  terug: number;
  perRegel: Array<{ omschrijving: string; bedrag: number; percentage: number; kosten: number }>;
}

/**
 * Tickets en extra's zijn niet restitueerbaar (wel overdraagbaar); verblijf
 * volgt de staffel van de organisator. Korting telt mee als negatieve
 * ticketregel, zodat de teruggave nooit boven het betaalde uitkomt.
 */
export function annuleringskosten(
  regels: Array<Pick<Bestelregel, "soort" | "omschrijving" | "bedrag" | "aankomst">>,
  nu: Date,
  staffel: StaffelTrede[],
): Annuleringskosten {
  const perRegel = regels.map((r) => {
    let percentage = 100;
    if (r.soort === "kamer" && r.aankomst) {
      const dagen = Math.floor((datum(r.aankomst).getTime() - nu.getTime()) / DAG);
      percentage = staffelPercentage(staffel, dagen);
    }
    return { omschrijving: r.omschrijving, bedrag: r.bedrag, percentage, kosten: rondCenten(r.bedrag * (percentage / 100)) };
  });
  const totaal = rondCenten(regels.reduce((s, r) => s + r.bedrag, 0));
  const kosten = Math.min(totaal, rondCenten(perRegel.reduce((s, r) => s + r.kosten, 0)));
  return { kosten, terug: rondCenten(Math.max(0, totaal - kosten)), perRegel };
}

export interface AllotmentRij {
  id: string;
  partner_id: string;
  partner_naam: string;
  kamertype: string;
  max_bezetting: number;
  aantal: number;
  bijdrage_pp: number | string;
  toeslag_eenpersoons: number | string;
  verlenging_prijs_per_nacht: number | string | null;
  max_extra_nachten: number;
  btw_tarief: number | string;
  verzorging: string;
  aankomst: string;
  vertrek: string;
  releasedatum: string | null;
}

export const allotmentUitRij = (r: AllotmentRij): Allotment => ({
  id: r.id,
  partnerId: r.partner_id,
  partnerNaam: r.partner_naam,
  kamertype: r.kamertype,
  maxBezetting: Number(r.max_bezetting) || 2,
  aantal: Number(r.aantal) || 0,
  bijdragePp: Number(r.bijdrage_pp) || 0,
  toeslagEenpersoons: Number(r.toeslag_eenpersoons) || 0,
  verlengingPrijsPerNacht: r.verlenging_prijs_per_nacht === null || r.verlenging_prijs_per_nacht === undefined ? null : Number(r.verlenging_prijs_per_nacht),
  maxExtraNachten: Number(r.max_extra_nachten) || 0,
  btwTarief: Number(r.btw_tarief) || 0,
  verzorging: r.verzorging === "logies" || r.verzorging === "halfpension" ? r.verzorging : "logies_ontbijt",
  aankomst: r.aankomst,
  vertrek: r.vertrek,
  releasedatum: r.releasedatum,
});
