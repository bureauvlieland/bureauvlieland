import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { looksLikeUblXml, ublFilenameFor, ublForPdf } from "./ublAttachment.ts";

const enc = (s: string) => new TextEncoder().encode(s);
const ubl = '<?xml version="1.0"?>\n<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2"><cbc:ID>1</cbc:ID></Invoice>';

Deno.test("UBL-factuur en -creditnota worden herkend, andere XML en PDF niet", () => {
  assert(looksLikeUblXml(enc(ubl)));
  assert(looksLikeUblXml(enc("\uFEFF" + ubl.replace("Invoice", "CreditNote").replace("Invoice-2", "CreditNote-2"))));
  assert(looksLikeUblXml(enc('<?xml version="1.0"?><ubl:Invoice xmlns:ubl="x">' + " ".repeat(40) + "</ubl:Invoice>")));
  assert(!looksLikeUblXml(enc('<?xml version="1.0"?><Order><Line/></Order>' + " ".repeat(40))));
  assert(!looksLikeUblXml(enc("%PDF-1.4 " + " ".repeat(60))));
  assert(!looksLikeUblXml(enc("<Invoice>")));
});

Deno.test("UBL wordt op bestandsnaam aan de PDF gekoppeld, anders alleen als hij de enige is", () => {
  const a = { filename: "F-2026-001.xml" };
  const b = { filename: "F-2026-002.XML" };
  assertEquals(ublForPdf("F-2026-002.pdf", [a, b]), b);
  assertEquals(ublForPdf("f-2026-001.PDF", [a, b]), a);
  assertEquals(ublForPdf("factuur.pdf", [a, b]), null);
  assertEquals(ublForPdf("factuur.pdf", [a]), a);
  assertEquals(ublForPdf("factuur.pdf", []), null);
});

Deno.test("bijlagenaam volgt de PDF", () => {
  assertEquals(ublFilenameFor("Factuur-123.pdf", "x"), "factuur-123.xml");
  assertEquals(ublFilenameFor(null, "Inkoopfactuur-123"), "Inkoopfactuur-123.xml");
});
