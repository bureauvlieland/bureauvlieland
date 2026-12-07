import { describe, it, expect } from "vitest";
import { readdirSync } from "node:fs";
import { resolve } from "node:path";

/**
 * Elke migratie heeft een uniek versienummer (de 14 cijfers vooraan).
 * Supabase registreert een toegepaste migratie op dat nummer; twee
 * bestanden met hetzelfde nummer laten de tweede op "duplicate key" stuk
 * en daarmee elke deploy daarna (23 november tot 7 december 2026:
 * `20261123120000_factuurnummer-jaarreeks.sql` naast
 * `20261123120000_projecttotaal-geregistreerde-proforma.sql`).
 */
describe("migraties — uniek versienummer", () => {
  it("geen twee migratiebestanden met hetzelfde versienummer", () => {
    const dir = resolve(process.cwd(), "supabase/migrations");
    const files = readdirSync(dir).filter((f) => f.endsWith(".sql"));
    const byVersion = new Map<string, string[]>();
    for (const f of files) {
      const m = /^(\d{14})_/.exec(f);
      if (!m) continue;
      byVersion.set(m[1], [...(byVersion.get(m[1]) ?? []), f]);
    }
    const dups = [...byVersion.entries()].filter(([, names]) => names.length > 1);
    expect(dups, dups.map(([v, names]) => `${v}: ${names.join(", ")}`).join("\n")).toEqual([]);
  });
});
