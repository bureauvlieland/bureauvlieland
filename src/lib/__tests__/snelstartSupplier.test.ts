import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  parseRelatiecode,
  partnersSharingKvkWithoutRelatiecode,
  snelstartIbanMismatch,
  snelstartSupplierLabel,
  snelstartSupplierWarnings,
} from "@/lib/snelstartSupplier";

// De twee partners uit het incident van 26013731: zelfde KvK, ander IBAN.
const stortemelk = {
  id: "kampeerterrein-stortemelk",
  name: "Kampeerterrein Stortemelk",
  kvk_number: "41000561",
  iban: "NL17RABO0367603462",
  snelstart_relatiecode: null as number | null,
  snelstart_iban: null as string | null,
};
const bolder = {
  id: "de-bolder-kampeerterrein-stort",
  name: "De Bolder- Kampeerterrein Stortemelk",
  kvk_number: "41000561",
  iban: "NL93RABO0342439227",
  snelstart_relatiecode: 23,
  snelstart_iban: "NL93RABO0342439227",
};

describe("leveranciersnummer invoeren", () => {
  it("accepteert alleen een positief geheel getal", () => {
    expect(parseRelatiecode("29")).toBe(29);
    expect(parseRelatiecode(" 29 ")).toBe(29);
    expect(parseRelatiecode(23)).toBe(23);
    expect(parseRelatiecode("")).toBeNull();
    expect(parseRelatiecode("0")).toBeNull();
    expect(parseRelatiecode("-1")).toBeNull();
    expect(parseRelatiecode("29a")).toBeNull();
    expect(parseRelatiecode("2.5")).toBeNull();
    expect(parseRelatiecode(null)).toBeNull();
  });

  it("geeft het nummer als tekst voor mail en scherm, of niets", () => {
    expect(snelstartSupplierLabel({ ...stortemelk, snelstart_relatiecode: 29 })).toBe("29");
    expect(snelstartSupplierLabel(stortemelk)).toBeNull();
    expect(snelstartSupplierLabel({ snelstart_relatiecode: 0 })).toBeNull();
  });
});

describe("IBAN-controle tegen de leverancierskaart in SnelStart", () => {
  it("meldt een verschil tussen twee ingevulde IBAN's, ongeacht spaties en kleine letters", () => {
    expect(
      snelstartIbanMismatch({ iban: "NL17 RABO 0367 6034 62", snelstart_iban: "nl93rabo0342439227" }),
    ).toEqual({ partnerIban: "NL17RABO0367603462", snelstartIban: "NL93RABO0342439227" });
  });

  it("ziet geen afwijking als ze gelijk zijn of een van beide leeg is", () => {
    expect(snelstartIbanMismatch(bolder)).toBeNull();
    expect(snelstartIbanMismatch(stortemelk)).toBeNull();
    expect(snelstartIbanMismatch({ iban: null, snelstart_iban: "NL93RABO0342439227" })).toBeNull();
    expect(snelstartIbanMismatch({ iban: "NL93RABO0342439227", snelstart_iban: "" })).toBeNull();
  });
});

describe("gedeeld KvK-nummer", () => {
  it("wijst de partner zonder leveranciersnummer aan en noemt de ander", () => {
    const shared = partnersSharingKvkWithoutRelatiecode([stortemelk, bolder]);
    expect(shared.get(stortemelk.id)).toEqual([bolder.name]);
    expect(shared.has(bolder.id)).toBe(false);
  });

  it("is stil zodra beide een nummer hebben", () => {
    const shared = partnersSharingKvkWithoutRelatiecode([{ ...stortemelk, snelstart_relatiecode: 29 }, bolder]);
    expect(shared.size).toBe(0);
  });

  it("negeert partners zonder KvK en een KvK dat maar één keer voorkomt", () => {
    const shared = partnersSharingKvkWithoutRelatiecode([
      { id: "a", name: "A", kvk_number: null },
      { id: "b", name: "B", kvk_number: "" },
      { id: "c", name: "C", kvk_number: "12345678" },
      { id: "d", name: "D", kvk_number: null },
    ]);
    expect(shared.size).toBe(0);
  });

  it("vergelijkt KvK-nummers op cijfers, niet op opmaak", () => {
    const shared = partnersSharingKvkWithoutRelatiecode([
      { id: "a", name: "A", kvk_number: "4100 0561" },
      { id: "b", name: "B", kvk_number: "41000561" },
    ]);
    expect(shared.get("a")).toEqual(["B"]);
    expect(shared.get("b")).toEqual(["A"]);
  });
});

describe("waarschuwingen", () => {
  it("waarschuwt voor Stortemelk zonder nummer, niet voor De Bolder met nummer", () => {
    const shared = partnersSharingKvkWithoutRelatiecode([stortemelk, bolder]);
    const forStortemelk = snelstartSupplierWarnings(stortemelk, shared.get(stortemelk.id) ?? []);
    expect(forStortemelk).toHaveLength(1);
    expect(forStortemelk[0]).toContain("Zelfde KvK-nummer als De Bolder");
    expect(forStortemelk[0]).toContain("Stel het leveranciersnummer in");
    expect(snelstartSupplierWarnings(bolder, shared.get(bolder.id) ?? [])).toEqual([]);
  });

  it("meldt beide IBAN's als het partner-IBAN afwijkt van SnelStart", () => {
    const w = snelstartSupplierWarnings({ ...stortemelk, snelstart_relatiecode: 29, snelstart_iban: "NL93RABO0342439227" });
    expect(w).toHaveLength(1);
    expect(w[0]).toContain("NL17RABO0367603462");
    expect(w[0]).toContain("NL93RABO0342439227");
  });

  it("geeft niets als alles klopt", () => {
    expect(snelstartSupplierWarnings({ ...stortemelk, snelstart_relatiecode: 29, snelstart_iban: stortemelk.iban })).toEqual([]);
  });
});

describe("broncontract: migratie voegt alleen lege kolommen toe", () => {
  const sql = readFileSync(
    resolve(process.cwd(), "supabase/migrations/20270101100000_snelstart-leverancier-per-partner.sql"),
    "utf8",
  );
  it("voegt snelstart_relatiecode en snelstart_iban toe zonder bestaande gegevens te wijzigen", () => {
    expect(sql).toContain("ADD COLUMN IF NOT EXISTS snelstart_relatiecode integer");
    expect(sql).toContain("ADD COLUMN IF NOT EXISTS snelstart_iban text");
    expect(sql).not.toMatch(/\bUPDATE\b/);
    expect(sql).not.toMatch(/\bDELETE\b/);
    expect(sql).not.toMatch(/partner_purchase_invoices/);
  });
});

describe("broncontract: de doorstuurmail draagt het leveranciersnummer en de waarschuwing", () => {
  const src = readFileSync(
    resolve(process.cwd(), "supabase/functions/forward-purchase-invoice/index.ts"),
    "utf8",
  );
  it("laadt de SnelStart-velden van de partner en gebruikt de gedeelde regels", () => {
    expect(src).toContain("partners!inner(id, name, email, kvk_number, iban, snelstart_relatiecode, snelstart_iban)");
    expect(src).toContain('from "../_shared/snelstartSupplier.ts"');
    expect(src).toContain("snelstartSupplierWarnings(invoice.partners, sameKvkOthers)");
  });
  it("zet de regel 'Leverancier in SnelStart' en de waarschuwing in de mail", () => {
    const html = src.slice(src.indexOf("const htmlContent = `"), src.indexOf("const emailSubject"));
    expect(html).toContain("${supplierWarningHtml}");
    expect(html).toContain("${supplierRowHtml}");
    expect(src).toContain("Leverancier in SnelStart:");
    expect(src).toContain("Let op bij het boeken");
  });
  it("verandert de ontvanger, de pdf-bijlage en de statusovergang niet", () => {
    expect(src).toContain('.eq("id", "snelstart_email")');
    expect(src).toContain('.from("partner-invoices")');
    expect(src).not.toContain('status: "forwarded"');
  });
});

describe("broncontract: admin toont de controle", () => {
  it("partnerpagina slaat beide velden op en toont waarschuwingen", () => {
    const src = readFileSync(resolve(process.cwd(), "src/pages/admin/AdminPartnerDetail.tsx"), "utf8");
    // Insert- en update-payload (2x) plus het waarschuwingsobject (1x).
    expect(src.match(/snelstart_relatiecode: parseRelatiecode\(formData\.snelstart_relatiecode\)/g)).toHaveLength(3);
    expect(src.match(/snelstart_iban: formData\.snelstart_iban\?\.replace/g)).toHaveLength(2);
    expect(src).toContain('data-testid="snelstart-supplier"');
    expect(src).toContain("snelstartSupplierWarnings(self");
  });
  it("inkoopfacturen en doorstuurdialoog gebruiken dezelfde regels", () => {
    const list = readFileSync(resolve(process.cwd(), "src/pages/admin/AdminPurchaseInvoices.tsx"), "utf8");
    expect(list).toContain("SnelStart-leverancier controleren");
    expect(list).toContain("partnersSharingKvkWithoutRelatiecode(supplierPartners");
    const dialog = readFileSync(resolve(process.cwd(), "src/components/admin/ForwardToAccountingDialog.tsx"), "utf8");
    expect(dialog).toContain("Leverancier in SnelStart:");
    expect(dialog).toContain("snelstartSupplierWarnings(invoice.partner)");
    const hook = readFileSync(resolve(process.cwd(), "src/hooks/usePurchaseInvoices.ts"), "utf8");
    expect(hook).toContain("kvk_number, iban, snelstart_relatiecode, snelstart_iban");
  });
});
