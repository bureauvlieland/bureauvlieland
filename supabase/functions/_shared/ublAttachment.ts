// UBL-bijlage van een partner (e-factuur als XML) herkennen en aan de juiste
// PDF koppelen. Snelstart leest zo'n XML direct in; dat voorkomt dat een
// inkoopfactuur op de verkeerde crediteur of zonder btw wordt geboekt.

export interface NamedAttachment {
  filename: string;
  bytes: Uint8Array;
}

/** Eerste stuk van de bijlage als tekst, voor de herkenning. */
function head(bytes: Uint8Array, max = 4000): string {
  return new TextDecoder("utf-8", { fatal: false }).decode(bytes.subarray(0, max)).replace(/^\uFEFF/, "");
}

/**
 * Is dit een UBL-factuur of -creditnota? Kijkt naar de inhoud, niet alleen
 * naar de naam: een partner stuurt zijn XML soms als octet-stream mee.
 */
export function looksLikeUblXml(bytes: Uint8Array): boolean {
  if (bytes.length < 50) return false;
  const text = head(bytes);
  if (!text.trimStart().startsWith("<")) return false;
  return /urn:oasis:names:specification:ubl|<(\w+:)?(Invoice|CreditNote)[\s>]/.test(text);
}

/** Bestandsnaam zonder extensie, voor het paren van factuur.pdf met factuur.xml. */
export function baseName(filename: string): string {
  return filename.replace(/\.[^.]+$/, "").trim().toLowerCase();
}

/**
 * Welke UBL hoort bij deze PDF? Eerst dezelfde bestandsnaam; is er maar één
 * UBL in de mail, dan hoort die bij elke PDF. Anders geen koppeling.
 */
export function ublForPdf<T extends { filename: string }>(pdfFilename: string, ubls: T[]): T | null {
  if (ubls.length === 0) return null;
  const same = ubls.find((u) => baseName(u.filename) === baseName(pdfFilename));
  if (same) return same;
  return ubls.length === 1 ? ubls[0] : null;
}

/** Bestandsnaam voor de bijlage richting Snelstart. */
export function ublFilenameFor(pdfFilename: string | null | undefined, fallback: string): string {
  const base = pdfFilename ? baseName(pdfFilename) : "";
  return `${base || fallback}.xml`;
}
