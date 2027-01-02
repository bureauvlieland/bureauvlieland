import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  PAYMENT_BATCHES_DISABLED_MESSAGE,
  PAYMENT_BATCHES_ENABLED_SETTING_ID,
  isPaymentBatchGenerationEnabled,
} from "@/lib/paymentBatchFeature";
import { FALLBACK_SETTINGS } from "@/lib/appSettings";

describe("schakelaar Betaalbatches genereren", () => {
  it("staat alleen aan bij een expliciete true", () => {
    expect(isPaymentBatchGenerationEnabled(true)).toBe(true);
    expect(isPaymentBatchGenerationEnabled("true")).toBe(true);
  });

  it("staat uit als de instelling ontbreekt of iets anders is", () => {
    expect(isPaymentBatchGenerationEnabled(undefined)).toBe(false);
    expect(isPaymentBatchGenerationEnabled(null)).toBe(false);
    expect(isPaymentBatchGenerationEnabled(false)).toBe(false);
    expect(isPaymentBatchGenerationEnabled("false")).toBe(false);
    expect(isPaymentBatchGenerationEnabled(1)).toBe(false);
    expect(isPaymentBatchGenerationEnabled("")).toBe(false);
  });

  it("is standaard uitgeschakeld in de fallback-instellingen", () => {
    expect(FALLBACK_SETTINGS.payment_batches_enabled).toBe(false);
    expect(PAYMENT_BATCHES_ENABLED_SETTING_ID).toBe("payment_batches_enabled");
  });

  it("verwijst naar SnelStart", () => {
    expect(PAYMENT_BATCHES_DISABLED_MESSAGE).toBe(
      "Betaalbestanden maak je in SnelStart: Bankieren > Betaalopdrachten",
    );
  });
});

describe("broncontract: migratie zet de schakelaar standaard uit", () => {
  const sql = readFileSync(
    resolve(process.cwd(), "supabase/migrations/20261231100000_betaalbatches-schakelaar.sql"),
    "utf8",
  );

  it("voegt de instelling toe onder Functies als boolean met waarde false", () => {
    expect(sql).toContain("'payment_batches_enabled'");
    expect(sql).toContain("'features'");
    expect(sql).toContain("'boolean'");
    expect(sql).toContain("'false'::jsonb");
    expect(sql).toMatch(/ON CONFLICT \(id\) DO NOTHING/i);
  });

  it("wijzigt geen bestaande facturen of batches", () => {
    expect(sql).not.toMatch(/partner_purchase_invoices/i);
    expect(sql).not.toMatch(/payment_batches\b/i);
    expect(sql).not.toMatch(/\b(UPDATE|DELETE)\b/i);
  });
});

describe("broncontract: de server weigert het genereren als de schakelaar uit staat", () => {
  const src = readFileSync(
    resolve(process.cwd(), "supabase/functions/generate-payment-batch/index.ts"),
    "utf8",
  );

  it("leest de instelling en gebruikt de gedeelde regel en melding", () => {
    expect(src).toContain('from "../_shared/paymentBatchFeature.ts"');
    expect(src).toContain("PAYMENT_BATCHES_ENABLED_SETTING_ID");
    expect(src).toContain("isPaymentBatchGenerationEnabled(featureSetting?.value)");
    expect(src).toContain("PAYMENT_BATCHES_DISABLED_MESSAGE");
  });

  it("weigert met 403 vóór het lezen van de body, de validaties en de insert", () => {
    const check = src.indexOf("isPaymentBatchGenerationEnabled(featureSetting?.value)");
    const refusal = src.indexOf("status: 403", check);
    const body = src.indexOf("await req.json()");
    const insert = src.indexOf('.from("payment_batches")\n      .insert(');
    const paidUpdate = src.indexOf('status: "paid"');
    expect(check).toBeGreaterThan(-1);
    expect(refusal).toBeGreaterThan(check);
    expect(refusal).toBeLessThan(body);
    expect(check).toBeLessThan(insert);
    expect(check).toBeLessThan(paidUpdate);
  });

  it("controleert pas na de admin-check, zodat de melding niet lekt naar anonieme aanroepen", () => {
    const adminCheck = src.indexOf('"Admin access required"');
    const check = src.indexOf("isPaymentBatchGenerationEnabled(featureSetting?.value)");
    expect(adminCheck).toBeGreaterThan(-1);
    expect(check).toBeGreaterThan(adminCheck);
  });
});

describe("broncontract: het scherm verbergt alleen het genereren", () => {
  const src = readFileSync(
    resolve(process.cwd(), "src/pages/admin/AdminPaymentBatches.tsx"),
    "utf8",
  );

  it("leest dezelfde instelling als de server", () => {
    expect(src).toContain("PAYMENT_BATCHES_ENABLED_SETTING_ID");
    expect(src).toContain("isPaymentBatchGenerationEnabled(");
  });

  it("laat historie en downloaden ongemoeid", () => {
    expect(src).toContain('<TabsTrigger value="history">');
    expect(src).toContain("handleDownloadBatch");
    // De historietab staat niet achter de schakelaar.
    const historyTab = src.indexOf('<TabsContent value="history"');
    const guardedBlock = src.indexOf("{batchesEnabled && (\n          <TabsContent value=\"new\"");
    expect(guardedBlock).toBeGreaterThan(-1);
    expect(historyTab).toBeGreaterThan(guardedBlock);
    expect(src.slice(guardedBlock, historyTab)).toContain("</TabsContent>\n          )}");
  });
});
