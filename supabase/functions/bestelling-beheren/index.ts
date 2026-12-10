/**
 * Beheer van één bestelling door het bureau (admin):
 *  - betaling_ontvangen: overschrijving gezien op de bank, bestelling op
 *    betaald zetten (tickets, factuur, Doeksen-code, bevestiging);
 *  - annuleren: bestelling en tickets ongeldig maken, gast krijgt bericht;
 *  - terugbetalen: via Mollie als daar betaald is (de webhook rondt het af),
 *    anders meteen als terugbetaald vastleggen (bureau maakt zelf over);
 *  - herinneren: de betaalherinnering nu sturen.
 */
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { vereisAdmin } from "../_shared/admin-auth.ts";
import { laadBestelling, stuurBestelmail, verwerkBetaald } from "../_shared/bestelling.ts";
import { MollieFout, terugbetalen } from "../_shared/mollie.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ACTIES = new Set(["betaling_ontvangen", "annuleren", "terugbetalen", "herinneren"]);

export async function handler(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json(405, { error: "Alleen POST" });

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const auth = await vereisAdmin(req, db);
  if ("fout" in auth) return json(auth.status, { error: auth.fout });

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json(400, { error: "Ongeldige aanvraag" });
  }
  const bestellingId = typeof body.bestellingId === "string" && UUID_RE.test(body.bestellingId) ? body.bestellingId : null;
  const actie = typeof body.actie === "string" && ACTIES.has(body.actie) ? body.actie : null;
  if (!bestellingId || !actie) return json(400, { error: "Bestelling of actie ontbreekt" });
  const reden = typeof body.reden === "string" ? body.reden.trim().slice(0, 500) : "";
  const origin = req.headers.get("origin") || undefined;

  try {
    const b = await laadBestelling(db, { id: bestellingId });
    if (!b) return json(404, { error: "Bestelling niet gevonden" });

    switch (actie) {
      case "betaling_ontvangen": {
        if (b.status === "betaald" || b.status === "terugbetaald") return json(409, { error: "Deze bestelling is al betaald." });
        const { error } = await db.from("betalingen").insert({
          bestelling_id: b.id,
          provider: "bank",
          provider_id: typeof body.kenmerk === "string" && body.kenmerk.trim() ? body.kenmerk.trim().slice(0, 120) : null,
          bedrag: Number(b.totaal),
          status: "paid",
          betaald_at: new Date().toISOString(),
        });
        if (error) throw error;
        const r = await verwerkBetaald(db, b.id, { provider: "bank", origin });
        return json(200, { ok: true, ...r });
      }
      case "annuleren": {
        if (b.status === "geannuleerd" || b.status === "terugbetaald") return json(409, { error: "Deze bestelling is al geannuleerd." });
        const { error } = await db
          .from("bestellingen")
          .update({ status: "geannuleerd", geannuleerd_at: new Date().toISOString(), annuleringsreden: reden || "Geannuleerd door het bureau" })
          .eq("id", b.id);
        if (error) throw error;
        await db.from("tickets").update({ status: "geannuleerd" }).eq("bestelling_id", b.id);
        if (body.mail !== false) {
          await stuurBestelmail(db, { ...b, status: "geannuleerd" }, "geannuleerd", { origin }).catch((e) => console.error("[bestelling-beheren] mail:", e?.message ?? e));
        }
        return json(200, { ok: true });
      }
      case "terugbetalen": {
        if (b.status !== "betaald") return json(409, { error: "Alleen een betaalde bestelling kan terugbetaald worden." });
        const gevraagd = Number(body.bedrag);
        const bedrag = Number.isFinite(gevraagd) && gevraagd > 0 ? Math.min(gevraagd, Number(b.totaal)) : Number(b.totaal);
        const { data: mollie } = await db
          .from("betalingen")
          .select("id, provider_id, bedrag, terugbetaald_bedrag")
          .eq("bestelling_id", b.id)
          .eq("provider", "mollie")
          .eq("status", "paid")
          .order("aangemaakt_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (mollie?.provider_id) {
          const nogTerug = Number(mollie.bedrag) - Number(mollie.terugbetaald_bedrag || 0);
          if (bedrag > nogTerug + 0.005) return json(409, { error: `Er kan nog maximaal ${nogTerug.toFixed(2)} euro terug via Mollie.` });
          const refund = await terugbetalen(mollie.provider_id, bedrag, `${b.nummer} ${reden}`.trim());
          // De webhook zet de bestelling op terugbetaald en mailt de gast zodra Mollie het bevestigt.
          return json(200, { ok: true, via: "mollie", refundId: refund.id, bedrag });
        }
        // Bankbetaling of handmatig: het bureau maakt zelf over; wij leggen het vast.
        const volledig = bedrag >= Number(b.totaal) - 0.005;
        await db.from("betalingen").insert({ bestelling_id: b.id, provider: "bank", bedrag: -bedrag, status: "refunded", betaald_at: new Date().toISOString(), terugbetaald_bedrag: bedrag });
        if (volledig) {
          await db.from("bestellingen").update({ status: "terugbetaald", annuleringsreden: reden || null }).eq("id", b.id);
          await db.from("tickets").update({ status: "geannuleerd" }).eq("bestelling_id", b.id);
        }
        await stuurBestelmail(db, { ...b, status: volledig ? "terugbetaald" : b.status }, "terugbetaald", { origin, terugbetaald: bedrag }).catch((e) => console.error("[bestelling-beheren] mail:", e?.message ?? e));
        return json(200, { ok: true, via: "bank", bedrag });
      }
      case "herinneren": {
        if (b.status !== "wacht_op_betaling") return json(409, { error: "Alleen een bestelling die wacht op betaling kan herinnerd worden." });
        await stuurBestelmail(db, b, "herinnering", { origin });
        await db.from("bestellingen").update({ herinnerd_op: new Date().toISOString() }).eq("id", b.id);
        return json(200, { ok: true });
      }
    }
    return json(400, { error: "Onbekende actie" });
  } catch (e) {
    if (e instanceof MollieFout) return json(502, { error: e.message });
    console.error("[bestelling-beheren]", e instanceof Error ? e.message : JSON.stringify(e));
    return json(500, { error: "Actie mislukt" });
  }
}

if (import.meta.main) Deno.serve(handler);
