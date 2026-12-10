import type { Kortingscode } from "./types";

export type CodeControle = { ok: true; code: Kortingscode } | { ok: false; reden: "onbekend" | "verlopen" | "nog_niet_geldig" | "opgebruikt" };

/** Codes vergelijken zonder hoofdletters en spaties. */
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

export const codeGeldtVoorTicketsoort = (code: Kortingscode, ticketsoortId: string): boolean =>
  code.geldigVoorTicketsoorten.length === 0 || code.geldigVoorTicketsoorten.includes(ticketsoortId);

export const codeGeldtVoorOptie = (code: Kortingscode, optieId: string): boolean =>
  code.geldigVoorOpties.length === 0 || code.geldigVoorOpties.includes(optieId);
