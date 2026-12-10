/**
 * De status van een editie zoals de site hem toont, afgeleid uit datums,
 * handmatige status en de pools. Handmatig gezette "concept" en "afgelast"
 * winnen altijd.
 */
import { beschikbaar, isLaatstePlaatsen } from "./capaciteit";
import type { EditieStatus, Pool, PoolStand } from "./types";

export function bepaalEditieStatus(
  editie: { status: string; verkoopOpen: string | null; verkoopSluit: string | null; begin: string },
  pools: Pool[],
  standen: PoolStand[],
  nu: Date,
): EditieStatus {
  if (editie.status === "concept" || editie.status === "afgelast") return editie.status;
  if (editie.status === "gesloten") return "gesloten";
  if (editie.verkoopOpen && new Date(editie.verkoopOpen) > nu) return "gesloten";
  if (editie.verkoopSluit && new Date(editie.verkoopSluit) <= nu) return "gesloten";
  if (new Date(`${editie.begin}T23:59:59`) < nu) return "gesloten";
  if (pools.length > 0) {
    const standVan = (p: Pool) => standen.find((s) => s.poolId === p.id);
    if (pools.every((p) => beschikbaar(p, standVan(p)) <= 0)) return "vol";
    if (pools.some((p) => isLaatstePlaatsen(p, standVan(p)))) return "laatste_plaatsen";
  }
  return "open";
}

export const EDITIE_STATUS_LABEL: Record<EditieStatus, string> = {
  concept: "Nog niet in de verkoop",
  open: "Open",
  laatste_plaatsen: "Laatste plaatsen",
  vol: "Vol",
  gesloten: "Verkoop gesloten",
  afgelast: "Afgelast",
};
