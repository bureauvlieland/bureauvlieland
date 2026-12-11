import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { valideerUitvraag } from "./index.ts";

const editieId = "6f1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d";
const evenementId = "7f1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d";
const regel = { editieId, kamertype: "Comfort", aantal: 5, bijdragePp: "60", toeslagEenpersoons: 30, aankomst: "2027-10-01", vertrek: "2027-10-03", verzorging: "halfpension" };

Deno.test("valideerUitvraag: een geldige uitvraag met standaardwaarden", () => {
  const v = valideerUitvraag({ partnerId: "hotel-zeezicht", evenementId, titel: "Fotografieweekend 2027", releasedatum: "2027-08-20", regels: [regel] });
  if (!v.ok) throw new Error(v.fout);
  assertEquals(v.uitvraag.regels[0], {
    editieId, roomTypeId: null, kamertype: "Comfort", maxBezetting: 2, aantal: 5, prijsPerNacht: null, bijdragePp: 60, toeslagEenpersoons: 30,
    verlengingPrijsPerNacht: null, maxExtraNachten: 0, btwTarief: 9, verzorging: "halfpension", aankomst: "2027-10-01", vertrek: "2027-10-03",
  });
  assertEquals(v.uitvraag.releasedatum, "2027-08-20");
});

Deno.test("valideerUitvraag: wijst onvolledige regels af met een leesbare fout", () => {
  assertEquals(valideerUitvraag({ partnerId: "", evenementId, titel: "x", regels: [regel] }), { ok: false, fout: "Kies een logiespartner" });
  assertEquals(valideerUitvraag({ partnerId: "p", evenementId, titel: "x", regels: [] }).ok, false);
  assertEquals(valideerUitvraag({ partnerId: "p", evenementId, titel: "x", regels: [{ ...regel, aantal: 0 }] }), { ok: false, fout: "Comfort: vul het aantal kamers in" });
  assertEquals(valideerUitvraag({ partnerId: "p", evenementId, titel: "x", regels: [{ ...regel, vertrek: "2027-10-01" }] }), { ok: false, fout: "Comfort: aankomst en vertrek kloppen niet" });
  assertEquals(valideerUitvraag({ partnerId: "p", evenementId, titel: "x", regels: [{ ...regel, verzorging: "all-in" }] }).ok && "logies_ontbijt", "logies_ontbijt");
});
