import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { bouwPortaalView, kanBetalen } from "./index.ts";
import type { Bestelling } from "../_shared/bestelling.ts";

const nu = new Date("2027-01-10T12:00:00Z");

Deno.test("kanBetalen: alleen onbetaald, binnen de termijn en met een bedrag", () => {
  assertEquals(kanBetalen({ status: "wacht_op_betaling", betaaltermijn_tot: "2027-01-12T00:00:00Z", totaal: 100 }, nu), true);
  assertEquals(kanBetalen({ status: "wacht_op_betaling", betaaltermijn_tot: "2027-01-09T00:00:00Z", totaal: 100 }, nu), false);
  assertEquals(kanBetalen({ status: "betaald", betaaltermijn_tot: null, totaal: 100 }, nu), false);
  assertEquals(kanBetalen({ status: "gereserveerd", betaaltermijn_tot: null, totaal: 0 }, nu), false);
});

const bestelling: Bestelling = {
  id: "b1", editie_id: "e1", nummer: "BE-2701-0001", koper_naam: "Anne", koper_email: "anne@example.org", koper_telefoon: null,
  aantal_personen: 1, status: "betaald", gereserveerd_tot: null, betaaltermijn_tot: null, herinnerd_op: null, totaal: "254.00", korting: 0,
  kortingscode_id: null, portaal_token: "a".repeat(32), factuur_id: null, dieet: null, opmerkingen: null, boot_antwoord: null,
  doeksen_code: "DOEKSEN30", betaald_at: "2027-01-10T11:00:00Z", tickets_verzonden_at: null, created_at: "2027-01-10T10:00:00Z",
  edities: {
    id: "e1", naam: null, begin_datum: "2027-03-12", eind_datum: "2027-03-14", doeksen_code: null, doeksen_codes: [], doeksen_tekst: null, project_id: null,
    evenementen: { id: "ev", titel: "Filmweekend", slug: "filmweekend", organisatoren: { naam: "Podium", afzender_naam: null, antwoord_email: null, voorwaarden_url: null } },
  },
  regels: [{ id: "r1", soort: "ticket", ticketsoort_id: "t1", optie_id: null, pool_id: null, omschrijving: "Weekend", aantal: 1, prijs_per_stuk: 254, btw_tarief: 9, bedrag: 254, verkoper: "organisator", sort_order: 0 }],
  tickets: [{ id: "tk1", bestelregel_id: "r1", ticketsoort_id: "t1", naam: null, code: "ABC123DEF456", status: "geldig" }],
};

Deno.test("bouwPortaalView: betaald toont tickets, boot met code en geen bankgegevens", () => {
  const v = bouwPortaalView(bestelling, { bank: { iban: "NL00", begunstigde: "BV" }, factuurnummer: "270001", laatsteBetaling: null, nu });
  assertEquals(v.tickets.length, 1);
  assertEquals(v.tickets[0].omschrijving, "Weekend");
  assertEquals(v.boot?.code, "DOEKSEN30");
  assertEquals(v.overschrijving, null);
  assertEquals(v.kanBetalen, false);
  assertEquals(v.editie?.datumTekst, "12 maart 2027 tot en met 14 maart 2027");
});

Deno.test("bouwPortaalView: onbetaald toont geen tickets maar wel hoe over te maken", () => {
  const b = { ...bestelling, status: "wacht_op_betaling", betaaltermijn_tot: "2027-01-12T10:00:00Z", tickets: [] };
  const v = bouwPortaalView(b, { bank: { iban: "NL91ABNA0417164300", begunstigde: "Bureau Vlieland B.V." }, factuurnummer: null, laatsteBetaling: null, nu });
  assertEquals(v.tickets, []);
  assertEquals(v.kanBetalen, true);
  assertEquals(v.overschrijving?.kenmerk, "BE-2701-0001");
  assertEquals(v.overschrijving?.bedrag, 254);
  assertEquals(typeof v.overschrijving?.epcPayload, "string");
});
