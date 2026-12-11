/**
 * Kassa, stap 3: de bestelling plaatsen (docs/plan-thematische-reizen.md,
 * fase 1). Publiek, geen login.
 *
 * Wat hier gebeurt, in volgorde:
 *  1. invoer controleren (editie open, koper, akkoord met voorwaarden);
 *  2. catalogus en verkoopstand laden, kortingscode controleren;
 *  3. per ticketsoort kijken of het aantal nu nog verkoopbaar is (pool met
 *     buffer, eigen maximum, venster, minimum en maximum per bestelling);
 *     bij een arrangement (ticket met logies) moet er een kamer bij, en
 *     die moet nog vrij zijn in het allotment van het hotel (fase 2);
 *  4. prijs berekenen met dezelfde logica als de kassa (`_shared/evenementen`);
 *  5. bestelling en regels opslaan: bij Mollie als reservering van vijftien
 *     minuten, bij overschrijving als 'wacht op betaling' met twee dagen;
 *  6. Mollie-betaling aanmaken en de checkout-link teruggeven, of de
 *     bevestiging met bankgegevens mailen.
 *
 * Een bestelling van nul euro (alles gratis met code) is meteen betaald.
 */
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import {
  type Allotment,
  allotmentUitRij,
  type AllotmentRij,
  berekenBestelling,
  beschikbaar,
  kamersNodig,
  VERBLIJF_TEKST,
  verblijfVerkoopbaar,
  type Verblijfwens,
  VERDELING_TEKST,
  verdeelBezetting,
  betaaltermijnTot,
  CODE_TEKST,
  codeOntgrendelt,
  controleerCode,
  gereserveerdTot,
  type Kortingscode,
  kortingscodeUitRij,
  type KortingscodeRij,
  type Optie,
  optieUitRij,
  type OptieRij,
  type Pool,
  standenUitRijen,
  type Ticketsoort,
  ticketsoortUitRij,
  type TicketsoortRij,
  VERKOOPBAAR_TEKST,
  verkoopbaar,
} from "../_shared/evenementen.ts";
import { checkoutUrl, maakBetaling, MollieFout } from "../_shared/mollie.ts";
import { laadBankgegevens, laadBestelling, overschrijving, portaalUrl, stuurBestelmail, verwerkBetaald } from "../_shared/bestelling.ts";
import { getPortalBaseUrl } from "../_shared/email-templates.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;

export interface Invoer {
  editieId: string;
  tickets: Array<{ ticketsoortId: string; aantal: number }>;
  opties: Array<{ optieId: string; aantal: number }>;
  code: string | null;
  verblijf: Verblijfwens | null;
  koper: { naam: string; email: string; telefoon: string | null };
  dieet: string | null;
  opmerkingen: string | null;
  bootAntwoord: string | null;
  betaalwijze: "mollie" | "overschrijving";
}

const tekst = (v: unknown, max: number): string | null => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);

/** Puur: ruwe body naar geldige invoer, of een foutmelding voor de gast. */
export function valideerInvoer(body: unknown): { ok: true; invoer: Invoer } | { ok: false; fout: string } {
  if (!body || typeof body !== "object") return { ok: false, fout: "Ongeldige aanvraag." };
  const b = body as Record<string, unknown>;
  if (typeof b.editieId !== "string" || !UUID_RE.test(b.editieId)) return { ok: false, fout: "De editie ontbreekt." };

  const lees = (lijst: unknown, sleutel: string) => {
    if (!Array.isArray(lijst)) return [];
    const uit: Array<{ id: string; aantal: number }> = [];
    for (const x of lijst) {
      if (!x || typeof x !== "object") continue;
      const id = (x as Record<string, unknown>)[sleutel];
      const aantal = Number((x as Record<string, unknown>).aantal);
      if (typeof id === "string" && UUID_RE.test(id) && Number.isInteger(aantal) && aantal > 0 && aantal <= 50) uit.push({ id, aantal });
    }
    return uit;
  };
  const tickets = lees(b.tickets, "ticketsoortId").map((t) => ({ ticketsoortId: t.id, aantal: t.aantal }));
  const opties = lees(b.opties, "optieId").map((o) => ({ optieId: o.id, aantal: o.aantal }));
  if (tickets.length === 0) return { ok: false, fout: "Kies minimaal één ticket." };

  let verblijf: Verblijfwens | null = null;
  if (b.verblijf && typeof b.verblijf === "object") {
    const v = b.verblijf as Record<string, unknown>;
    const klein = (x: unknown) => (Number.isInteger(Number(x)) && Number(x) >= 0 && Number(x) <= 50 ? Number(x) : null);
    const een = klein(v.een ?? 0), delen = klein(v.delen ?? 0), voor = klein(v.extraNachtenVoor ?? 0), na = klein(v.extraNachtenNa ?? 0);
    if (typeof v.allotmentId !== "string" || !UUID_RE.test(v.allotmentId) || een === null || delen === null || voor === null || na === null) {
      return { ok: false, fout: "De kamerkeuze is niet volledig." };
    }
    verblijf = { allotmentId: v.allotmentId, een, delen, extraNachtenVoor: voor, extraNachtenNa: na };
  }

  const koper = (b.koper ?? {}) as Record<string, unknown>;
  const naam = tekst(koper.naam, 120);
  const email = tekst(koper.email, 200)?.toLowerCase() ?? null;
  if (!naam || naam.length < 2) return { ok: false, fout: "Vul uw naam in." };
  if (!email || !EMAIL_RE.test(email)) return { ok: false, fout: "Vul een geldig e-mailadres in." };
  if (b.akkoord !== true) return { ok: false, fout: "Ga akkoord met de voorwaarden om te bestellen." };
  const betaalwijze = b.betaalwijze === "overschrijving" ? "overschrijving" : b.betaalwijze === "mollie" ? "mollie" : null;
  if (!betaalwijze) return { ok: false, fout: "Kies hoe u wilt betalen." };

  return {
    ok: true,
    invoer: {
      editieId: b.editieId,
      tickets,
      opties,
      code: tekst(b.code, 40),
      verblijf,
      koper: { naam, email, telefoon: tekst(koper.telefoon, 40) },
      dieet: tekst(b.dieet, 1000),
      opmerkingen: tekst(b.opmerkingen, 2000),
      bootAntwoord: tekst(b.bootAntwoord, 40),
      betaalwijze,
    },
  };
}

interface Catalogus {
  ticketsoorten: Ticketsoort[];
  opties: Optie[];
  pools: Pool[];
  codes: Kortingscode[];
  allotments?: Allotment[];
}

/**
 * Puur: controleert of alles wat gevraagd wordt nu verkoopbaar is en geeft de
 * berekening terug. Fouten zijn teksten voor de gast.
 */
export function controleerBestelling(
  invoer: Invoer,
  catalogus: Catalogus,
  standen: ReturnType<typeof standenUitRijen>,
  nu: Date,
): { ok: true; berekening: ReturnType<typeof berekenBestelling>; code: Kortingscode | null } | { ok: false; fout: string } {
  let code: Kortingscode | null = null;
  if (invoer.code) {
    const c = controleerCode(invoer.code, catalogus.codes, nu);
    if (!c.ok) return { ok: false, fout: CODE_TEKST[c.reden] };
    code = c.code;
  }

  const poolVraag = new Map<string, number>();
  for (const t of invoer.tickets) {
    const soort = catalogus.ticketsoorten.find((s) => s.id === t.ticketsoortId);
    if (!soort) return { ok: false, fout: "Een gekozen ticket bestaat niet meer. Vernieuw de pagina." };
    const pool = soort.poolId ? catalogus.pools.find((p) => p.id === soort.poolId) ?? null : null;
    const v = verkoopbaar(soort, t.aantal, {
      nu,
      pool,
      stand: soort.poolId ? standen.pools.get(soort.poolId) : undefined,
      soortBezet: standen.soorten.get(soort.id) ?? 0,
      codeOntgrendelt: codeOntgrendelt(code, soort),
    });
    if (!v.ok) return { ok: false, fout: `${soort.naam}: ${VERKOOPBAAR_TEKST[v.reden]}` };
    if (soort.poolId) poolVraag.set(soort.poolId, (poolVraag.get(soort.poolId) ?? 0) + t.aantal);
  }
  // Twee ticketsoorten op dezelfde pool: samen niet meer dan er vrij is.
  for (const [poolId, vraag] of poolVraag) {
    const pool = catalogus.pools.find((p) => p.id === poolId);
    if (pool && beschikbaar(pool, standen.pools.get(poolId)) < vraag) {
      return { ok: false, fout: `Er zijn nog maar ${beschikbaar(pool, standen.pools.get(poolId))} plaatsen voor ${pool.naam}.` };
    }
  }
  for (const o of invoer.opties) {
    const optie = catalogus.opties.find((x) => x.id === o.optieId);
    if (!optie) return { ok: false, fout: "Een gekozen extra bestaat niet meer. Vernieuw de pagina." };
    if (optie.alleenMetCode && !(code && code.soort === "optie_gratis" && (code.geldigVoorOpties.length === 0 || code.geldigVoorOpties.includes(optie.id)))) {
      return { ok: false, fout: `${optie.naam} is alleen met een code te bestellen.` };
    }
    if (optie.poolId) {
      const pool = catalogus.pools.find((p) => p.id === optie.poolId);
      const aantal = optie.per === "bestelling" ? 1 : o.aantal;
      if (pool && beschikbaar(pool, standen.pools.get(pool.id)) < aantal) return { ok: false, fout: `${optie.naam}: ${VERKOOPBAAR_TEKST.vol}` };
    }
  }

  // Verblijf: een arrangement heeft een kamer nodig; een los ticket mag er een bij hebben.
  const personen = invoer.tickets.reduce((s, t) => s + t.aantal, 0);
  const arrangement = invoer.tickets.some((t) => catalogus.ticketsoorten.find((s) => s.id === t.ticketsoortId)?.bevatLogies);
  if (arrangement && !invoer.verblijf) return { ok: false, fout: "Kies een hotel voor uw verblijf." };
  if (invoer.verblijf) {
    const allotment = (catalogus.allotments ?? []).find((a) => a.id === invoer.verblijf!.allotmentId);
    if (!allotment) return { ok: false, fout: "Dit hotel is niet meer beschikbaar voor deze editie. Kies een ander hotel." };
    const verdeling = verdeelBezetting(personen, invoer.verblijf.een, invoer.verblijf.delen);
    if (!verdeling.ok) return { ok: false, fout: VERDELING_TEKST[verdeling.reden] };
    const kamers = kamersNodig(verdeling);
    const v = verblijfVerkoopbaar(allotment, invoer.verblijf, kamers, { vandaag: nu.toISOString().slice(0, 10), stand: standen.allotments?.get(allotment.id) });
    if (!v.ok) return { ok: false, fout: `${allotment.partnerNaam}: ${VERBLIJF_TEKST[v.reden]}` };
  }

  const berekening = berekenBestelling({ tickets: invoer.tickets, opties: invoer.opties, verblijf: invoer.verblijf }, catalogus, code);
  if (berekening.aantalPersonen <= 0) return { ok: false, fout: "Kies minimaal één ticket." };
  return { ok: true, berekening, code };
}

export async function handler(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json(405, { error: "Alleen POST" });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json(400, { error: "Ongeldige aanvraag." });
  }
  const v = valideerInvoer(body);
  if (!v.ok) return json(400, { error: v.fout });
  const invoer = v.invoer;
  const origin = req.headers.get("origin") || undefined;
  const nu = new Date();

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  try {
    const { data: editie, error: eEditie } = await db
      .from("edities")
      .select("id, evenement_id, status, verkoop_open, verkoop_sluit, vraag_boot, evenementen(id, titel, slug, status, organisatoren(id, naam, slug, afzender_naam, antwoord_email, voorwaarden_url, verkoopmodel, commissie_percentage))")
      .eq("id", invoer.editieId)
      .maybeSingle();
    if (eEditie) throw eEditie;
    const ev = (editie as { evenementen?: { status: string; titel: string; organisatoren: Record<string, unknown> | null } | null } | null)?.evenementen;
    if (!editie || !ev || ev.status !== "gepubliceerd") return json(404, { error: "Dit evenement is niet gevonden." });
    if (editie.status !== "open") return json(409, { error: editie.status === "afgelast" ? "Deze editie is afgelast." : "De verkoop voor deze editie is gesloten." });
    if (editie.verkoop_open && new Date(editie.verkoop_open) > nu) return json(409, { error: VERKOOPBAAR_TEKST.nog_niet_open });
    if (editie.verkoop_sluit && new Date(editie.verkoop_sluit) <= nu) return json(409, { error: VERKOOPBAAR_TEKST.gesloten });

    const [soorten, opties, pools, codes, standen, allotments] = await Promise.all([
      db.from("ticketsoorten").select("id, naam, prijs, btw_tarief, pool_id, maximum, verkoop_open, verkoop_sluit, min_per_bestelling, max_per_bestelling, zichtbaarheid, bevat_logies, nachten").eq("editie_id", editie.id).eq("actief", true),
      db.from("opties").select("id, naam, prijs, btw_tarief, per, pool_id, alleen_met_code").eq("editie_id", editie.id).eq("actief", true),
      db.from("capaciteitspools").select("id, naam, maximum, buffer").eq("editie_id", editie.id),
      db.from("kortingscodes").select("id, code, soort, waarde, geldig_voor, max_gebruik, gebruikt, geldig_van, geldig_tot, editie_id").eq("evenement_id", editie.evenement_id).eq("actief", true),
      db.rpc("editie_verkoopstand", { p_editie_id: editie.id }),
      db.from("allotments_publiek").select("id, partner_id, partner_naam, kamertype, max_bezetting, aantal, bijdrage_pp, toeslag_eenpersoons, verlenging_prijs_per_nacht, max_extra_nachten, btw_tarief, verzorging, aankomst, vertrek, releasedatum").eq("editie_id", editie.id),
    ]);
    for (const r of [soorten, opties, pools, codes, standen, allotments]) if (r.error) throw r.error;

    const catalogus: Catalogus = {
      ticketsoorten: ((soorten.data ?? []) as TicketsoortRij[]).map(ticketsoortUitRij),
      opties: ((opties.data ?? []) as OptieRij[]).map(optieUitRij),
      pools: ((pools.data ?? []) as Pool[]).map((p) => ({ id: p.id, naam: p.naam, maximum: Number(p.maximum), buffer: Number(p.buffer) })),
      codes: ((codes.data ?? []) as Array<KortingscodeRij & { editie_id: string | null }>)
        .filter((c) => !c.editie_id || c.editie_id === editie.id)
        .map(kortingscodeUitRij),
      allotments: ((allotments.data ?? []) as AllotmentRij[]).map(allotmentUitRij),
    };
    const controle = controleerBestelling(invoer, catalogus, standenUitRijen(standen.data ?? []), nu);
    if (!controle.ok) return json(409, { error: controle.fout });
    const { berekening, code } = controle;

    const gratis = berekening.totaal <= 0;
    const viaMollie = invoer.betaalwijze === "mollie" && !gratis;
    const { data: bestelling, error: eBestelling } = await db
      .from("bestellingen")
      .insert({
        editie_id: editie.id,
        koper_naam: invoer.koper.naam,
        koper_email: invoer.koper.email,
        koper_telefoon: invoer.koper.telefoon,
        aantal_personen: berekening.aantalPersonen,
        status: viaMollie ? "gereserveerd" : "wacht_op_betaling",
        gereserveerd_tot: viaMollie ? gereserveerdTot(nu).toISOString() : null,
        betaaltermijn_tot: viaMollie ? null : betaaltermijnTot(nu).toISOString(),
        totaal: berekening.totaal,
        korting: berekening.korting,
        kortingscode_id: code?.id ?? null,
        voorwaarden_akkoord_at: nu.toISOString(),
        handtekening_naam: invoer.koper.naam,
        organisator_snapshot: ev.organisatoren,
        dieet: invoer.dieet,
        opmerkingen: invoer.opmerkingen,
        boot_antwoord: invoer.bootAntwoord,
        ip: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
        user_agent: req.headers.get("user-agent")?.slice(0, 300) ?? null,
      })
      .select("id, nummer, portaal_token")
      .single();
    if (eBestelling) throw eBestelling;

    const regels = berekening.regels.map((r, i) => {
      const soort = r.soort === "ticket" ? catalogus.ticketsoorten.find((s) => s.id === r.verwijzing) : null;
      const optie = r.soort === "optie" ? catalogus.opties.find((o) => o.id === r.verwijzing) : null;
      return {
        bestelling_id: bestelling.id,
        soort: r.soort,
        ticketsoort_id: soort?.id ?? null,
        optie_id: optie?.id ?? null,
        pool_id: soort?.poolId ?? optie?.poolId ?? null,
        omschrijving: r.omschrijving,
        aantal: r.aantal,
        prijs_per_stuk: r.prijsPerStuk,
        btw_tarief: r.btwTarief,
        bedrag: r.bedrag,
        nachten: r.soort === "kamer" ? r.nachten ?? null : soort?.nachten ?? null,
        verkoper: r.verkoper,
        sort_order: i,
        allotment_id: r.allotmentId ?? null,
        bezetting: r.bezetting ?? null,
        kamers: r.kamers ?? 0,
        aankomst: r.aankomst ?? null,
        vertrek: r.vertrek ?? null,
      };
    });
    const { error: eRegels } = await db.from("bestelregels").insert(regels);
    if (eRegels) throw eRegels;

    const basis = { bestellingId: bestelling.id, nummer: bestelling.nummer, token: bestelling.portaal_token, totaal: berekening.totaal };

    if (gratis) {
      await verwerkBetaald(db, bestelling.id, { provider: "handmatig", origin });
      return json(200, { ...basis, status: "betaald", portaalUrl: `${getPortalBaseUrl(origin)}/mijn-bestelling/${bestelling.portaal_token}` });
    }

    if (viaMollie) {
      const redirect = `${getPortalBaseUrl(origin)}/mijn-bestelling/${bestelling.portaal_token}?betaling=terug`;
      const webhook = `${Deno.env.get("SUPABASE_URL")}/functions/v1/mollie-webhook`;
      let payment;
      try {
        payment = await maakBetaling({
          bedrag: berekening.totaal,
          omschrijving: `${bestelling.nummer} ${ev.titel}`,
          redirectUrl: redirect,
          webhookUrl: webhook,
          metadata: { bestelling_id: bestelling.id, nummer: bestelling.nummer },
        });
      } catch (e) {
        // Mollie onbereikbaar: de bestelling blijft staan als 'wacht op betaling'
        // zodat de gast per overschrijving of later alsnog kan betalen.
        console.error("[bestelling-plaatsen] Mollie:", e instanceof Error ? e.message : String(e));
        await db.from("bestellingen").update({ status: "wacht_op_betaling", gereserveerd_tot: null, betaaltermijn_tot: betaaltermijnTot(nu).toISOString() }).eq("id", bestelling.id);
        const b = await laadBestelling(db, { id: bestelling.id });
        if (b) await stuurBestelmail(db, b, "wacht_op_betaling", { origin }).catch((err) => console.error("[bestelling-plaatsen] mail:", err?.message ?? err));
        return json(200, { ...basis, status: "wacht_op_betaling", mollieMislukt: true, portaalUrl: b ? portaalUrl(b, origin) : null });
      }
      const { error: eBet } = await db.from("betalingen").insert({
        bestelling_id: bestelling.id,
        provider: "mollie",
        provider_id: payment.id,
        bedrag: berekening.totaal,
        methode: payment.method ?? null,
        status: payment.status,
        checkout_url: checkoutUrl(payment),
      });
      if (eBet) throw eBet;
      return json(200, { ...basis, status: "gereserveerd", checkoutUrl: checkoutUrl(payment) });
    }

    const b = await laadBestelling(db, { id: bestelling.id });
    if (!b) throw new Error("Bestelling na opslaan niet gevonden");
    const bank = await laadBankgegevens(db);
    try {
      await stuurBestelmail(db, b, "wacht_op_betaling", { origin });
    } catch (e) {
      console.error("[bestelling-plaatsen] mail wacht_op_betaling:", e instanceof Error ? e.message : String(e));
    }
    return json(200, { ...basis, status: "wacht_op_betaling", overschrijving: overschrijving(b, bank), portaalUrl: portaalUrl(b, origin) });
  } catch (e) {
    if (e instanceof MollieFout) return json(502, { error: "De betaalprovider gaf een fout. Probeer het opnieuw of kies overschrijving." });
    console.error("[bestelling-plaatsen]", e instanceof Error ? e.message : JSON.stringify(e));
    return json(500, { error: "Bestellen is niet gelukt. Probeer het later opnieuw." });
  }
}

if (import.meta.main) Deno.serve(handler);
