import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { kamerlijstZichtbaar, valideerAntwoord } from "./index.ts";

const id = "6f1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d";

Deno.test("valideerAntwoord: toezeggen en weigeren nemen geen aantallen mee, aanpassen wel", () => {
  const toe = valideerAntwoord({ allotmentId: id, antwoord: "toezeggen", aantal: 3, bericht: " Graag. " });
  if (!toe.ok) throw new Error(toe.fout);
  assertEquals(toe.antwoord, { allotmentId: id, antwoord: "toezeggen", aantal: null, bijdragePp: null, toeslagEenpersoons: null, bericht: "Graag." });
  const aan = valideerAntwoord({ allotmentId: id, antwoord: "aanpassen", aantal: "4", bijdragePp: "62.5", toeslagEenpersoons: "" });
  if (!aan.ok) throw new Error(aan.fout);
  assertEquals(aan.antwoord.aantal, 4);
  assertEquals(aan.antwoord.bijdragePp, 62.5);
  assertEquals(aan.antwoord.toeslagEenpersoons, null);
});

Deno.test("valideerAntwoord: aanpassen zonder aantal of met kromme prijs wordt afgewezen", () => {
  assertEquals(valideerAntwoord({ allotmentId: id, antwoord: "aanpassen" }), { ok: false, fout: "Vul het aantal kamers in dat u kunt toezeggen" });
  assertEquals(valideerAntwoord({ allotmentId: id, antwoord: "aanpassen", aantal: 2, bijdragePp: -1 }), { ok: false, fout: "De prijs per persoon per nacht klopt niet" });
  assertEquals(valideerAntwoord({ allotmentId: id, antwoord: "misschien" }), { ok: false, fout: "Kies toezeggen, aanpassen of weigeren" });
});

Deno.test("kamerlijstZichtbaar: na de releasedatum, na vrijgeven of als het bureau de lijst stuurde", () => {
  assertEquals(kamerlijstZichtbaar({ status: "toegezegd", releasedatum: "2027-08-20", kamerlijst_verzonden_at: null }, "2027-08-19"), false);
  assertEquals(kamerlijstZichtbaar({ status: "toegezegd", releasedatum: "2027-08-20", kamerlijst_verzonden_at: null }, "2027-08-20"), true);
  assertEquals(kamerlijstZichtbaar({ status: "vrijgegeven", releasedatum: null, kamerlijst_verzonden_at: null }, "2027-01-01"), true);
  assertEquals(kamerlijstZichtbaar({ status: "toegezegd", releasedatum: null, kamerlijst_verzonden_at: "2027-01-01T00:00:00Z" }, "2027-01-01"), true);
});
