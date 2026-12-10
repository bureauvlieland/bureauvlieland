import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Twee migraties met hetzelfde versienummer (de cijfers voor de eerste
// underscore) breken `supabase db push`: de CLI ziet de tweede als nieuw,
// maar de versie staat al in supabase_migrations.schema_migrations en de
// insert faalt met "duplicate key". Niets erna komt dan nog in productie
// (23 november tot 10 december 2026). Zie docs/deployen.md.
describe("migratieversies", () => {
  it("zijn uniek", () => {
    const dir = path.join(__dirname, "..", "supabase", "migrations");
    const perVersie = new Map<string, string[]>();
    for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".sql"))) {
      const versie = f.split("_")[0];
      expect(versie, `${f}: geen versienummer van 14 cijfers`).toMatch(/^\d{14}$/);
      perVersie.set(versie, [...(perVersie.get(versie) ?? []), f]);
    }
    const dubbel = [...perVersie.values()].filter((files) => files.length > 1);
    expect(dubbel, `Dubbele migratieversies: ${dubbel.map((d) => d.join(" en ")).join("; ")}`).toEqual([]);
  });
});
