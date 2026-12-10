import type { PoolStand } from "./types";

/** `editie_verkoopstand`-rijen naar stand per pool, per ticketsoort en per optie. */
export function standenUitRijen(rijen: Array<{ soort: string; ref_id: string; verkocht: number | string; gereserveerd: number | string }>) {
  const pools = new Map<string, PoolStand>();
  const soorten = new Map<string, number>();
  const opties = new Map<string, number>();
  for (const r of rijen) {
    const verkocht = Number(r.verkocht) || 0;
    const gereserveerd = Number(r.gereserveerd) || 0;
    if (r.soort === "pool") pools.set(r.ref_id, { poolId: r.ref_id, verkocht, gereserveerd });
    else if (r.soort === "ticketsoort") soorten.set(r.ref_id, verkocht + gereserveerd);
    else if (r.soort === "optie") opties.set(r.ref_id, verkocht + gereserveerd);
  }
  return { pools, soorten, opties };
}
