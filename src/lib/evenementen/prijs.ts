/**
 * Prijs van een bestelling: tickets, opties, korting. Eén berekening voor
 * kassa, edge function en factuur (plan: "Logica die los van schermen wordt
 * getest").
 */
import { btwUitIncl, rondCenten } from "./geld";
import { codeGeldtVoorOptie, codeGeldtVoorTicketsoort } from "./kortingscode";
import { berekenVerblijf } from "./logies";
import type { Allotment, Bestelberekening, Bestelregel, Bestelwens, Kortingscode, Optie, Ticketsoort } from "./types";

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

  // Verblijf: kamerregels in naam van de partner, na de tickets en vóór de extra's.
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
        // Korting draagt het btw-tarief van de eerste ticketregel waarop hij slaat.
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
