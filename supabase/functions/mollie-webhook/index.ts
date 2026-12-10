/**
 * Webhook van Mollie: `POST id=tr_...` zodra een betaling van status
 * verandert. We vertrouwen de body niet: we halen de betaling zelf bij
 * Mollie op en verwerken wat daar staat (`_shared/mollie-verwerking`).
 * Altijd 200 terug op een bekende betaling, anders blijft Mollie proberen.
 * Zonder JWT (verify_jwt = false): Mollie kan er geen meesturen.
 */
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { paymentIdUitWebhookBody } from "../_shared/mollie.ts";
import { type BetalingRij, verwerkMollieBetaling } from "../_shared/mollie-verwerking.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

export async function handler(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return new Response("Alleen POST", { status: 405, headers: corsHeaders });

  const id = paymentIdUitWebhookBody(await req.text(), req.headers.get("content-type"));
  if (!id) return new Response("Geen betaling-id", { status: 400, headers: corsHeaders });

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: rij, error } = await db
    .from("betalingen")
    .select("id, bestelling_id, provider_id, status, bedrag, terugbetaald_bedrag")
    .eq("provider", "mollie")
    .eq("provider_id", id)
    .maybeSingle();
  if (error) {
    console.error("[mollie-webhook] betaling zoeken:", error.message);
    return new Response("Fout", { status: 500, headers: corsHeaders });
  }
  if (!rij) {
    // Onbekend bij ons (bijvoorbeeld een test vanuit het Mollie-dashboard): niet
    // laten herhalen.
    console.warn(`[mollie-webhook] onbekende betaling ${id}`);
    return new Response("Onbekend", { status: 200, headers: corsHeaders });
  }

  try {
    const uitkomst = await verwerkMollieBetaling(db, rij as BetalingRij);
    console.log(`[mollie-webhook] ${id}: ${uitkomst}`);
    return new Response("OK", { status: 200, headers: corsHeaders });
  } catch (e) {
    console.error("[mollie-webhook] verwerken:", e instanceof Error ? e.message : String(e));
    return new Response("Fout", { status: 500, headers: corsHeaders });
  }
}

if (import.meta.main) Deno.serve(handler);
