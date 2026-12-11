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
 *  4. Allotmentverzoeken die na zeven dagen nog open staan: herinnering aan
 *     de partner, één keer (fase 2).
 *  5. Allotments waarvan de releasedatum voorbij is: vrijgeven, kamerlijst
 *     naar het hotel, één samenvatting naar het bureau.
 *  6. Edities met een minimum waarvan de besluitdatum voorbij is en het
 *     minimum niet gehaald: één mail aan het bureau (besluit 12).
 *
 * Toegang: cron met de anon key als Bearer-token, of een admin.
 */
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { isAnonBearer } from "../_shared/jwt-role.ts";
import { vereisAdmin } from "../_shared/admin-auth.ts";
import { vervalActie } from "../_shared/evenementen.ts";
import { laadBestelling, laatVervallen, stuurBestelmail } from "../_shared/bestelling.ts";
import { type BetalingRij, verwerkMollieBetaling } from "../_shared/mollie-verwerking.ts";
import {
  type AllotmentRij,
  bouwBesluitmail,
  bouwKamerlijstmail,
  bouwVerzoekmail,
  bouwVrijgegevenmail,
  bureauAdres,
  editieNaam,
  HERINNERING_NA_DAGEN,
  laadAllotment,
  laadKamerlijst,
  laadVerzoek,
  partnerMailadres,
  stuurAllotmentMail,
} from "../_shared/allotment.ts";
import { getPortalBaseUrl } from "../_shared/email-templates.ts";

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
  allotments_herinnerd: number;
  allotments_vrijgegeven: number;
  besluiten_gemeld: number;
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
  const r: ControleResultaat = { mollie_nagelopen: 0, mollie_betaald: 0, reserveringen_vervallen: 0, herinnerd: 0, vervallen: 0, allotments_herinnerd: 0, allotments_vrijgegeven: 0, besluiten_gemeld: 0, fouten: [] };
  const origin = req.headers.get("origin") || undefined;
  const vandaag = nu.toISOString().slice(0, 10);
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

  // 4. Allotmentverzoeken die na zeven dagen nog open staan: één herinnering.
  try {
    const grens = new Date(nu.getTime() - HERINNERING_NA_DAGEN * 86_400_000).toISOString();
    const { data, error } = await db
      .from("allotmentverzoeken")
      .select("id")
      .eq("status", "open")
      .is("herinnerd_op", null)
      .lt("verzonden_at", grens)
      .limit(50);
    if (error) throw error;
    for (const { id } of (data ?? []) as Array<{ id: string }>) {
      try {
        const v = await laadVerzoek(db, id);
        if (!v || !v.allotments.some((a) => a.status === "uitgevraagd")) continue;
        await stuurAllotmentMail(db, "herinnering", bouwVerzoekmail("herinnering", v, origin), { email: partnerMailadres(v.partner), naam: v.partner.name }, { partnerId: v.partner.id, idempotencyKey: `${v.id}-herinnering`, extra: { verzoek_id: v.id } });
        await db.from("allotmentverzoeken").update({ herinnerd_op: nu.toISOString() }).eq("id", v.id);
        r.allotments_herinnerd++;
      } catch (e) {
        noteer(`allotmentverzoek ${id}`, e);
      }
    }
  } catch (e) {
    noteer("allotmentverzoeken", e);
  }

  // 5. Releasedatum voorbij: vrijgeven, kamerlijst naar het hotel, samenvatting naar het bureau.
  try {
    const { data, error } = await db
      .from("allotments")
      .select("id")
      .in("status", ["toegezegd", "aangepast"])
      .lte("releasedatum", vandaag)
      .limit(100);
    if (error) throw error;
    const vrijgegeven: Array<AllotmentRij & { verkocht: number }> = [];
    for (const { id } of (data ?? []) as Array<{ id: string }>) {
      try {
        const a = await laadAllotment(db, id);
        if (!a) continue;
        const rijen = await laadKamerlijst(db, a.id);
        const verkocht = rijen.filter((x) => x.status === "betaald").reduce((s, x) => s + x.kamers, 0);
        await stuurAllotmentMail(db, "kamerlijst", bouwKamerlijstmail(a, rijen, origin), { email: partnerMailadres(a.partners), naam: a.partners.name }, { partnerId: a.partner_id, idempotencyKey: `${a.id}-kamerlijst-release`, extra: { allotment_id: a.id } });
        const { error: eU } = await db.from("allotments").update({ status: "vrijgegeven", vrijgegeven_at: nu.toISOString(), kamerlijst_verzonden_at: nu.toISOString() }).eq("id", a.id).in("status", ["toegezegd", "aangepast"]);
        if (eU) throw eU;
        vrijgegeven.push({ ...a, verkocht });
        r.allotments_vrijgegeven++;
      } catch (e) {
        noteer(`allotment ${id}`, e);
      }
    }
    if (vrijgegeven.length) {
      await stuurAllotmentMail(db, "vrijgegeven", bouwVrijgegevenmail(vrijgegeven, `${getPortalBaseUrl(origin)}/admin/evenementen`), { email: await bureauAdres(db), naam: "Bureau Vlieland" }, { idempotencyKey: `release-${vandaag}-${vrijgegeven.map((a) => a.id).join(",").slice(0, 60)}` })
        .catch((e) => noteer("releasemail bureau", e));
    }
  } catch (e) {
    noteer("release", e);
  }

  // 6. Besluitdatum voorbij en minimum niet gehaald: het bureau moet besluiten.
  try {
    const { data, error } = await db
      .from("edities")
      .select("id, naam, begin_datum, eind_datum, min_deelnemers, besluitdatum, evenement_id, evenementen(titel)")
      .eq("status", "open")
      .gt("min_deelnemers", 0)
      .lte("besluitdatum", vandaag)
      .is("besluit_gemeld_at", null)
      .limit(50);
    if (error) throw error;
    for (const e of (data ?? []) as unknown as Array<{ id: string; naam: string | null; begin_datum: string; eind_datum: string; min_deelnemers: number; besluitdatum: string; evenement_id: string; evenementen: { titel: string } | null }>) {
      try {
        const { data: betaald, error: eB } = await db.from("bestellingen").select("aantal_personen").eq("editie_id", e.id).eq("status", "betaald");
        if (eB) throw eB;
        const verkocht = ((betaald ?? []) as Array<{ aantal_personen: number }>).reduce((s, b) => s + (Number(b.aantal_personen) || 0), 0);
        if (verkocht < e.min_deelnemers) {
          const naam = editieNaam({ edities: { id: e.id, naam: e.naam, begin_datum: e.begin_datum, eind_datum: e.eind_datum } } as AllotmentRij);
          await stuurAllotmentMail(db, "besluit", bouwBesluitmail({ titel: e.evenementen?.titel ?? "Evenement", editie: naam, min: e.min_deelnemers, verkocht, besluitdatum: e.besluitdatum }, `${getPortalBaseUrl(origin)}/admin/evenementen/${e.evenement_id}`), { email: await bureauAdres(db), naam: "Bureau Vlieland" }, { idempotencyKey: `${e.id}-besluit`, extra: { editie_id: e.id } });
          r.besluiten_gemeld++;
        }
        await db.from("edities").update({ besluit_gemeld_at: nu.toISOString() }).eq("id", e.id);
      } catch (err) {
        noteer(`besluit ${e.id}`, err);
      }
    }
  } catch (e) {
    noteer("besluitdatum", e);
  }

  return json(200, r);
}

if (import.meta.main) Deno.serve(handler);
