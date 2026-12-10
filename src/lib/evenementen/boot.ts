/**
 * De boot zit niet in het pakket (besluit 8): een optionele Doeksen-code met
 * tekst, anders alleen de verwijzing.
 */
export const DOEKSEN_URL = "https://www.rederij-doeksen.nl";

export function bootTekst(editie: { doeksenCode: string | null; doeksenTekst: string | null }, uitgegevenCode?: string | null): { kop: string; tekst: string; code: string | null } {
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
    tekst: editie.doeksenTekst?.trim() || `De boot is niet bij de prijs inbegrepen. Boek uw retour op tijd bij Rederij Doeksen op ${DOEKSEN_URL}; rond evenementen zijn de boten snel vol.`,
    code: null,
  };
}
