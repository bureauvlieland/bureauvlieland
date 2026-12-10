/**
 * Vasthouden en vervallen (plan, "Betalen"): vijftien minuten tijdens het
 * afrekenen, bij overschrijving twee dagen met een herinnering na één dag.
 */
export const RESERVERING_MINUTEN = 15;
export const BETAALTERMIJN_DAGEN = 2;
export const HERINNERING_NA_DAGEN = 1;

const plusMinuten = (d: Date, m: number) => new Date(d.getTime() + m * 60_000);
const plusDagen = (d: Date, n: number) => new Date(d.getTime() + n * 86_400_000);

export const gereserveerdTot = (nu: Date): Date => plusMinuten(nu, RESERVERING_MINUTEN);
export const betaaltermijnTot = (nu: Date): Date => plusDagen(nu, BETAALTERMIJN_DAGEN);
export const herinneringVanaf = (bestelMoment: Date): Date => plusDagen(bestelMoment, HERINNERING_NA_DAGEN);

export type VervalActie = "niets" | "herinneren" | "vervallen";

/** Wat de dagelijkse of uurlijkse controle met een onbetaalde bestelling doet. */
export function vervalActie(
  b: { status: string; aangemaaktOp: Date; herinnerdOp: Date | null; betaaltermijnTot: Date | null },
  nu: Date,
): VervalActie {
  if (b.status !== "wacht_op_betaling") return "niets";
  if (b.betaaltermijnTot && nu >= b.betaaltermijnTot) return "vervallen";
  if (!b.herinnerdOp && nu >= herinneringVanaf(b.aangemaaktOp)) return "herinneren";
  return "niets";
}
