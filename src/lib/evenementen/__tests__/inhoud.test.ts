import { describe, expect, it } from "vitest";
import { faqUitTekst, faqNaarTekst, lijstUitTekst, schemaNaarTekst, schemaUitTekst, slugUitTitel, verhaalUitTekst } from "../inhoud";

describe("inhoud van een evenementpagina", () => {
  it("verhaal: eerste alinea is de intro", () => {
    const v = verhaalUitTekst("Drie dagen film.\n\nMet gasten.\n\nEn de zee.", "  ");
    expect(v).toEqual({ intro: "Drie dagen film.", alineas: ["Met gasten.", "En de zee."], quote: null });
  });

  it("lijst: één punt per regel, opsommingstekens weg", () => {
    expect(lijstUitTekst("- Twee nachten\n• Ontbijt\n\nPasse-partout")).toEqual(["Twee nachten", "Ontbijt", "Passe-partout"]);
  });

  it("faq: vraag en antwoord per blok, heen en terug", () => {
    const items = faqUitTekst("Zit de boot erbij?\nNee, u boekt zelf.\n\nKan ik annuleren?\nTot twee weken vooraf.");
    expect(items).toHaveLength(2);
    expect(items[1]).toEqual({ vraag: "Kan ik annuleren?", antwoord: "Tot twee weken vooraf." });
    expect(faqUitTekst(faqNaarTekst(items))).toEqual(items);
  });

  it("schema: datumregel begint een dag, tijd en toelichting zijn optioneel", () => {
    const dagen = schemaUitTekst("2027-03-12\n19.30 Opening: welkom met een drankje\nFilm 1\n\n2027-03-13\n10:00 Ontbijt");
    expect(dagen).toHaveLength(2);
    expect(dagen[0].items).toEqual([
      { tijd: "19:30", titel: "Opening", tekst: "welkom met een drankje" },
      { tijd: null, titel: "Film 1", tekst: null },
    ]);
    expect(schemaUitTekst(schemaNaarTekst(dagen))).toEqual(dagen);
  });

  it("slug: kleine letters, geen accenten", () => {
    expect(slugUitTitel("Vlieland Filmweekend: Editie één!")).toBe("vlieland-filmweekend-editie-een");
  });
});
