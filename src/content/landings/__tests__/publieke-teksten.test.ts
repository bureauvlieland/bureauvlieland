/**
 * Bewaking van de publieke teksten (docs/plan-website-2027.md, fase 2).
 *
 * De koers van december 2026: groepen van 20 tot 150 personen, geen chefs,
 * BBQ of high-end catering meer, geen partners bij naam, geen activiteiten
 * bij naam in vaste teksten (die komen uit de gepubliceerde bouwstenen). Deze
 * test leest de bron van de landingsteksten, llms.txt, de homepage-
 * componenten, het menu en de publieke pagina's, en eist dat de woorden die
 * met de oude koers verdwenen zijn niet terugkomen.
 *
 * Uitzonderingen staan expliciet: een echt klantcitaat (`quote`) mag een
 * BBQ noemen, en de pagina's over wadlopen en zeehondentochten mogen hun
 * eigen activiteit noemen. Beheer- en partnerschermen vallen buiten de test.
 */
import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";

const ROOT = process.cwd();

/** Woord of uitdrukking die nergens in de publieke teksten mag staan. */
const VERBODEN: Array<{ label: string; re: RegExp }> = [
  { label: "BBQ of barbecue", re: /\b(bbq|barbecue)\b/i },
  { label: "chef bij naam (Buurma)", re: /buurma/i },
  { label: "chef bij naam (Roland Bakker)", re: /roland bakker/i },
  { label: "haute cuisine", re: /haute\s*cuisine/i },
  { label: "high-end", re: /high[- ]end/i },
  { label: "privéchef", re: /priv[ée][- ]?chef/i },
  { label: "oude groepsgrootte (8 tot)", re: /\b8\s*(tot|-|–)\s*150\b/ },
  { label: "oude groepsgrootte (10 tot)", re: /\b10\s*(tot|-|–)\s*150\b/ },
  { label: "oude groepsgrootte (tot 200)", re: /\btot\s*200\s*(personen|gasten|deelnemers)/i },
  { label: "oude groepsgrootte (400 deelnemers)", re: /\b400\s*(personen|gasten|deelnemers)/i },
  { label: "partner bij naam (Island Events)", re: /island\s*events/i },
  { label: "partner bij naam (WestCord)", re: /westcord/i },
  { label: "partner bij naam (Paal 50)", re: /paal\s*50\b/i },
  { label: "gedachtestreepje", re: /—/ },
];

/** Bestanden met vaste publieke teksten. */
const BESTANDEN = [
  "public/llms.txt",
  "src/components/Footer.tsx",
  "src/components/Navigation.tsx",
  "src/components/navigation/MegaDropdown.tsx",
  "src/components/navigation/MobileNav.tsx",
  "src/components/ForWho.tsx",
  "src/components/werkwijze/RouteCards.tsx",
  "src/components/werkwijze/ProcessSteps.tsx",
  "src/lib/internalLinks.ts",
  "src/lib/requestForm.ts",
  "src/pages/Index.tsx",
  "src/pages/OnzeWerkwijze.tsx",
  "src/pages/VoorWie.tsx",
  "src/pages/Programmas.tsx",
  "src/pages/Partners.tsx",
  "src/pages/VeelgesteldeVragen.tsx",
  "src/pages/LogiesVlieland.tsx",
  "src/pages/Catering.tsx",
  "src/pages/CateringAanvragen.tsx",
  "src/pages/ActiviteitenVlieland.tsx",
  "src/pages/Evenementen.tsx",
  "src/pages/OverOns.tsx",
  "src/pages/Contact.tsx",
  "src/pages/Sitemap.tsx",
];

const MAPPEN = ["src/content/landings", "src/components/home", "src/components/catering"];

function* loop(dir: string): Generator<string> {
  for (const naam of readdirSync(dir)) {
    const p = join(dir, naam);
    if (statSync(p).isDirectory()) {
      if (naam !== "__tests__") yield* loop(p);
    } else if (/\.(tsx?|txt)$/.test(naam) && !/\.test\.tsx?$/.test(naam)) {
      yield p;
    }
  }
}

const bestanden = [
  ...BESTANDEN.map((p) => resolve(ROOT, p)),
  ...MAPPEN.flatMap((m) => [...loop(resolve(ROOT, m))]),
];

/** Haal regels weg die een klantcitaat zijn: `quote: { text: "…" }` of `text: "…", author:`. */
function zonderCitaten(bron: string): string {
  return bron.replace(/quote:\s*\{[\s\S]*?\},\n/g, "").replace(/<blockquote[\s\S]*?<\/blockquote>/g, "");
}

/** Haal commentaar en imports weg: commentaar beschrijft soms wat er wegging, en een bestandsnaam van een foto is geen publieke tekst. */
function zonderCommentaar(bron: string): string {
  return bron
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "")
    .replace(/^import\s.*$/gm, "");
}

describe("publieke teksten volgen de koers van 2027", () => {
  it("leest de bestanden die het bewaakt", () => {
    expect(bestanden.length).toBeGreaterThan(30);
  });

  for (const pad of bestanden) {
    const rel = relative(ROOT, pad);
    it(`${rel} noemt geen woorden van de oude koers`, () => {
      const bron = zonderCitaten(zonderCommentaar(readFileSync(pad, "utf8")));
      const treffers = VERBODEN.filter((v) => v.re.test(bron)).map((v) => {
        const m = bron.match(v.re);
        const i = m?.index ?? 0;
        return `${v.label}: …${bron.slice(Math.max(0, i - 40), i + 60).replace(/\s+/g, " ")}…`;
      });
      expect(treffers, treffers.join("\n")).toEqual([]);
    });
  }

  it("noemt in vaste teksten geen activiteiten bij naam, behalve op hun eigen pagina", () => {
    const activiteiten = /\b(blokart\w*|surfles\w*|powerkit\w*|paardrijd\w*|strandyoga|kookworkshop\w*|vliehors\s*expres)\b/i;
    const eigenPagina = /(wadlopen|zeehondentochten)-vlieland\.ts$/;
    const treffers: string[] = [];
    for (const pad of bestanden) {
      if (eigenPagina.test(pad)) continue;
      const bron = zonderCitaten(zonderCommentaar(readFileSync(pad, "utf8")));
      const m = bron.match(activiteiten);
      if (m) treffers.push(`${relative(ROOT, pad)}: ${m[0]}`);
    }
    expect(treffers, treffers.join("\n")).toEqual([]);
  });

  it("noemt de groepsgrootte als 20 tot 150 waar zij staat", () => {
    const llms = readFileSync(resolve(ROOT, "public/llms.txt"), "utf8");
    expect(llms).toMatch(/20 tot 150 personen/);
    const shared = readFileSync(resolve(ROOT, "src/content/landings/shared.ts"), "utf8");
    expect(shared).toMatch(/Van 20 tot 150 personen/);
  });
});
