/**
 * Inhoud van een evenementpagina: het verhaal, wat inbegrepen is, veelgestelde
 * vragen, de begeleider en het dagprogramma van een editie. De admin bewerkt
 * deze velden als gewone tekst; hier staat hoe die tekst naar JSON gaat en
 * terug, zodat site en beheer dezelfde vorm gebruiken.
 */

export interface Verhaal {
  intro: string;
  alineas: string[];
  quote: string | null;
}

export interface FaqItem {
  vraag: string;
  antwoord: string;
}

export interface Begeleider {
  naam: string;
  rol: string;
  tekst: string;
  foto_url: string | null;
}

export interface SchemaItem {
  tijd: string | null;
  titel: string;
  tekst: string | null;
}

export interface SchemaDag {
  datum: string;
  items: SchemaItem[];
}

const tekst = (v: unknown): string => (typeof v === "string" ? v : "");

export function verhaalUitJson(v: unknown): Verhaal {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  return {
    intro: tekst(o.intro),
    alineas: Array.isArray(o.alineas) ? o.alineas.filter((a): a is string => typeof a === "string") : [],
    quote: typeof o.quote === "string" && o.quote.trim() ? o.quote : null,
  };
}

/** Eén lege regel tussen alinea's; de eerste alinea is de intro. */
export function verhaalUitTekst(s: string, quote: string): Verhaal {
  const delen = s.split(/\n\s*\n/).map((d) => d.trim()).filter(Boolean);
  return { intro: delen[0] ?? "", alineas: delen.slice(1), quote: quote.trim() || null };
}

export const verhaalNaarTekst = (v: Verhaal): string => [v.intro, ...v.alineas].filter(Boolean).join("\n\n");

/** Lijsten (inbegrepen, niet inbegrepen): één punt per regel. */
export const lijstUitTekst = (s: string): string[] => s.split("\n").map((r) => r.replace(/^[-•*]\s*/, "").trim()).filter(Boolean);
export const lijstUitJson = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);

/**
 * Veelgestelde vragen: de vraag op een regel die op een vraagteken eindigt,
 * daaronder het antwoord; een lege regel scheidt de vragen.
 */
export function faqUitTekst(s: string): FaqItem[] {
  return s
    .split(/\n\s*\n/)
    .map((blok) => blok.trim())
    .filter(Boolean)
    .map((blok) => {
      const [eerste, ...rest] = blok.split("\n");
      return { vraag: eerste.trim(), antwoord: rest.join("\n").trim() };
    })
    .filter((f) => f.vraag && f.antwoord);
}

export const faqNaarTekst = (items: FaqItem[]): string => items.map((f) => `${f.vraag}\n${f.antwoord}`).join("\n\n");

export function faqUitJson(v: unknown): FaqItem[] {
  if (!Array.isArray(v)) return [];
  return v
    .map((x) => (x && typeof x === "object" ? x as Record<string, unknown> : null))
    .filter((x): x is Record<string, unknown> => !!x)
    .map((x) => ({ vraag: tekst(x.vraag), antwoord: tekst(x.antwoord) }))
    .filter((f) => f.vraag && f.antwoord);
}

export function begeleiderUitJson(v: unknown): Begeleider | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  if (!tekst(o.naam)) return null;
  return { naam: tekst(o.naam), rol: tekst(o.rol), tekst: tekst(o.tekst), foto_url: typeof o.foto_url === "string" && o.foto_url ? o.foto_url : null };
}

/**
 * Dagprogramma als tekst. Een regel met alleen een datum (2027-03-12) begint
 * een dag; daaronder per regel "19:30 Titel: toelichting". Tijd en
 * toelichting mogen ontbreken.
 */
export function schemaUitTekst(s: string): SchemaDag[] {
  const dagen: SchemaDag[] = [];
  for (const ruw of s.split("\n")) {
    const regel = ruw.trim();
    if (!regel) continue;
    const datum = regel.match(/^(\d{4}-\d{2}-\d{2})\b(.*)$/);
    if (datum && !datum[2].trim()) {
      dagen.push({ datum: datum[1], items: [] });
      continue;
    }
    const dag = dagen[dagen.length - 1];
    if (!dag) continue;
    const m = regel.match(/^(\d{1,2}[:.]\d{2})?\s*([^:]+?)(?::\s*(.*))?$/);
    if (!m) continue;
    dag.items.push({ tijd: m[1] ? m[1].replace(".", ":").padStart(5, "0") : null, titel: m[2].trim(), tekst: m[3]?.trim() || null });
  }
  return dagen;
}

export function schemaNaarTekst(dagen: SchemaDag[]): string {
  return dagen
    .map((d) => [d.datum, ...d.items.map((i) => `${i.tijd ? `${i.tijd} ` : ""}${i.titel}${i.tekst ? `: ${i.tekst}` : ""}`)].join("\n"))
    .join("\n\n");
}

export function schemaUitJson(v: unknown): SchemaDag[] {
  if (!Array.isArray(v)) return [];
  return v
    .map((d) => (d && typeof d === "object" ? d as Record<string, unknown> : null))
    .filter((d): d is Record<string, unknown> => !!d && typeof d.datum === "string")
    .map((d) => ({
      datum: d.datum as string,
      items: (Array.isArray(d.items) ? d.items : [])
        .map((i) => (i && typeof i === "object" ? i as Record<string, unknown> : null))
        .filter((i): i is Record<string, unknown> => !!i && !!tekst(i.titel))
        .map((i) => ({ tijd: typeof i.tijd === "string" && i.tijd ? i.tijd : null, titel: tekst(i.titel), tekst: typeof i.tekst === "string" && i.tekst ? i.tekst : null })),
    }));
}

/** Slug uit een titel: kleine letters, cijfers en koppeltekens. */
export const slugUitTitel = (t: string): string =>
  t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
