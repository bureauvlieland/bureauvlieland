import { assertEquals, assertStringIncludes } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { replaceVariables } from "../_shared/email-templates.ts";
import { describeGroup } from "./index.ts";

// ── Het echte klantsjabloon uit de migratie ───────────────────────────────
// De bevestiging belooft wat de site belooft (plan website 2027, fase 1): wij
// laten meestal binnen een paar werkdagen weten hoe wij verder helpen, zelf of via een
// eilandpartner; bij een bruiloft regelen onze partners het. De test rendert
// het sjabloon zoals de edge function dat doet.

// De laatste migratie die het hele sjabloon zet (11 december 2026: geen harde termijn meer).
const MIGRATIE = new URL("../../migrations/20261218100000_logies-aanvraag-kort-formulier.sql", import.meta.url);

function laadKlantSjabloon(): string {
  const sql = Deno.readTextFileSync(MIGRATIE);
  const m = sql.match(/body_html = \$body\$([\s\S]*?)\$body\$,\s*variables = '\[[^\]]*\]'::jsonb,\s*updated_at = now\(\)\s*where id = 'program_request_customer'/);
  if (!m) throw new Error("Sjabloon program_request_customer niet gevonden in de migratie");
  return m[1];
}

const KLANT_SJABLOON = laadKlantSjabloon();

const basis = {
  customer_name: "Anna de Vries",
  selected_date: "vrijdag 12 juni 2027",
  number_of_people: "32",
  coordinated_items: "",
  self_arranged_items: "",
  notes: "",
  portal_url: "",
};

Deno.test("describeGroup: overnachting en budget in één regel", () => {
  assertEquals(describeGroup({ wantsAccommodation: true, nights: 2, budgetBand: "€ 100 tot € 250 per persoon" }), {
    accommodation: "ja, 2 nachten",
    budget: "€ 100 tot € 250 per persoon",
    groupDetails: "overnachting ja, 2 nachten · budget € 100 tot € 250 per persoon",
  });
  assertEquals(describeGroup({ wantsAccommodation: true, nights: 1 }).accommodation, "ja, 1 nacht");
  assertEquals(describeGroup({ wantsAccommodation: false, budgetBand: "Weet ik nog niet, graag advies" }), {
    accommodation: "nee, dagprogramma",
    budget: "Weet ik nog niet, graag advies",
    groupDetails: "overnachting nee, dagprogramma · budget weet ik nog niet, graag advies",
  });
});

Deno.test("describeGroup: oude ingangen zonder de vragen geven een lege regel", () => {
  assertEquals(describeGroup({}), { accommodation: "", budget: "", groupDetails: "" });
  assertEquals(describeGroup({ wantsAccommodation: null, budgetBand: null }).groupDetails, "");
});

Deno.test("bevestiging: één tekst voor iedereen, zelf of via een eilandpartner", () => {
  const html = replaceVariables(KLANT_SJABLOON, { ...basis, accommodation: "ja, 2 nachten", budget: "€ 100 tot € 250 per persoon", is_wedding: "" });
  assertStringIncludes(html, "laten u meestal binnen een paar werkdagen weten hoe wij u verder helpen");
  assertStringIncludes(html, "via een van onze vaste eilandpartners");
  assertStringIncludes(html, "<strong>Overnachting:</strong> ja, 2 nachten");
  assertStringIncludes(html, "<strong>Budgetindicatie:</strong> € 100 tot € 250 per persoon");
  assertEquals(html.includes("bruiloft"), false);
  assertEquals(html.includes("voorstel op maat"), false);
  // Geen partner bij naam in de mail aan de klant.
  for (const naam of ["Island Events", "WestCord", "Paal 50"]) assertEquals(html.includes(naam), false, naam);
});

Deno.test("bevestiging: bij een bruiloft regelen onze partners het", () => {
  const html = replaceVariables(KLANT_SJABLOON, { ...basis, accommodation: "", budget: "", is_wedding: "ja" });
  assertStringIncludes(html, "uw bruiloft op Vlieland");
  assertStringIncludes(html, "samen met onze partners op Vlieland");
  assertStringIncludes(html, "hoort u van ons of van onze partner");
  assertEquals(html.includes("eigen voorstel"), false);
  // Zonder overnachting en budget vallen de regels weg.
  assertEquals(html.includes("Overnachting:"), false);
  assertEquals(html.includes("Budgetindicatie:"), false);
});

Deno.test("bevestiging: geen onverwerkte placeholders of conditionals", () => {
  const html = replaceVariables(KLANT_SJABLOON, { ...basis, accommodation: "", budget: "", is_wedding: "" });
  assertEquals(/\{\{/.test(html), false, html.match(/\{\{[^}]*\}\}/g)?.join(", "));
});
