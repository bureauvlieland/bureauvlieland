/**
 * Kassa, stap 2: een code controleren. Geeft terug wat de code doet en welke
 * ticketsoorten die alleen met code te zien zijn erdoor ontgrendeld worden.
 * Publiek (geen login); de code zelf is het toegangsbewijs. We geven nooit
 * de lijst van codes of andere ticketsoorten prijs.
 */
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import {
  CODE_TEKST,
  codeGeldtVoorOptie,
  controleerCode,
  kortingscodeUitRij,
  type KortingscodeRij,
} from "../_shared/evenementen.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function handler(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json(405, { error: "Alleen POST" });

  let body: { editieId?: unknown; code?: unknown };
  try {
    body = await req.json();
  } catch {
    return json(400, { error: "Ongeldige aanvraag" });
  }
  if (typeof body.editieId !== "string" || !UUID_RE.test(body.editieId)) return json(400, { error: "Editie ontbreekt" });
  if (typeof body.code !== "string" || body.code.trim().length < 2 || body.code.length > 40) {
    return json(200, { ok: false, reden: "onbekend", tekst: CODE_TEKST.onbekend });
  }

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: editie, error } = await db.from("edities").select("id, evenement_id, status").eq("id", body.editieId).maybeSingle();
  if (error) return json(500, { error: "Editie ophalen mislukt" });
  if (!editie || editie.status === "concept") return json(404, { error: "Editie niet gevonden" });

  const { data: codes } = await db
    .from("kortingscodes")
    .select("id, code, soort, waarde, geldig_voor, max_gebruik, gebruikt, geldig_van, geldig_tot, editie_id")
    .eq("evenement_id", editie.evenement_id)
    .eq("actief", true);
  const bruikbaar = ((codes ?? []) as Array<KortingscodeRij & { editie_id: string | null }>)
    .filter((c) => !c.editie_id || c.editie_id === editie.id)
    .map(kortingscodeUitRij);

  const controle = controleerCode(body.code, bruikbaar, new Date());
  if (!controle.ok) return json(200, { ok: false, reden: controle.reden, tekst: CODE_TEKST[controle.reden] });

  const code = controle.code;
  let ticketsoorten: unknown[] = [];
  if (code.soort === "ticketsoort_zichtbaar") {
    let q = db
      .from("ticketsoorten")
      .select("id, editie_id, naam, omschrijving, prijs, btw_tarief, pool_id, maximum, verkoop_open, verkoop_sluit, min_per_bestelling, max_per_bestelling, bevat_logies, nachten, sort_order")
      .eq("editie_id", editie.id)
      .eq("actief", true)
      .eq("zichtbaarheid", "met_code")
      .order("sort_order");
    if (code.geldigVoorTicketsoorten.length) q = q.in("id", code.geldigVoorTicketsoorten);
    ticketsoorten = (await q).data ?? [];
  }
  let opties: unknown[] = [];
  if (code.soort === "optie_gratis") {
    const { data } = await db
      .from("opties")
      .select("id, editie_id, naam, omschrijving, prijs, btw_tarief, per, pool_id, dag, tijd, sort_order")
      .eq("editie_id", editie.id)
      .eq("actief", true)
      .order("sort_order");
    opties = ((data ?? []) as Array<{ id: string }>).filter((o) => codeGeldtVoorOptie(code, o.id));
  }

  return json(200, {
    ok: true,
    code: { id: code.id, code: code.code, soort: code.soort, waarde: code.waarde, geldigVoorTicketsoorten: code.geldigVoorTicketsoorten, geldigVoorOpties: code.geldigVoorOpties },
    ticketsoorten,
    opties,
  });
}

if (import.meta.main) Deno.serve(handler);
