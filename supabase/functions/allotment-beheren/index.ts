/**
 * Beheer van allotments door het bureau (admin; docs/plan-thematische-reizen.md,
 * fase 2). Acties:
 *  - uitvragen: één verzoek aan één logiespartner voor één of meer edities
 *    (een reeks), met per editie en kamertype het gevraagde aantal en de
 *    prijs; de partner krijgt een mail met de link naar het portaal;
 *  - herinneren: de herinnering nu sturen (de cron doet het na zeven dagen);
 *  - vrijgeven: een allotment nu vrijgeven en de kamerlijst sturen (de cron
 *    doet het op de releasedatum);
 *  - kamerlijst_sturen: de (voorlopige) kamerlijst nog eens aan het hotel
 *    mailen, bijvoorbeeld na een wijziging;
 *  - sluiten: een verzoek sluiten; openstaande regels worden geweigerd.
 */
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { vereisAdmin } from "../_shared/admin-auth.ts";
import {
  bouwKamerlijstmail,
  bouwVerzoekmail,
  laadAllotment,
  laadKamerlijst,
  laadVerzoek,
  partnerMailadres,
  stuurAllotmentMail,
} from "../_shared/allotment.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATUM_RE = /^\d{4}-\d{2}-\d{2}$/;
const VERZORGING = new Set(["logies", "logies_ontbijt", "halfpension"]);

export interface UitvraagRegel {
  editieId: string;
  roomTypeId: string | null;
  kamertype: string;
  maxBezetting: number;
  aantal: number;
  prijsPerNacht: number | null;
  bijdragePp: number;
  toeslagEenpersoons: number;
  verlengingPrijsPerNacht: number | null;
  maxExtraNachten: number;
  btwTarief: number;
  verzorging: string;
  aankomst: string;
  vertrek: string;
}

export interface Uitvraag {
  partnerId: string;
  evenementId: string;
  titel: string;
  bericht: string | null;
  releasedatum: string | null;
  regels: UitvraagRegel[];
}

const getal = (v: unknown, fallback: number | null = null): number | null => {
  if (v === null || v === undefined || v === "") return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

/** Puur: ruwe body naar een geldige uitvraag, of een fout voor het beheer. */
export function valideerUitvraag(body: unknown): { ok: true; uitvraag: Uitvraag } | { ok: false; fout: string } {
  if (!body || typeof body !== "object") return { ok: false, fout: "Ongeldige aanvraag" };
  const b = body as Record<string, unknown>;
  if (typeof b.partnerId !== "string" || !b.partnerId.trim()) return { ok: false, fout: "Kies een logiespartner" };
  if (typeof b.evenementId !== "string" || !UUID_RE.test(b.evenementId)) return { ok: false, fout: "Het evenement ontbreekt" };
  const titel = typeof b.titel === "string" && b.titel.trim() ? b.titel.trim().slice(0, 160) : null;
  if (!titel) return { ok: false, fout: "Geef het verzoek een titel" };
  const releasedatum = typeof b.releasedatum === "string" && DATUM_RE.test(b.releasedatum) ? b.releasedatum : null;
  if (!Array.isArray(b.regels) || b.regels.length === 0) return { ok: false, fout: "Voeg minimaal één kamertype voor één editie toe" };
  const regels: UitvraagRegel[] = [];
  for (const x of b.regels) {
    if (!x || typeof x !== "object") continue;
    const r = x as Record<string, unknown>;
    if (typeof r.editieId !== "string" || !UUID_RE.test(r.editieId)) return { ok: false, fout: "Een regel mist de editie" };
    const kamertype = typeof r.kamertype === "string" ? r.kamertype.trim().slice(0, 120) : "";
    if (!kamertype) return { ok: false, fout: "Een regel mist het kamertype" };
    const aantal = getal(r.aantal);
    if (aantal === null || !Number.isInteger(aantal) || aantal < 1 || aantal > 500) return { ok: false, fout: `${kamertype}: vul het aantal kamers in` };
    const bijdrage = getal(r.bijdragePp);
    if (bijdrage === null || bijdrage < 0) return { ok: false, fout: `${kamertype}: vul de prijs per persoon per nacht in` };
    const aankomst = typeof r.aankomst === "string" && DATUM_RE.test(r.aankomst) ? r.aankomst : null;
    const vertrek = typeof r.vertrek === "string" && DATUM_RE.test(r.vertrek) ? r.vertrek : null;
    if (!aankomst || !vertrek || vertrek <= aankomst) return { ok: false, fout: `${kamertype}: aankomst en vertrek kloppen niet` };
    const maxBezetting = getal(r.maxBezetting, 2)!;
    regels.push({
      editieId: r.editieId,
      roomTypeId: typeof r.roomTypeId === "string" && UUID_RE.test(r.roomTypeId) ? r.roomTypeId : null,
      kamertype,
      maxBezetting: Math.min(6, Math.max(1, Math.round(maxBezetting))),
      aantal,
      prijsPerNacht: getal(r.prijsPerNacht),
      bijdragePp: bijdrage,
      toeslagEenpersoons: Math.max(0, getal(r.toeslagEenpersoons, 0)!),
      verlengingPrijsPerNacht: getal(r.verlengingPrijsPerNacht),
      maxExtraNachten: Math.min(7, Math.max(0, Math.round(getal(r.maxExtraNachten, 0)!))),
      btwTarief: getal(r.btwTarief, 9)!,
      verzorging: typeof r.verzorging === "string" && VERZORGING.has(r.verzorging) ? r.verzorging : "logies_ontbijt",
      aankomst,
      vertrek,
    });
  }
  if (!regels.length) return { ok: false, fout: "Voeg minimaal één kamertype voor één editie toe" };
  return {
    ok: true,
    uitvraag: { partnerId: b.partnerId.trim(), evenementId: b.evenementId, titel, bericht: typeof b.bericht === "string" && b.bericht.trim() ? b.bericht.trim().slice(0, 4000) : null, releasedatum, regels },
  };
}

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
  const actie = typeof body.actie === "string" ? body.actie : "";
  const origin = req.headers.get("origin") || undefined;
  const nu = new Date().toISOString();

  try {
    switch (actie) {
      case "uitvragen": {
        const v = valideerUitvraag(body);
        if (!v.ok) return json(400, { error: v.fout });
        const u = v.uitvraag;
        const { data: partner, error: eP } = await db.from("partners").select("id, name, email, contact_email, is_active").eq("id", u.partnerId).maybeSingle();
        if (eP) throw eP;
        if (!partner || !partner.is_active) return json(404, { error: "Partner niet gevonden of niet actief" });
        const { data: verzoek, error: eV } = await db
          .from("allotmentverzoeken")
          .insert({ evenement_id: u.evenementId, partner_id: u.partnerId, titel: u.titel, bericht: u.bericht, releasedatum: u.releasedatum, status: "open", berichten: u.bericht ? [{ van: "bureau", tekst: u.bericht, at: nu }] : [], verzonden_at: nu })
          .select("id")
          .single();
        if (eV) throw eV;
        const { error: eA } = await db.from("allotments").insert(u.regels.map((r) => ({
          verzoek_id: verzoek.id,
          editie_id: r.editieId,
          partner_id: u.partnerId,
          room_type_id: r.roomTypeId,
          kamertype: r.kamertype,
          max_bezetting: r.maxBezetting,
          aantal_gevraagd: r.aantal,
          aantal: r.aantal,
          prijs_per_nacht: r.prijsPerNacht,
          bijdrage_pp: r.bijdragePp,
          toeslag_eenpersoons: r.toeslagEenpersoons,
          verlenging_prijs_per_nacht: r.verlengingPrijsPerNacht,
          max_extra_nachten: r.maxExtraNachten,
          btw_tarief: r.btwTarief,
          verzorging: r.verzorging,
          aankomst: r.aankomst,
          vertrek: r.vertrek,
          releasedatum: u.releasedatum,
          status: "uitgevraagd",
        })));
        if (eA) throw eA;
        const vol = await laadVerzoek(db, verzoek.id);
        let gemaild = false;
        if (vol) {
          try {
            await stuurAllotmentMail(db, "verzoek", bouwVerzoekmail("verzoek", vol, origin), { email: partnerMailadres(vol.partner), naam: vol.partner.name }, { partnerId: vol.partner.id, idempotencyKey: `${vol.id}-verzoek`, extra: { verzoek_id: vol.id } });
            gemaild = true;
          } catch (e) {
            console.error("[allotment-beheren] verzoekmail:", e instanceof Error ? e.message : String(e));
          }
        }
        return json(200, { ok: true, verzoekId: verzoek.id, gemaild });
      }
      case "herinneren": {
        const id = typeof body.verzoekId === "string" && UUID_RE.test(body.verzoekId) ? body.verzoekId : null;
        if (!id) return json(400, { error: "Verzoek ontbreekt" });
        const v = await laadVerzoek(db, id);
        if (!v) return json(404, { error: "Verzoek niet gevonden" });
        if (!v.allotments.some((a) => a.status === "uitgevraagd")) return json(409, { error: "Er staat niets meer open in dit verzoek." });
        await stuurAllotmentMail(db, "herinnering", bouwVerzoekmail("herinnering", v, origin), { email: partnerMailadres(v.partner), naam: v.partner.name }, { partnerId: v.partner.id, idempotencyKey: `${v.id}-herinnering-${nu.slice(0, 10)}`, extra: { verzoek_id: v.id } });
        await db.from("allotmentverzoeken").update({ herinnerd_op: nu }).eq("id", v.id);
        return json(200, { ok: true });
      }
      case "vrijgeven":
      case "kamerlijst_sturen": {
        const id = typeof body.allotmentId === "string" && UUID_RE.test(body.allotmentId) ? body.allotmentId : null;
        if (!id) return json(400, { error: "Allotment ontbreekt" });
        const a = await laadAllotment(db, id);
        if (!a) return json(404, { error: "Allotment niet gevonden" });
        if (!["toegezegd", "aangepast", "vrijgegeven"].includes(a.status)) return json(409, { error: "Alleen een toegezegd allotment heeft een kamerlijst." });
        const rijen = await laadKamerlijst(db, a.id);
        await stuurAllotmentMail(db, "kamerlijst", bouwKamerlijstmail(a, rijen, origin), { email: partnerMailadres(a.partners), naam: a.partners.name }, { partnerId: a.partner_id, idempotencyKey: `${a.id}-kamerlijst-${nu}`, extra: { allotment_id: a.id, handmatig: true } });
        const update: Record<string, unknown> = { kamerlijst_verzonden_at: nu };
        if (actie === "vrijgeven" && a.status !== "vrijgegeven") Object.assign(update, { status: "vrijgegeven", vrijgegeven_at: nu });
        const { error } = await db.from("allotments").update(update).eq("id", a.id);
        if (error) throw error;
        return json(200, { ok: true, kamers: rijen.filter((r) => r.status === "betaald").reduce((s, r) => s + r.kamers, 0) });
      }
      case "sluiten": {
        const id = typeof body.verzoekId === "string" && UUID_RE.test(body.verzoekId) ? body.verzoekId : null;
        if (!id) return json(400, { error: "Verzoek ontbreekt" });
        const { error: e1 } = await db.from("allotments").update({ status: "geweigerd", beantwoord_at: nu, bericht_partner: "Gesloten door het bureau" }).eq("verzoek_id", id).eq("status", "uitgevraagd");
        if (e1) throw e1;
        const { error: e2 } = await db.from("allotmentverzoeken").update({ status: "gesloten" }).eq("id", id);
        if (e2) throw e2;
        return json(200, { ok: true });
      }
      default:
        return json(400, { error: "Onbekende actie" });
    }
  } catch (e) {
    console.error("[allotment-beheren]", e instanceof Error ? e.message : JSON.stringify(e));
    return json(500, { error: e instanceof Error ? e.message : "Er ging iets mis" });
  }
}

if (import.meta.main) Deno.serve(handler);
