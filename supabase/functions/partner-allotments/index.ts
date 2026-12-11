/**
 * Allotments in het partnerportaal (docs/plan-thematische-reizen.md, fase 2).
 * Toegang met het partnertoken, zoals de andere portaalfuncties.
 *
 *  - ophalen: alle verzoeken van de partner met hun allotments, de
 *    verkoopstand per allotment en, na de releasedatum (of als het bureau de
 *    lijst gestuurd heeft), de kamerlijst met namen en dieet;
 *  - beantwoorden: per allotment toezeggen, aanpassen (ander aantal, andere
 *    prijs of toeslag) of weigeren, met een bericht; is alles van een verzoek
 *    beantwoord, dan krijgt het bureau één mail.
 */
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { getPortalBaseUrl } from "../_shared/email-templates.ts";
import {
  ALLOTMENT_SELECT,
  type AllotmentRij,
  bouwAntwoordmail,
  bureauAdres,
  type KamerlijstRij,
  laadKamerlijst,
  laadVerzoek,
  stuurAllotmentMail,
} from "../_shared/allotment.ts";
import { standenUitRijen } from "../_shared/evenementen.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface Antwoord {
  allotmentId: string;
  antwoord: "toezeggen" | "aanpassen" | "weigeren";
  aantal: number | null;
  bijdragePp: number | null;
  toeslagEenpersoons: number | null;
  bericht: string | null;
}

/** Puur: ruwe body naar een geldig antwoord van de partner. */
export function valideerAntwoord(body: unknown): { ok: true; antwoord: Antwoord } | { ok: false; fout: string } {
  if (!body || typeof body !== "object") return { ok: false, fout: "Ongeldige aanvraag" };
  const b = body as Record<string, unknown>;
  if (typeof b.allotmentId !== "string" || !UUID_RE.test(b.allotmentId)) return { ok: false, fout: "Het allotment ontbreekt" };
  const antwoord = b.antwoord === "toezeggen" || b.antwoord === "aanpassen" || b.antwoord === "weigeren" ? b.antwoord : null;
  if (!antwoord) return { ok: false, fout: "Kies toezeggen, aanpassen of weigeren" };
  const getal = (v: unknown) => (v === null || v === undefined || v === "" ? null : Number.isFinite(Number(v)) ? Number(v) : NaN);
  const aantal = getal(b.aantal);
  const bijdrage = getal(b.bijdragePp);
  const toeslag = getal(b.toeslagEenpersoons);
  if (antwoord === "aanpassen") {
    if (aantal === null || !Number.isInteger(aantal) || aantal < 0 || aantal > 500) return { ok: false, fout: "Vul het aantal kamers in dat u kunt toezeggen" };
    if (bijdrage !== null && (Number.isNaN(bijdrage) || bijdrage < 0)) return { ok: false, fout: "De prijs per persoon per nacht klopt niet" };
    if (toeslag !== null && (Number.isNaN(toeslag) || toeslag < 0)) return { ok: false, fout: "De toeslag klopt niet" };
  }
  return {
    ok: true,
    antwoord: {
      allotmentId: b.allotmentId,
      antwoord,
      aantal: antwoord === "aanpassen" ? aantal : null,
      bijdragePp: antwoord === "aanpassen" && bijdrage !== null && !Number.isNaN(bijdrage) ? bijdrage : null,
      toeslagEenpersoons: antwoord === "aanpassen" && toeslag !== null && !Number.isNaN(toeslag) ? toeslag : null,
      bericht: typeof b.bericht === "string" && b.bericht.trim() ? b.bericht.trim().slice(0, 2000) : null,
    },
  };
}

/** Puur: de kamerlijst is voor de partner zichtbaar na de releasedatum of als het bureau hem gestuurd heeft. */
export const kamerlijstZichtbaar = (a: Pick<AllotmentRij, "status" | "releasedatum" | "kamerlijst_verzonden_at">, vandaag: string): boolean =>
  a.status === "vrijgegeven" || a.status === "afgerekend" || !!a.kamerlijst_verzonden_at || (!!a.releasedatum && a.releasedatum <= vandaag);

export async function handler(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json(405, { error: "Alleen POST" });

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json(400, { error: "Ongeldige aanvraag" });
  }
  const token = typeof body.token === "string" ? body.token.trim() : "";
  if (!token) return json(400, { error: "Partnertoken ontbreekt" });
  const actie = body.actie === "beantwoorden" ? "beantwoorden" : "ophalen";

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const origin = req.headers.get("origin") || undefined;

  try {
    const { data: partner, error: eP } = await db.from("partners").select("id, name").eq("partner_token", token).eq("is_active", true).maybeSingle();
    if (eP) throw eP;
    if (!partner) return json(404, { error: "Partner niet gevonden" });
    const vandaag = new Date().toISOString().slice(0, 10);

    if (actie === "beantwoorden") {
      const v = valideerAntwoord(body);
      if (!v.ok) return json(400, { error: v.fout });
      const a = v.antwoord;
      const { data: huidig, error: eH } = await db.from("allotments").select("id, verzoek_id, partner_id, status, aantal_gevraagd, aantal, bijdrage_pp, toeslag_eenpersoons").eq("id", a.allotmentId).maybeSingle();
      if (eH) throw eH;
      if (!huidig || huidig.partner_id !== partner.id) return json(404, { error: "Allotment niet gevonden" });
      if (!["uitgevraagd", "toegezegd", "aangepast"].includes(huidig.status)) return json(409, { error: "Dit allotment is al afgerond." });
      const nu = new Date().toISOString();
      const update: Record<string, unknown> = { beantwoord_at: nu, bericht_partner: a.bericht };
      if (a.antwoord === "weigeren") {
        Object.assign(update, { status: "geweigerd", aantal: 0 });
      } else if (a.antwoord === "toezeggen") {
        Object.assign(update, { status: "toegezegd", aantal: huidig.aantal_gevraagd });
      } else {
        const aangepast = a.aantal !== huidig.aantal_gevraagd || (a.bijdragePp !== null && a.bijdragePp !== Number(huidig.bijdrage_pp)) || (a.toeslagEenpersoons !== null && a.toeslagEenpersoons !== Number(huidig.toeslag_eenpersoons));
        Object.assign(update, {
          status: a.aantal === 0 ? "geweigerd" : aangepast ? "aangepast" : "toegezegd",
          aantal: a.aantal,
          ...(a.bijdragePp !== null ? { bijdrage_pp: a.bijdragePp } : {}),
          ...(a.toeslagEenpersoons !== null ? { toeslag_eenpersoons: a.toeslagEenpersoons } : {}),
        });
      }
      const { error: eU } = await db.from("allotments").update(update).eq("id", a.allotmentId);
      if (eU) throw eU;

      // Verzoek bijwerken en het bureau mailen zodra alles beantwoord is.
      let bureauGemaild = false;
      if (huidig.verzoek_id) {
        const verzoek = await laadVerzoek(db, huidig.verzoek_id);
        if (verzoek) {
          const berichten = a.bericht ? [...verzoek.berichten, { van: "partner", tekst: a.bericht, at: nu }] : verzoek.berichten;
          const allesBeantwoord = verzoek.allotments.every((x) => x.status !== "uitgevraagd");
          await db.from("allotmentverzoeken").update({ berichten, ...(allesBeantwoord && verzoek.status === "open" ? { status: "beantwoord", beantwoord_at: nu } : {}) }).eq("id", verzoek.id);
          if (allesBeantwoord && verzoek.status === "open") {
            try {
              const adminUrl = `${getPortalBaseUrl(origin)}/admin/evenementen/${verzoek.evenement_id}`;
              await stuurAllotmentMail(db, "antwoord", bouwAntwoordmail(verzoek, adminUrl), { email: await bureauAdres(db), naam: "Bureau Vlieland" }, { partnerId: partner.id, idempotencyKey: `${verzoek.id}-antwoord-${nu}`, extra: { verzoek_id: verzoek.id } });
              bureauGemaild = true;
            } catch (e) {
              console.error("[partner-allotments] bureaumail:", e instanceof Error ? e.message : String(e));
            }
          }
        }
      }
      return json(200, { ok: true, status: update.status, bureauGemaild });
    }

    // Ophalen.
    const [{ data: verzoeken, error: eV }, { data: allotments, error: eA }] = await Promise.all([
      db.from("allotmentverzoeken").select("id, evenement_id, titel, bericht, releasedatum, status, berichten, verzonden_at, beantwoord_at, created_at, evenementen(id, titel, slug)").eq("partner_id", partner.id).order("created_at", { ascending: false }),
      db.from("allotments").select(ALLOTMENT_SELECT).eq("partner_id", partner.id).order("aankomst"),
    ]);
    if (eV) throw eV;
    if (eA) throw eA;
    const rijen = (allotments ?? []) as unknown as AllotmentRij[];
    const editieIds = [...new Set(rijen.map((a) => a.editie_id))];
    const standen = new Map<string, { verkocht: number; gereserveerd: number }>();
    await Promise.all(editieIds.map(async (id) => {
      const { data } = await db.rpc("editie_verkoopstand", { p_editie_id: id });
      for (const [k, v] of standenUitRijen(data ?? []).allotments) standen.set(k, { verkocht: v.verkocht, gereserveerd: v.gereserveerd });
    }));
    const kamerlijsten: Record<string, KamerlijstRij[]> = {};
    await Promise.all(rijen.filter((a) => kamerlijstZichtbaar(a, vandaag) && (standen.get(a.id)?.verkocht ?? 0) > 0).map(async (a) => {
      kamerlijsten[a.id] = (await laadKamerlijst(db, a.id)).filter((r) => r.status === "betaald");
    }));
    return json(200, {
      partner: { id: partner.id, name: partner.name },
      verzoeken: verzoeken ?? [],
      allotments: rijen.map((a) => ({ ...a, stand: standen.get(a.id) ?? { verkocht: 0, gereserveerd: 0 }, kamerlijstZichtbaar: kamerlijstZichtbaar(a, vandaag), kamerlijst: kamerlijsten[a.id] ?? null })),
    });
  } catch (e) {
    console.error("[partner-allotments]", e instanceof Error ? e.message : JSON.stringify(e));
    return json(500, { error: "Er ging iets mis. Probeer het later opnieuw." });
  }
}

if (import.meta.main) Deno.serve(handler);
