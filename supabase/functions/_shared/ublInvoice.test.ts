import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { buildInvoiceUbl, customerFromProject, groupLinesByVatRate, normalizeKvk, type UblLine } from "./ublInvoice.ts";

const supplier = { name: "Bureau Vlieland B.V.", kvk: "88285774", vatNumber: "NL864565045B01", iban: "", paymentTermDays: 14 };
const line = (q: number, u: number, r: number, e: number, v: number): UblLine => ({
  description: "x", quantity: q, unit_price_excl_vat: u, vat_rate: r, amount_excl_vat: e, vat_amount: v,
});

Deno.test("regels worden per btw-tarief samengevoegd, aantal x prijs klopt", () => {
  const g = groupLinesByVatRate([line(30, 17.3853, 9, 521.56, 46.94), line(1, 895.73, 9, 895.73, 80.62), line(30, 14.4628, 21, 433.88, 91.12), line(60, 2.58, 0, 154.8, 0)], "Eindfactuur 1");
  assertEquals(g.map((l) => [l.vat_rate, l.quantity, l.unit_price_excl_vat, l.amount_excl_vat, l.vat_amount]), [
    [0, 1, 154.8, 154.8, 0],
    [9, 1, 1417.29, 1417.29, 127.56],
    [21, 1, 433.88, 433.88, 91.12],
  ]);
});

Deno.test("factuurgegevens gaan voor op de contactgegevens", () => {
  const c = customerFromProject({ customer_name: "Jan", customer_company: "Kort", billing_company_name: "Kort B.V. ", billing_kvk_number: "12345678" });
  assertEquals(c.name, "Kort B.V.");
  assertEquals(customerFromProject({ customer_name: "Jan" }).name, "Jan");
});

Deno.test("klant krijgt KvK, btw-nummer en adres mee", () => {
  const xml = buildInvoiceUbl({ invoiceNumber: "F1", issueDate: "2026-12-07", isCredit: false, supplier, customer: { name: "A & B", kvk: "1234 5678", vatNumber: "nl 0012.34.567.b01", street: "Straat 1", postalCode: "8899 AA", city: "Vlieland" }, lines: [line(1, 100, 21, 100, 21)] });
  const klant = xml.split("<cac:AccountingCustomerParty>")[1].split("</cac:AccountingCustomerParty>")[0];
  assert(klant.includes('<cbc:CompanyID schemeID="0106">12345678</cbc:CompanyID>'));
  assert(klant.includes("NL001234567B01"));
  assert(klant.includes("Straat 1") && klant.includes("A &amp; B"));
  assert(xml.includes("<cbc:DueDate>2026-12-21</cbc:DueDate>"));
  assert(xml.includes('<cbc:PayableAmount currencyID="EUR">121.00</cbc:PayableAmount>'));
});

Deno.test("zonder geldig KvK-nummer geen lege KvK-velden", () => {
  assertEquals(normalizeKvk("onbekend"), "");
  const xml = buildInvoiceUbl({ invoiceNumber: "F2", issueDate: "2026-12-07", isCredit: true, supplier, customer: { name: "P" }, lines: [line(1, 10, 9, 10, 0.9)] });
  const klant = xml.split("<cac:AccountingCustomerParty>")[1].split("</cac:AccountingCustomerParty>")[0];
  assert(!klant.includes("0106"));
  assert(xml.includes("<CreditNote ") && !xml.includes("DueDate"));
});
