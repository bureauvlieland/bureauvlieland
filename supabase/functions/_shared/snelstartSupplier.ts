// Eén bron van waarheid voor "op welke leverancier in SnelStart hoort deze
// partner?". Gebruikt door de admin (via src/lib/snelstartSupplier.ts) én
// door forward-purchase-invoice.
//
// De admin kiest bij het doorsturen geen leverancier: de mail bevat een
// samenvatting plus de pdf van de partner, en SnelStart herkent de
// leverancier zelf, vooral op KvK-nummer. Kampeerterrein Stortemelk en
// De Bolder delen KvK 41000561 maar hebben elk een eigen IBAN; factuur
// 26013731 kwam zo op leverancier 23 (De Bolder) in plaats van 29. Daarom
// kan per partner een vast SnelStart-leveranciersnummer (relatiecode) en het
// IBAN van die leverancierskaart vastgelegd worden. Dat nummer gaat in de
// mail mee, zodat de boekhouder weet waar de factuur hoort, en wijkt het
// partner-IBAN af van het SnelStart-IBAN, dan waarschuwen we. Bestaande
// boekingen in SnelStart raken we niet aan; dat kan alleen in SnelStart.

export interface SnelstartSupplierPartner {
  id?: string | null;
  name?: string | null;
  kvk_number?: string | null;
  /** IBAN dat het bureau voor deze partner gebruikt (betalingen). */
  iban?: string | null;
  /** Vast leveranciersnummer (relatiecode) in SnelStart. */
  snelstart_relatiecode?: number | null;
  /** IBAN zoals het op de leverancierskaart in SnelStart staat. */
  snelstart_iban?: string | null;
}

export function normalizeIban(iban: string | null | undefined): string {
  return (iban ?? "").replace(/\s/g, "").toUpperCase();
}

export function normalizeKvk(kvk: string | null | undefined): string {
  return (kvk ?? "").replace(/\D/g, "");
}

/** Leest een ingevoerd leveranciersnummer: alleen een positief geheel getal telt. */
export function parseRelatiecode(input: string | number | null | undefined): number | null {
  if (input === null || input === undefined) return null;
  const s = String(input).trim();
  if (!/^\d+$/.test(s)) return null;
  const n = Number(s);
  return n > 0 ? n : null;
}

export function hasSnelstartRelatiecode(p: SnelstartSupplierPartner): boolean {
  return typeof p.snelstart_relatiecode === "number" && p.snelstart_relatiecode > 0;
}

/** Tekst voor mail en scherm: "29" of null als er geen nummer is ingesteld. */
export function snelstartSupplierLabel(p: SnelstartSupplierPartner): string | null {
  return hasSnelstartRelatiecode(p) ? String(p.snelstart_relatiecode) : null;
}

export interface SnelstartIbanMismatch {
  partnerIban: string;
  snelstartIban: string;
}

/**
 * Wijkt het IBAN van de partner af van dat op de leverancierskaart in
 * SnelStart? Alleen een verschil tussen twee ingevulde nummers telt; een
 * leeg veld is geen afwijking.
 */
export function snelstartIbanMismatch(p: SnelstartSupplierPartner): SnelstartIbanMismatch | null {
  const partnerIban = normalizeIban(p.iban);
  const snelstartIban = normalizeIban(p.snelstart_iban);
  if (!partnerIban || !snelstartIban || partnerIban === snelstartIban) return null;
  return { partnerIban, snelstartIban };
}

/**
 * Partners die een KvK-nummer delen met een andere partner en zelf nog geen
 * SnelStart-leveranciersnummer hebben. Zonder dat nummer kan SnelStart op
 * KvK de verkeerde kiezen. Geeft per partner-id de namen van de anderen.
 */
export function partnersSharingKvkWithoutRelatiecode(
  partners: SnelstartSupplierPartner[],
): Map<string, string[]> {
  const byKvk = new Map<string, SnelstartSupplierPartner[]>();
  for (const p of partners) {
    const kvk = normalizeKvk(p.kvk_number);
    if (!kvk || !p.id) continue;
    const list = byKvk.get(kvk) ?? [];
    list.push(p);
    byKvk.set(kvk, list);
  }
  const result = new Map<string, string[]>();
  for (const group of byKvk.values()) {
    if (group.length < 2) continue;
    for (const p of group) {
      if (hasSnelstartRelatiecode(p)) continue;
      result.set(
        p.id as string,
        group.filter((o) => o.id !== p.id).map((o) => o.name ?? "").filter(Boolean),
      );
    }
  }
  return result;
}

/**
 * Waarschuwingen in gewone taal, voor partnerpagina, inkoopfacturen en de
 * doorstuurmail. `others` zijn de namen van partners met hetzelfde KvK.
 */
export function snelstartSupplierWarnings(
  p: SnelstartSupplierPartner,
  others: string[] = [],
): string[] {
  const warnings: string[] = [];
  const mismatch = snelstartIbanMismatch(p);
  if (mismatch) {
    warnings.push(
      `IBAN wijkt af: partner ${mismatch.partnerIban}, leverancier in SnelStart ${mismatch.snelstartIban}. Controleer op welke leverancier de factuur geboekt wordt.`,
    );
  }
  if (others.length > 0 && !hasSnelstartRelatiecode(p)) {
    warnings.push(
      `Zelfde KvK-nummer als ${others.join(" en ")}; SnelStart kan op KvK de verkeerde leverancier kiezen. Stel het leveranciersnummer in.`,
    );
  }
  return warnings;
}
