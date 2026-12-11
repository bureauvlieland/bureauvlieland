/**
 * De bestelpagina van de gast, /mijn-bestelling/<token>. Het token (32 hex
 * tekens, alleen in de mails) is het toegangsbewijs; geen login.
 *
 * Acties:
 *  - ophalen: alles wat de pagina toont (bestelling, regels, tickets, boot,
 *    bankgegevens als er nog betaald moet worden, factuurnummer);
 *  - namen: namen van deelnemers op de tickets zetten, plus dieet;
 *  - betalen: een nieuwe Mollie-betaling starten voor een onbetaalde
 *    bestelling (na een afgebroken checkout of in plaats van overschrijven).
 */
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { bootTekst, betaaltermijnTot } from "../_shared/evenementen.ts";
import { checkoutUrl, maakBetaling, MollieFout } from "../_shared/mollie.ts";
import { type Bestelling, datumTekst, laadBankgegevens, laadBestelling, overschrijving } from "../_shared/bestelling.ts";
import { getPortalBaseUrl } from "../_shared/email-templates.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const TOKEN_RE = /^[0-9a-f]{32}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ONBETAALD = new Set(["gereserveerd", "wacht_op_betaling"]);

/** Mag de gast nu (opnieuw) betalen? Niet na de termijn en niet als het al rond is. */
export function kanBetalen(b: { status: string; betaaltermijn_tot: string | null; totaal: number | string }, nu: Date): boolean {
  if (!ONBETAALD.has(b.status)) return false;
  if ((Number(b.totaal) || 0) <= 0) return false;
  if (b.betaaltermijn_tot && new Date(b.betaaltermijn_tot) < nu) return false;
  return true;
}

/** Puur: wat de pagina te zien krijgt. Geen interne id's van ticketsoorten of pools. */
export function bouwPortaalView(
  b: Bestelling,
  extra: { bank: { iban: string; begunstigde: string } | null; factuurnummer: string | null; laatsteBetaling: { status: string; aangemaakt_at: string } | null; nu: Date },
) {
  const editie = b.edities;
  const ev = editie?.evenementen;
  return {
    nummer: b.nummer,
    status: b.status,
    koper: { naam: b.koper_naam, email: b.koper_email },
    aantalPersonen: b.aantal_personen,
    totaal: Number(b.totaal) || 0,
    dieet: b.dieet,
    opmerkingen: b.opmerkingen,
    betaaldAt: b.betaald_at,
    betaaltermijnTot: b.betaaltermijn_tot,
    evenement: ev ? { titel: ev.titel, slug: ev.slug, organisator: ev.organisatoren?.naam ?? null, voorwaardenUrl: ev.organisatoren?.voorwaarden_url ?? null } : null,
    editie: editie ? { naam: editie.naam, beginDatum: editie.begin_datum, eindDatum: editie.eind_datum, datumTekst: datumTekst(b) } : null,
    regels: b.regels.map((r) => ({ soort: r.soort, omschrijving: r.omschrijving, aantal: r.aantal, prijsPerStuk: Number(r.prijs_per_stuk), bedrag: Number(r.bedrag) })),
    verblijf: b.regels.filter((r) => r.soort === "kamer").map((r) => ({ omschrijving: r.omschrijving, personen: r.aantal, aankomst: r.aankomst ?? null, vertrek: r.vertrek ?? null })),
    tickets: b.status === "betaald"
      ? b.tickets.map((t) => ({ id: t.id, code: t.code, naam: t.naam, status: t.status, omschrijving: b.regels.find((r) => r.id === t.bestelregel_id)?.omschrijving ?? "Ticket" }))
      : [],
    boot: editie && b.status === "betaald" ? bootTekst({ doeksenCode: editie.doeksen_code, doeksenTekst: editie.doeksen_tekst }, b.doeksen_code) : null,
    kanBetalen: kanBetalen(b, extra.nu),
    overschrijving: extra.bank && kanBetalen(b, extra.nu) ? overschrijving(b, extra.bank) : null,
    factuurnummer: extra.factuurnummer,
    laatsteBetaling: extra.laatsteBetaling,
  };
}

export async function handler(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json(405, { error: "Alleen POST" });

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json(400, { error: "Ongeldige aanvraag" });
  }
  const token = typeof body.token === "string" ? body.token.toLowerCase() : "";
  if (!TOKEN_RE.test(token)) return json(400, { error: "Ongeldige link" });
  const actie = body.actie === "namen" || body.actie === "betalen" ? body.actie : "ophalen";
  const origin = req.headers.get("origin") || undefined;
  const nu = new Date();

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  try {
    let b = await laadBestelling(db, { token });
    if (!b) return json(404, { error: "Bestelling niet gevonden" });

    if (actie === "namen") {
      const namen = Array.isArray(body.namen) ? body.namen : [];
      const eigen = new Set(b.tickets.map((t) => t.id));
      for (const n of namen as Array<Record<string, unknown>>) {
        if (typeof n?.ticketId !== "string" || !UUID_RE.test(n.ticketId) || !eigen.has(n.ticketId)) continue;
        const naam = typeof n.naam === "string" ? n.naam.trim().slice(0, 120) : "";
        const { error } = await db.from("tickets").update({ naam: naam || null }).eq("id", n.ticketId).eq("bestelling_id", b.id);
        if (error) throw error;
      }
      if (typeof body.dieet === "string") {
        const { error } = await db.from("bestellingen").update({ dieet: body.dieet.trim().slice(0, 1000) || null }).eq("id", b.id);
        if (error) throw error;
      }
      b = (await laadBestelling(db, { id: b.id }))!;
    }

    if (actie === "betalen") {
      if (!kanBetalen(b, nu)) return json(409, { error: "Voor deze bestelling kan niet meer betaald worden." });
      const redirect = `${getPortalBaseUrl(origin)}/mijn-bestelling/${b.portaal_token}?betaling=terug`;
      const webhook = `${Deno.env.get("SUPABASE_URL")}/functions/v1/mollie-webhook`;
      try {
        const payment = await maakBetaling({
          bedrag: Number(b.totaal),
          omschrijving: `${b.nummer} ${b.edities?.evenementen?.titel ?? ""}`.trim(),
          redirectUrl: redirect,
          webhookUrl: webhook,
          metadata: { bestelling_id: b.id, nummer: b.nummer },
        });
        const { error } = await db.from("betalingen").insert({
          bestelling_id: b.id,
          provider: "mollie",
          provider_id: payment.id,
          bedrag: Number(b.totaal),
          methode: payment.method ?? null,
          status: payment.status,
          checkout_url: checkoutUrl(payment),
        });
        if (error) throw error;
        // Zolang de nieuwe checkout loopt, mag de termijn niet net verstrijken.
        if (b.status === "wacht_op_betaling" && b.betaaltermijn_tot && new Date(b.betaaltermijn_tot).getTime() - nu.getTime() < 30 * 60_000) {
          await db.from("bestellingen").update({ betaaltermijn_tot: betaaltermijnTot(nu).toISOString() }).eq("id", b.id);
        }
        return json(200, { checkoutUrl: checkoutUrl(payment) });
      } catch (e) {
        if (e instanceof MollieFout) return json(502, { error: "De betaalprovider gaf een fout. Probeer het later opnieuw of maak het bedrag over." });
        throw e;
      }
    }

    const [bank, factuur, betaling] = await Promise.all([
      kanBetalen(b, nu) ? laadBankgegevens(db) : Promise.resolve(null),
      b.factuur_id ? db.from("bureau_invoices").select("invoice_number").eq("id", b.factuur_id).maybeSingle() : Promise.resolve({ data: null }),
      db.from("betalingen").select("status, aangemaakt_at").eq("bestelling_id", b.id).order("aangemaakt_at", { ascending: false }).limit(1).maybeSingle(),
    ]);
    return json(200, bouwPortaalView(b, {
      bank,
      factuurnummer: (factuur as { data: { invoice_number: string } | null }).data?.invoice_number ?? null,
      laatsteBetaling: (betaling as { data: { status: string; aangemaakt_at: string } | null }).data ?? null,
      nu,
    }));
  } catch (e) {
    console.error("[bestelling-portaal]", e instanceof Error ? e.message : JSON.stringify(e));
    return json(500, { error: "Er ging iets mis. Probeer het later opnieuw." });
  }
}

if (import.meta.main) Deno.serve(handler);
