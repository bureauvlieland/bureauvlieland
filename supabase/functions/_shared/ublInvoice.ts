// UBL-verkoopfactuur voor Snelstart, gedeeld door forward-bureau-invoice en
// forward-commission-invoice.
//
// Stuur KvK-nummer, btw-nummer en adres van de klant altijd mee als ze bekend
// zijn, zodat Snelstart de klant kan herkennen. Zonder die gegevens kwamen
// facturen op "Klant onbekend" (-2) terecht.
//
// De regels gaan per btw-tarief als één regel met aantal 1. Losse regels met
// een op centen afgeronde stukprijs tellen niet op tot het regelbedrag
// (30 x 17,39 is geen 521,56). Facturen met zulke regels kwamen in november
// 2026 zonder btw in Snelstart terecht.

export interface UblLine {
  description: string;
  quantity: number;
  unit_price_excl_vat: number;
  vat_rate: number;
  amount_excl_vat: number;
  vat_amount: number;
}

export interface UblParty {
  name: string;
  street?: string | null;
  postalCode?: string | null;
  city?: string | null;
  country?: string | null;
  kvk?: string | null;
  vatNumber?: string | null;
  email?: string | null;
}

export interface UblSupplier extends UblParty {
  iban: string;
  paymentTermDays: number;
}

export interface UblInvoiceParams {
  invoiceNumber: string;
  issueDate: string;
  dueDate?: string | null;
  note?: string | null;
  orderReference?: string | null;
  isCredit: boolean;
  supplier: UblSupplier;
  customer: UblParty;
  lines: UblLine[];
}

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
export const fmt = (n: number) => round2(n).toFixed(2);

export const xmlEscape = (s: string | null | undefined): string =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

export const addDays = (isoDate: string, days: number): string => {
  const d = new Date(isoDate);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

const clean = (s: string | null | undefined): string => String(s ?? "").trim();

/** Alleen een geldig KvK-nummer (8 cijfers); anders leeg. */
export const normalizeKvk = (s: string | null | undefined): string => {
  const digits = clean(s).replace(/\D/g, "");
  return digits.length === 8 ? digits : "";
};

/** Btw-nummer zonder spaties en punten, in hoofdletters. */
export const normalizeVat = (s: string | null | undefined): string =>
  clean(s).replace(/[\s.\-]/g, "").toUpperCase();

export interface ProjectCustomerLike {
  customer_name?: string | null;
  customer_company?: string | null;
  customer_email?: string | null;
  billing_company_name?: string | null;
  billing_kvk_number?: string | null;
  billing_vat_number?: string | null;
  billing_address_street?: string | null;
  billing_address_postal?: string | null;
  billing_address_city?: string | null;
  billing_country?: string | null;
  billing_contact_email?: string | null;
}

/** De debiteur van een projectfactuur: factuurgegevens gaan voor. */
export function customerFromProject(p: ProjectCustomerLike): UblParty {
  return {
    name: clean(p.billing_company_name) || clean(p.customer_company) || clean(p.customer_name) || "Onbekend",
    street: clean(p.billing_address_street),
    postalCode: clean(p.billing_address_postal),
    city: clean(p.billing_address_city),
    country: clean(p.billing_country) || "NL",
    kvk: p.billing_kvk_number,
    vatNumber: p.billing_vat_number,
    email: clean(p.billing_contact_email) || clean(p.customer_email),
  };
}

/** Eén regel per btw-tarief, aantal 1, zodat aantal x prijs altijd klopt. */
export function groupLinesByVatRate(lines: UblLine[], label: string): UblLine[] {
  const byRate = new Map<number, { excl: number; vat: number }>();
  for (const l of lines) {
    const rate = round2(Number(l.vat_rate) || 0);
    const cur = byRate.get(rate) ?? { excl: 0, vat: 0 };
    cur.excl = round2(cur.excl + (Number(l.amount_excl_vat) || 0));
    cur.vat = round2(cur.vat + (Number(l.vat_amount) || 0));
    byRate.set(rate, cur);
  }
  return [...byRate.entries()]
    .filter(([, t]) => t.excl !== 0 || t.vat !== 0)
    .sort((a, b) => a[0] - b[0])
    .map(([rate, t]) => ({
      description: `${label}, btw ${fmt(rate)}%`,
      quantity: 1,
      unit_price_excl_vat: t.excl,
      vat_rate: rate,
      amount_excl_vat: t.excl,
      vat_amount: t.vat,
    }));
}

function partyXml(p: UblParty): string {
  const kvk = normalizeKvk(p.kvk);
  const vat = normalizeVat(p.vatNumber);
  const email = clean(p.email);
  const country = clean(p.country) || "NL";
  const endpoint = kvk
    ? `<cbc:EndpointID schemeID="0106">${kvk}</cbc:EndpointID>`
    : email
      ? `<cbc:EndpointID schemeID="EM">${xmlEscape(email)}</cbc:EndpointID>`
      : "";
  const street = clean(p.street);
  const city = clean(p.city);
  const postal = clean(p.postalCode);
  const parts = [
    endpoint,
    kvk ? `<cac:PartyIdentification><cbc:ID schemeID="0106">${kvk}</cbc:ID></cac:PartyIdentification>` : "",
    `<cac:PartyName><cbc:Name>${xmlEscape(p.name)}</cbc:Name></cac:PartyName>`,
    `<cac:PostalAddress>${street ? `<cbc:StreetName>${xmlEscape(street)}</cbc:StreetName>` : ""}${
      city ? `<cbc:CityName>${xmlEscape(city)}</cbc:CityName>` : ""
    }${postal ? `<cbc:PostalZone>${xmlEscape(postal)}</cbc:PostalZone>` : ""}<cac:Country><cbc:IdentificationCode>${xmlEscape(country)}</cbc:IdentificationCode></cac:Country></cac:PostalAddress>`,
    vat
      ? `<cac:PartyTaxScheme><cbc:CompanyID>${xmlEscape(vat)}</cbc:CompanyID><cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme></cac:PartyTaxScheme>`
      : "",
    `<cac:PartyLegalEntity><cbc:RegistrationName>${xmlEscape(p.name)}</cbc:RegistrationName>${
      kvk ? `<cbc:CompanyID schemeID="0106">${kvk}</cbc:CompanyID>` : ""
    }</cac:PartyLegalEntity>`,
    email ? `<cac:Contact><cbc:ElectronicMail>${xmlEscape(email)}</cbc:ElectronicMail></cac:Contact>` : "",
  ];
  return `<cac:Party>\n      ${parts.filter(Boolean).join("\n      ")}\n    </cac:Party>`;
}

/** Bedragen zijn altijd positief; een creditnota is een ander documenttype. */
export function buildInvoiceUbl(params: UblInvoiceParams): string {
  const { invoiceNumber, issueDate, dueDate, note, orderReference, isCredit, supplier, customer, lines } = params;
  const docTag = isCredit ? "CreditNote" : "Invoice";
  const lineTag = isCredit ? "CreditNoteLine" : "InvoiceLine";
  const qtyTag = isCredit ? "CreditedQuantity" : "InvoicedQuantity";
  const typeTag = isCredit ? "CreditNoteTypeCode" : "InvoiceTypeCode";
  const category = (rate: number) => (rate === 0 ? "E" : "S");

  const totalExcl = round2(lines.reduce((s, l) => s + l.amount_excl_vat, 0));
  const totalTax = round2(lines.reduce((s, l) => s + l.vat_amount, 0));
  const totalIncl = round2(totalExcl + totalTax);

  const byRate = new Map<number, { taxable: number; tax: number }>();
  for (const l of lines) {
    const cur = byRate.get(l.vat_rate) ?? { taxable: 0, tax: 0 };
    cur.taxable = round2(cur.taxable + l.amount_excl_vat);
    cur.tax = round2(cur.tax + l.vat_amount);
    byRate.set(l.vat_rate, cur);
  }

  const taxSubtotals = [...byRate.entries()].map(([rate, t]) => `
    <cac:TaxSubtotal>
      <cbc:TaxableAmount currencyID="EUR">${fmt(t.taxable)}</cbc:TaxableAmount>
      <cbc:TaxAmount currencyID="EUR">${fmt(t.tax)}</cbc:TaxAmount>
      <cac:TaxCategory>
        <cbc:ID>${category(rate)}</cbc:ID>
        <cbc:Percent>${fmt(rate)}</cbc:Percent>${rate === 0 ? "\n        <cbc:TaxExemptionReason>Btw 0% of vrijgesteld</cbc:TaxExemptionReason>" : ""}
        <cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme>
      </cac:TaxCategory>
    </cac:TaxSubtotal>`).join("");

  const lineXml = lines.map((l, i) => `
  <cac:${lineTag}>
    <cbc:ID>${i + 1}</cbc:ID>
    <cbc:${qtyTag} unitCode="EA">${fmt(l.quantity)}</cbc:${qtyTag}>
    <cbc:LineExtensionAmount currencyID="EUR">${fmt(l.amount_excl_vat)}</cbc:LineExtensionAmount>
    <cac:Item>
      <cbc:Name>${xmlEscape(l.description || "Dienst")}</cbc:Name>
      <cac:ClassifiedTaxCategory>
        <cbc:ID>${category(l.vat_rate)}</cbc:ID>
        <cbc:Percent>${fmt(l.vat_rate)}</cbc:Percent>
        <cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme>
      </cac:ClassifiedTaxCategory>
    </cac:Item>
    <cac:Price><cbc:PriceAmount currencyID="EUR">${fmt(l.unit_price_excl_vat)}</cbc:PriceAmount></cac:Price>
  </cac:${lineTag}>`).join("");

  const issue = issueDate.slice(0, 10);
  const due = (dueDate ? dueDate.slice(0, 10) : "") || addDays(issue, supplier.paymentTermDays);

  return `<?xml version="1.0" encoding="UTF-8"?>
<${docTag} xmlns="urn:oasis:names:specification:ubl:schema:xsd:${docTag}-2"
  xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2"
  xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">
  <cbc:CustomizationID>urn:cen.eu:en16931:2017#compliant#urn:fdc:nen.nl:nlcius:v1.0</cbc:CustomizationID>
  <cbc:ProfileID>urn:fdc:peppol.eu:2017:poacc:billing:01:1.0</cbc:ProfileID>
  <cbc:ID>${xmlEscape(invoiceNumber)}</cbc:ID>
  <cbc:IssueDate>${issue}</cbc:IssueDate>${isCredit ? "" : `\n  <cbc:DueDate>${due}</cbc:DueDate>`}
  <cbc:${typeTag}>${isCredit ? "381" : "380"}</cbc:${typeTag}>${note ? `\n  <cbc:Note>${xmlEscape(note)}</cbc:Note>` : ""}
  <cbc:DocumentCurrencyCode>EUR</cbc:DocumentCurrencyCode>${orderReference ? `\n  <cac:OrderReference><cbc:ID>${xmlEscape(orderReference)}</cbc:ID></cac:OrderReference>` : ""}
  <cac:AccountingSupplierParty>
    ${partyXml(supplier)}
  </cac:AccountingSupplierParty>
  <cac:AccountingCustomerParty>
    ${partyXml(customer)}
  </cac:AccountingCustomerParty>
  <cac:PaymentMeans>
    <cbc:PaymentMeansCode>30</cbc:PaymentMeansCode>
    <cbc:PaymentID>${xmlEscape(invoiceNumber)}</cbc:PaymentID>${supplier.iban ? `\n    <cac:PayeeFinancialAccount><cbc:ID>${xmlEscape(supplier.iban)}</cbc:ID></cac:PayeeFinancialAccount>` : ""}
  </cac:PaymentMeans>
  <cac:PaymentTerms><cbc:Note>Betaling binnen ${supplier.paymentTermDays} dagen</cbc:Note></cac:PaymentTerms>
  <cac:TaxTotal>
    <cbc:TaxAmount currencyID="EUR">${fmt(totalTax)}</cbc:TaxAmount>${taxSubtotals}
  </cac:TaxTotal>
  <cac:LegalMonetaryTotal>
    <cbc:LineExtensionAmount currencyID="EUR">${fmt(totalExcl)}</cbc:LineExtensionAmount>
    <cbc:TaxExclusiveAmount currencyID="EUR">${fmt(totalExcl)}</cbc:TaxExclusiveAmount>
    <cbc:TaxInclusiveAmount currencyID="EUR">${fmt(totalIncl)}</cbc:TaxInclusiveAmount>
    <cbc:PayableAmount currencyID="EUR">${fmt(totalIncl)}</cbc:PayableAmount>
  </cac:LegalMonetaryTotal>${lineXml}
</${docTag}>`;
}

/** base64 van een UTF-8-tekst, voor de Mailjet-bijlage. */
export function base64FromString(s: string): string {
  const bytes = new TextEncoder().encode(s);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

/** Bedrijfsgegevens van Bureau Vlieland uit app_settings. */
// deno-lint-ignore no-explicit-any
export async function loadUblSupplier(supabase: any): Promise<UblSupplier> {
  const read = async (id: string, fallback: string): Promise<string> => {
    const { data } = await supabase.from("app_settings").select("value").eq("id", id).maybeSingle();
    const v = data?.value as unknown;
    if (typeof v === "string" && v) return v.replace(/^"|"$/g, "");
    if (typeof v === "number") return String(v);
    return fallback;
  };
  return {
    name: await read("bureau_legal_name", "Bureau Vlieland"),
    street: await read("bureau_street", ""),
    postalCode: await read("bureau_postal_code", ""),
    city: await read("bureau_city", ""),
    country: "NL",
    kvk: await read("bureau_kvk_number", ""),
    vatNumber: await read("bureau_vat_number", ""),
    iban: await read("bureau_iban", ""),
    paymentTermDays: Number(await read("bureau_payment_term_days", "14")) || 14,
  };
}
