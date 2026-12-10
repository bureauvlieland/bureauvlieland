/**
 * Capaciteit: pools zijn de waarheid (plan, principe 2). Een pool blokkeert;
 * de site toont nooit meer plaatsen dan er zijn.
 */
import type { Pool, PoolStand, Ticketsoort } from "./types";

/** Plaatsen die nu nog verkocht kunnen worden, nooit onder nul. */
export function beschikbaar(pool: Pool, stand: PoolStand | undefined): number {
  const bezet = (stand?.verkocht ?? 0) + (stand?.gereserveerd ?? 0);
  return Math.max(0, pool.maximum - pool.buffer - bezet);
}

/** De drempel waaronder we "laatste plaatsen" zeggen: 10 procent, minimaal 3. */
export function isLaatstePlaatsen(pool: Pool, stand: PoolStand | undefined): boolean {
  const vrij = beschikbaar(pool, stand);
  if (vrij <= 0) return false;
  const drempel = Math.max(3, Math.ceil((pool.maximum - pool.buffer) * 0.1));
  return vrij <= drempel;
}

export type Verkoopbaarheid =
  | { ok: true; vrij: number | null }
  | { ok: false; reden: "nog_niet_open" | "gesloten" | "vol" | "te_weinig" | "te_veel" | "niet_zichtbaar" };

/**
 * Mag dit aantal van deze ticketsoort nu besteld worden? Houdt rekening met
 * verkoopvenster, zichtbaarheid (alleen met code), minimum en maximum per
 * bestelling, de pool en het eigen maximum van de soort.
 */
export function verkoopbaar(
  soort: Ticketsoort,
  aantal: number,
  ctx: {
    nu: Date;
    pool?: Pool | null;
    stand?: PoolStand;
    /** Al verkocht en gereserveerd van deze soort, voor het eigen maximum. */
    soortBezet?: number;
    codeOntgrendelt?: boolean;
  },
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
