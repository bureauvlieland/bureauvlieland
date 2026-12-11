/**
 * Verblijf bij een evenement (docs/plan-thematische-reizen.md, fase 2):
 * kamers uit een allotment van een logiespartner, per persoon geprijsd op
 * een tweepersoonskamer met toeslag voor wie alleen slaapt en "kamer delen"
 * zonder toeslag (besluit 6), extra nachten uit hetzelfde allotment, en de
 * annuleringsstaffel van de organisator voor het verblijf (besluit 10).
 * Dezelfde code staat in supabase/functions/_shared/evenementen.ts.
 */
import { rondCenten } from "./geld";
import type { Allotment, AllotmentStand, Bestelregel, Bezetting, Verblijfwens, Verzorging } from "./types";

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
