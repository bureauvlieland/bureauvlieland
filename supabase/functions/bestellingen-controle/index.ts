/**
 * Uurlijkse controle van de kassa (cron `bestellingen-controle-hourly`, zie
 * migratie 20261216100000). Idempotent, veilig om vaker te draaien.
 *
 *  1. Open Mollie-betalingen van meer dan tien minuten oud nalopen bij
 *     Mollie, voor het geval een webhook niet aankwam.
 *  2. Reserveringen (Mollie-checkout gestart, nooit afgerond) die over hun
 *     vijftien minuten zijn: vervallen, zonder mail. De gast heeft niets
 *     bevestigd gekregen.
 *  3. Bestellingen die wachten op betaling: na één dag een herinnering, na
 *     twee dagen vervallen met mail (`vervalActie`).
 *
 * Toegang: cron met de anon key als Bearer-token, of een admin.
 */
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { isAnonBearer } from "../_shared/jwt-role.ts";
import { vereisAdmin } from "../_shared/admin-auth.ts";
import { vervalActie } from "../_shared/evenementen.ts";
import { laadBestelling, laatVervallen, stuurBestelmail } from "../_shared/bestelling.ts";
import { type BetalingRij, verwerkMollieBetaling } from "../_shared/mollie-verwerking.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

export interface ControleResultaat {
  mollie_nagelopen: number;
  mollie_betaald: number;
  reserveringen_vervallen: number;
  herinnerd: number;
  vervallen: number;
  fouten: string[];
}

export async function handler(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  if (!isAnonBearer(req.headers.get("Authorization"))) {
    const auth = await vereisAdmin(req, db);
    if ("fout" in auth) return json(auth.status, { error: auth.fout });
  }

  const nu = new Date();
  const r: ControleResultaat = { mollie_nagelopen: 0, mollie_betaald: 0, reserveringen_vervallen: 0, herinnerd: 0, vervallen: 0, fouten: [] };
  const noteer = (waar: string, e: unknown) => {
    const msg = `${waar}: ${e instanceof Error ? e.message : String(e)}`;
    console.error("[bestellingen-controle]", msg);
    r.fouten.push(msg);
  };

  // 1. Open Mollie-betalingen nalopen.
  try {
    const grens = new Date(nu.getTime() - 10 * 60_000).toISOString();
    const { data, error } = await db
      .from("betalingen")
      .select("id, bestelling_id, provider_id, status, bedrag, terugbetaald_bedrag, aangemaakt_at")
      .eq("provider", "mollie")
      .in("status", ["open", "pending", "authorized"])
      .lt("aangemaakt_at", grens)
      .gt("aangemaakt_at", new Date(nu.getTime() - 7 * 86_400_000).toISOString())
      .limit(100);
    if (error) throw error;
    for (const rij of (data ?? []) as BetalingRij[]) {
      try {
        const uitkomst = await verwerkMollieBetaling(db, rij);
        r.mollie_nagelopen++;
        if (uitkomst === "betaald") r.mollie_betaald++;
      } catch (e) {
        noteer(`mollie ${rij.provider_id}`, e);
      }
    }
  } catch (e) {
    noteer("mollie-lijst", e);
  }

  // 2. Verlopen reserveringen.
  try {
    const { data, error } = await db
      .from("bestellingen")
      .select("id")
      .eq("status", "gereserveerd")
      .lt("gereserveerd_tot", nu.toISOString())
      .limit(200);
    if (error) throw error;
    for (const { id } of (data ?? []) as Array<{ id: string }>) {
      try {
        const b = await laadBestelling(db, { id });
        if (b && await laatVervallen(db, b, "Reservering verlopen zonder betaling", false)) r.reserveringen_vervallen++;
      } catch (e) {
        noteer(`reservering ${id}`, e);
      }
    }
  } catch (e) {
    noteer("reserveringen", e);
  }

  // 3. Wachten op betaling: herinneren of vervallen.
  try {
    const { data, error } = await db
      .from("bestellingen")
      .select("id, status, created_at, herinnerd_op, betaaltermijn_tot")
      .eq("status", "wacht_op_betaling")
      .limit(200);
    if (error) throw error;
    for (const rij of (data ?? []) as Array<{ id: string; status: string; created_at: string; herinnerd_op: string | null; betaaltermijn_tot: string | null }>) {
      const actie = vervalActie(
        {
          status: rij.status,
          aangemaaktOp: new Date(rij.created_at),
          herinnerdOp: rij.herinnerd_op ? new Date(rij.herinnerd_op) : null,
          betaaltermijnTot: rij.betaaltermijn_tot ? new Date(rij.betaaltermijn_tot) : null,
        },
        nu,
      );
      if (actie === "niets") continue;
      try {
        const b = await laadBestelling(db, { id: rij.id });
        if (!b) continue;
        if (actie === "herinneren") {
          await stuurBestelmail(db, b, "herinnering", {});
          await db.from("bestellingen").update({ herinnerd_op: nu.toISOString() }).eq("id", b.id);
          r.herinnerd++;
        } else if (await laatVervallen(db, b, "Betaaltermijn verstreken", true)) {
          r.vervallen++;
        }
      } catch (e) {
        noteer(`bestelling ${rij.id}`, e);
      }
    }
  } catch (e) {
    noteer("wacht_op_betaling", e);
  }

  return json(200, r);
}

if (import.meta.main) Deno.serve(handler);
