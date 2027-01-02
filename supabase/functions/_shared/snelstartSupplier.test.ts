import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import {
  parseRelatiecode,
  partnersSharingKvkWithoutRelatiecode,
  snelstartIbanMismatch,
  snelstartSupplierLabel,
  snelstartSupplierWarnings,
} from "./snelstartSupplier.ts";

const stortemelk = {
  id: "kampeerterrein-stortemelk",
  name: "Kampeerterrein Stortemelk",
  kvk_number: "41000561",
  iban: "NL17RABO0367603462",
  snelstart_relatiecode: null,
  snelstart_iban: null,
};
const bolder = {
  id: "de-bolder-kampeerterrein-stort",
  name: "De Bolder- Kampeerterrein Stortemelk",
  kvk_number: "41000561",
  iban: "NL93RABO0342439227",
  snelstart_relatiecode: 23,
  snelstart_iban: "NL93RABO0342439227",
};

Deno.test("leveranciersnummer: alleen een positief geheel getal", () => {
  assertEquals(parseRelatiecode("29"), 29);
  assertEquals(parseRelatiecode(""), null);
  assertEquals(parseRelatiecode("0"), null);
  assertEquals(parseRelatiecode("29a"), null);
  assertEquals(snelstartSupplierLabel({ snelstart_relatiecode: 29 }), "29");
  assertEquals(snelstartSupplierLabel(stortemelk), null);
});

Deno.test("IBAN-afwijking alleen tussen twee ingevulde nummers", () => {
  assertEquals(snelstartIbanMismatch(bolder), null);
  assertEquals(snelstartIbanMismatch(stortemelk), null);
  assertEquals(
    snelstartIbanMismatch({ iban: "NL17 RABO 0367 6034 62", snelstart_iban: "NL93RABO0342439227" }),
    { partnerIban: "NL17RABO0367603462", snelstartIban: "NL93RABO0342439227" },
  );
});

Deno.test("gedeeld KvK: de partner zonder nummer krijgt de waarschuwing", () => {
  const shared = partnersSharingKvkWithoutRelatiecode([stortemelk, bolder]);
  assertEquals(shared.get(stortemelk.id), [bolder.name]);
  assertEquals(shared.has(bolder.id), false);
  const w = snelstartSupplierWarnings(stortemelk, shared.get(stortemelk.id) ?? []);
  assertEquals(w.length, 1);
  assertEquals(w[0].includes("Zelfde KvK-nummer als De Bolder"), true);
  assertEquals(snelstartSupplierWarnings({ ...stortemelk, snelstart_relatiecode: 29 }, []), []);
});
