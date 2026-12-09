import { describe, expect, it } from "vitest";
import {
  accommodationFromTemplate,
  accommodationPhrase,
  BUDGET_BANDS,
  budgetBandLabel,
  describeRequest,
  isBudgetBand,
  needsFromTemplate,
  parseAccommodationParam,
  parseEventTypeParam,
  parseNeedsParam,
  summaryForNotes,
  wishesFromTemplate,
} from "@/lib/requestForm";
import type { ProgramTemplate } from "@/types/programTemplate";

const block = (name: string, category: string) => ({ name, category }) as unknown as NonNullable<ProgramTemplate["items"]>[number]["block"];

const template: ProgramTemplate = {
  id: "eilanddag-compleet",
  name: "Eilanddag compleet",
  description: null,
  short_description: null,
  duration_days: 2,
  target_group: "Teams van 10 tot 40",
  image_url: null,
  indicative_price_pp: 95,
  is_published: true,
  sort_order: 1,
  items: [
    { id: "3", template_id: "t", block_id: "c", day_index: 1, preferred_time: null, notes: null, sort_order: 0, block: block("Strand-BBQ", "catering") },
    { id: "1", template_id: "t", block_id: "a", day_index: 0, preferred_time: null, notes: null, sort_order: 1, block: block("Wadexcursie", "excursies") },
    { id: "2", template_id: "t", block_id: "b", day_index: 0, preferred_time: null, notes: null, sort_order: 0, block: block("Veerboot", "vervoer") },
    { id: "4", template_id: "t", block_id: "d", day_index: 0, preferred_time: null, notes: null, sort_order: 2, block: block("Organisatiefee", "services") },
  ],
};

describe("parseNeedsParam", () => {
  it("leest vinkjes en oude namen, zonder dubbelen", () => {
    expect(parseNeedsParam("eten,overnachting")).toEqual(["eten"]);
    expect(parseNeedsParam("catering, logies, Eten")).toEqual(["eten"]);
    expect(parseNeedsParam("boot")).toEqual(["vervoer"]);
    expect(parseNeedsParam("onzin")).toEqual([]);
    expect(parseNeedsParam(null)).toEqual([]);
  });
});

describe("parseAccommodationParam", () => {
  it("zet de overnachtingsvraag op ja bij 'overnachting' of het oude 'logies'", () => {
    expect(parseAccommodationParam("eten,overnachting")).toBe(true);
    expect(parseAccommodationParam("Logies")).toBe(true);
    expect(parseAccommodationParam("eten,boot")).toBe(false);
    expect(parseAccommodationParam(null)).toBe(false);
  });
});

describe("budget", () => {
  it("kent de bandbreedtes en 'weet ik nog niet' als geldig antwoord", () => {
    expect(BUDGET_BANDS.map((b) => b.key)).toEqual(["tot_100", "100_250", "250_450", "boven_450", "onbekend"]);
    expect(isBudgetBand("250_450")).toBe(true);
    expect(isBudgetBand("onbekend")).toBe(true);
    expect(isBudgetBand("")).toBe(false);
    expect(isBudgetBand("veel")).toBe(false);
    expect(budgetBandLabel("100_250")).toBe("€ 100 tot € 250 per persoon");
    expect(budgetBandLabel(null)).toBeNull();
  });
});

describe("accommodationPhrase", () => {
  it("beschrijft de overnachtingsvraag in één zinsdeel", () => {
    expect(accommodationPhrase(true, 2)).toBe("met overnachting, 2 nachten");
    expect(accommodationPhrase(true, 1)).toBe("met overnachting, 1 nacht");
    expect(accommodationPhrase(true, null)).toBe("met overnachting");
    expect(accommodationPhrase(false)).toBe("dagprogramma zonder overnachting");
    expect(accommodationPhrase(undefined)).toBeNull();
  });
});

describe("parseEventTypeParam", () => {
  it("accepteert alleen bekende soorten", () => {
    expect(parseEventTypeParam("Heisessie")).toBe("heisessie");
    expect(parseEventTypeParam("feestje")).toBeNull();
    expect(parseEventTypeParam(undefined)).toBeNull();
  });
});

describe("needsFromTemplate", () => {
  it("leidt de vinkjes af uit de categorieën en de duur, in vaste volgorde", () => {
    expect(needsFromTemplate(template)).toEqual(["activiteiten", "eten", "vervoer"]);
    expect(needsFromTemplate({ duration_days: 1, items: [template.items![1]] })).toEqual(["activiteiten"]);
    expect(needsFromTemplate({ duration_days: 1, items: [] })).toEqual([]);
  });

  it("zet de overnachtingsvraag op ja bij een meerdaags voorbeeld", () => {
    expect(accommodationFromTemplate(template)).toBe(true);
    expect(accommodationFromTemplate({ duration_days: 1 })).toBe(false);
  });
});

describe("wishesFromTemplate", () => {
  it("zet het voorbeeld per dag in de wensen, op volgorde", () => {
    const text = wishesFromTemplate(template);
    expect(text).toContain("Eilanddag compleet (2 dagen)");
    expect(text).toContain("Dag 1: Veerboot, Wadexcursie, Organisatiefee");
    expect(text).toContain("Dag 2: Strand-BBQ");
    expect(text.endsWith("Graag aanpassen aan onze groep:")).toBe(true);
  });

  it("laat 'Dag' weg bij één dag", () => {
    const text = wishesFromTemplate({ name: "Middag", duration_days: 1, items: [template.items![1]] });
    expect(text).toContain("Middag (1 dag)");
    expect(text).toContain("\nWadexcursie\n");
    expect(text).not.toContain("Dag 1");
  });
});

describe("describeRequest en summaryForNotes", () => {
  it("maakt één regel voor de admin en een korte kop voor de notities", () => {
    const input = { programType: "zakelijk" as const, eventType: "heisessie", needs: ["activiteiten", "eten"] as const, periodText: "voorjaar 2027", templateName: "Eilanddag compleet" };
    expect(describeRequest({ ...input, needs: [...input.needs] })).toBe(
      "Maatwerk zakelijk · Heisessie / MT-dag · activiteiten, eten en drinken · periode: voorjaar 2027 · voorbeeld: Eilanddag compleet",
    );
    expect(summaryForNotes({ ...input, needs: [...input.needs] })).toBe("Soort: Heisessie / MT-dag\nGewenst: activiteiten, eten en drinken\nPeriode: voorjaar 2027");
  });

  it("zet overnachting en budget vooraan in de regel en de notities", () => {
    const input = { programType: "zakelijk" as const, eventType: "bedrijfsuitje", needs: ["activiteiten"] as const, wantsAccommodation: true, nights: 2, budgetBand: "100_250" };
    expect(describeRequest({ ...input, needs: [...input.needs] })).toBe(
      "Maatwerk zakelijk · Bedrijfsuitje · met overnachting, 2 nachten · budget € 100 tot € 250 per persoon · activiteiten",
    );
    expect(summaryForNotes({ ...input, needs: [...input.needs] })).toBe(
      "Soort: Bedrijfsuitje\nOvernachting: ja, 2 nachten\nBudget: € 100 tot € 250 per persoon\nGewenst: activiteiten",
    );
    expect(describeRequest({ programType: "prive", eventType: null, needs: [], wantsAccommodation: false, budgetBand: "onbekend" })).toBe(
      "Maatwerk prive · dagprogramma zonder overnachting · budget weet ik nog niet, graag advies",
    );
    expect(summaryForNotes({ programType: "prive", eventType: null, needs: [], wantsAccommodation: false })).toBe("Overnachting: nee, dagprogramma");
  });

  it("laat lege onderdelen weg", () => {
    expect(describeRequest({ programType: "prive", eventType: null, needs: [] })).toBe("Maatwerk prive");
    expect(summaryForNotes({ programType: "prive", eventType: null, needs: [] })).toBe("");
  });
});
