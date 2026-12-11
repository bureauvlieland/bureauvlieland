/**
 * Bestellingen van de evenementenmodule: laden, afhandelen na betaling en
 * de mails aan de koper. Gedeeld door bestelling-plaatsen, mollie-webhook,
 * bestellingen-controle, bestelling-portaal en bestelling-terugbetalen.
 *
 * Betaald is één pad (`verwerkBetaald`), of de betaling nu via Mollie,
 * via de bank of met de hand door het bureau binnenkomt: status, tickets,
 * Doeksen-code, factuur en bevestigingsmail. Idempotent: een tweede keer
 * doet niets meer.
 */
import { bootTekst, kiesDoeksenCode, type Verkoper } from "./evenementen.ts";
import { sendMailjet } from "./mailjet-send.ts";
import { logEmail } from "./email-logger.ts";
import { formatCurrencyNL, getPortalBaseUrl, sanitizeHtml, SENDER_EMAIL, SENDER_NAME, wrapEmailHtml } from "./email-templates.ts";
import { buildEpcPayload } from "./epcQr.ts";

// deno-lint-ignore no-explicit-any
export type Db = any;

export interface BestelregelRij {
  id: string;
  soort: "ticket" | "kamer" | "optie" | "korting";
  ticketsoort_id: string | null;
  optie_id: string | null;
  pool_id: string | null;
  omschrijving: string;
  aantal: number;
  prijs_per_stuk: number | string;
  btw_tarief: number | string;
  bedrag: number | string;
  verkoper: Verkoper;
  sort_order: number;
  // Fase 2, alleen bij soort 'kamer'.
  allotment_id?: string | null;
  bezetting?: string | null;
  kamers?: number | null;
  nachten?: number | null;
  aankomst?: string | null;
  vertrek?: string | null;
}

export interface TicketRij {
  id: string;
  bestelregel_id: string | null;
  ticketsoort_id: string | null;
  naam: string | null;
  code: string;
  status: string;
}

export interface BestellingRij {
  id: string;
  editie_id: string;
  nummer: string;
  koper_naam: string;
  koper_email: string;
  koper_telefoon: string | null;
  aantal_personen: number;
  status: string;
  gereserveerd_tot: string | null;
  betaaltermijn_tot: string | null;
  herinnerd_op: string | null;
  totaal: number | string;
  korting: number | string;
  kortingscode_id: string | null;
  portaal_token: string;
  factuur_id: string | null;
  dieet: string | null;
  opmerkingen: string | null;
  boot_antwoord: string | null;
  doeksen_code: string | null;
  betaald_at: string | null;
  tickets_verzonden_at: string | null;
  created_at: string;
  edities: {
    id: string;
    naam: string | null;
    begin_datum: string;
    eind_datum: string;
    doeksen_code: string | null;
    doeksen_codes: string[] | null;
    doeksen_tekst: string | null;
    project_id: string | null;
    evenementen: {
      id: string;
      titel: string;
      slug: string;
      organisatoren: { naam: string; afzender_naam: string | null; antwoord_email: string | null; voorwaarden_url: string | null } | null;
    } | null;
  } | null;
}

export interface Bestelling extends BestellingRij {
  regels: BestelregelRij[];
  tickets: TicketRij[];
}

const BESTELLING_SELECT =
  "id, editie_id, nummer, koper_naam, koper_email, koper_telefoon, aantal_personen, status, gereserveerd_tot, betaaltermijn_tot, herinnerd_op, totaal, korting, kortingscode_id, portaal_token, factuur_id, dieet, opmerkingen, boot_antwoord, doeksen_code, betaald_at, tickets_verzonden_at, created_at, " +
  "edities(id, naam, begin_datum, eind_datum, doeksen_code, doeksen_codes, doeksen_tekst, project_id, evenementen(id, titel, slug, organisatoren(naam, afzender_naam, antwoord_email, voorwaarden_url)))";

export async function laadBestelling(db: Db, waar: { id?: string; token?: string }): Promise<Bestelling | null> {
  let q = db.from("bestellingen").select(BESTELLING_SELECT);
  q = waar.id ? q.eq("id", waar.id) : q.eq("portaal_token", waar.token);
  const { data, error } = await q.maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const [{ data: regels, error: e1 }, { data: tickets, error: e2 }] = await Promise.all([
    db.from("bestelregels").select("id, soort, ticketsoort_id, optie_id, pool_id, omschrijving, aantal, prijs_per_stuk, btw_tarief, bedrag, verkoper, sort_order, allotment_id, bezetting, kamers, nachten, aankomst, vertrek").eq("bestelling_id", data.id).order("sort_order"),
    db.from("tickets").select("id, bestelregel_id, ticketsoort_id, naam, code, status").eq("bestelling_id", data.id).order("created_at"),
  ]);
  if (e1) throw e1;
  if (e2) throw e2;
  return { ...(data as BestellingRij), regels: (regels ?? []) as BestelregelRij[], tickets: (tickets ?? []) as TicketRij[] };
}

export const portaalUrl = (b: Bestelling, origin?: string): string => `${getPortalBaseUrl(origin)}/mijn-bestelling/${b.portaal_token}`;

export const evenementTitel = (b: Bestelling): string => b.edities?.evenementen?.titel ?? "uw evenement";

export function datumTekst(b: Bestelling): string {
  const e = b.edities;
  if (!e) return "";
  const f = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("nl-NL", { day: "numeric", month: "long", year: "numeric" });
  return e.begin_datum === e.eind_datum ? f(e.begin_datum) : `${f(e.begin_datum)} tot en met ${f(e.eind_datum)}`;
}

// Bankgegevens voor overschrijving ---------------------------------------------------------

export interface Bankgegevens {
  iban: string;
  begunstigde: string;
}

export async function laadBankgegevens(db: Db): Promise<Bankgegevens> {
  const { data } = await db.from("app_settings").select("id, value").in("id", ["bureau_iban", "bureau_legal_name", "bureau_company_name"]);
  const map: Record<string, string> = {};
  for (const r of (data ?? []) as Array<{ id: string; value: unknown }>) {
    map[r.id] = (typeof r.value === "string" ? r.value : JSON.stringify(r.value ?? "")).replace(/^"|"$/g, "");
  }
  return { iban: map.bureau_iban ?? "", begunstigde: map.bureau_legal_name || map.bureau_company_name || "Bureau Vlieland B.V." };
}

/** Wat de gast nodig heeft om zelf over te maken; het bestelnummer is het kenmerk. */
export function overschrijving(b: Bestelling, bank: Bankgegevens) {
  const bedrag = Number(b.totaal) || 0;
  return {
    iban: bank.iban,
    begunstigde: bank.begunstigde,
    bedrag,
    kenmerk: b.nummer,
    uiterlijk: b.betaaltermijn_tot,
    epcPayload: bedrag > 0 && bank.iban ? buildEpcPayload({ beneficiaryName: bank.begunstigde, iban: bank.iban, amount: bedrag, remittance: b.nummer }) : null,
  };
}

// Afhandeling na betaling -------------------------------------------------------------------

export interface BetaaldResultaat {
  alBetaald: boolean;
  ticketsAangemaakt: number;
  factuurnummer: string | null;
}

/**
 * Zet een bestelling op betaald en rondt af. Veilig om vaker aan te roepen.
 * `via` komt in de bevestiging en het logboek terecht.
 */
export async function verwerkBetaald(
  db: Db,
  bestellingId: string,
  via: { provider: "mollie" | "bank" | "handmatig"; betaaldAt?: string; origin?: string },
): Promise<BetaaldResultaat> {
  const b = await laadBestelling(db, { id: bestellingId });
  if (!b) throw new Error(`Bestelling ${bestellingId} niet gevonden`);
  if (b.status === "betaald" || b.status === "terugbetaald") {
    return { alBetaald: true, ticketsAangemaakt: 0, factuurnummer: null };
  }

  // 1. Doeksen-code: persoonlijke code uit de voorraad, anders de algemene.
  let doeksenCode = b.doeksen_code;
  if (!doeksenCode && b.edities) {
    const { data: uitgegeven } = await db.from("bestellingen").select("doeksen_code").eq("editie_id", b.editie_id).not("doeksen_code", "is", null);
    doeksenCode = kiesDoeksenCode(
      { doeksenCode: b.edities.doeksen_code, doeksenCodes: b.edities.doeksen_codes ?? [] },
      ((uitgegeven ?? []) as Array<{ doeksen_code: string | null }>).map((r) => r.doeksen_code),
    );
  }

  // 2. Status. Alleen vanuit een niet-betaalde status, zodat twee webhooks
  //    tegelijk niet beide verder gaan.
  const betaaldAt = via.betaaldAt ?? new Date().toISOString();
  const { data: gezet, error: eStatus } = await db
    .from("bestellingen")
    .update({ status: "betaald", betaald_at: betaaldAt, doeksen_code: doeksenCode, gereserveerd_tot: null })
    .eq("id", b.id)
    .in("status", ["gereserveerd", "wacht_op_betaling", "vervallen", "geannuleerd"])
    .select("id");
  if (eStatus) throw eStatus;
  if (!gezet?.length) return { alBetaald: true, ticketsAangemaakt: 0, factuurnummer: null };

  // 3. Tickets: één per persoon per ticketregel; bestaande tickets blijven.
  //    Kamerregels krijgen geen ticket: de kamer hangt aan de bestelling.
  let ticketsAangemaakt = 0;
  if (b.tickets.length === 0) {
    const nieuw: Array<{ bestelling_id: string; bestelregel_id: string; ticketsoort_id: string | null }> = [];
    for (const r of b.regels) {
      if (r.soort !== "ticket") continue;
      for (let i = 0; i < r.aantal; i++) nieuw.push({ bestelling_id: b.id, bestelregel_id: r.id, ticketsoort_id: r.ticketsoort_id });
    }
    if (nieuw.length) {
      const { error } = await db.from("tickets").insert(nieuw);
      if (error) throw error;
      ticketsAangemaakt = nieuw.length;
    }
  }

  // 4. Kortingscode telt mee.
  if (b.kortingscode_id) {
    const { data: kc } = await db.from("kortingscodes").select("gebruikt").eq("id", b.kortingscode_id).maybeSingle();
    if (kc) await db.from("kortingscodes").update({ gebruikt: (Number(kc.gebruikt) || 0) + 1 }).eq("id", b.kortingscode_id);
  }

  // 5. Factuur (tevens betaalbewijs) en meteen op betaald.
  let factuurnummer: string | null = null;
  const { data: factuur, error: eFactuur } = await db.rpc("maak_bestelfactuur", { p_bestelling_id: b.id });
  if (eFactuur) {
    console.error("[bestelling] factuur maken mislukt:", eFactuur.message ?? eFactuur);
  } else {
    const rij = Array.isArray(factuur) ? factuur[0] : factuur;
    if (rij?.id) {
      factuurnummer = rij.invoice_number ?? null;
      await db.from("bureau_invoices").update({ status: "paid" }).eq("id", rij.id);
    }
  }

  // 6. Bevestiging met tickets.
  const vers = await laadBestelling(db, { id: b.id });
  if (vers) {
    try {
      await stuurBestelmail(db, vers, "bevestiging", { origin: via.origin, factuurnummer });
      await db.from("bestellingen").update({ tickets_verzonden_at: new Date().toISOString() }).eq("id", b.id);
    } catch (e) {
      console.error("[bestelling] bevestiging mailen mislukt:", e instanceof Error ? e.message : String(e));
    }
  }

  return { alBetaald: false, ticketsAangemaakt, factuurnummer };
}

/** Reservering of onbetaalde bestelling laten vervallen; plaatsen komen vrij via de verkoopstand. */
export async function laatVervallen(db: Db, b: Bestelling, reden: string, mail: boolean): Promise<boolean> {
  const { data, error } = await db
    .from("bestellingen")
    .update({ status: "vervallen", annuleringsreden: reden, geannuleerd_at: new Date().toISOString() })
    .eq("id", b.id)
    .in("status", ["gereserveerd", "wacht_op_betaling"])
    .select("id");
  if (error) throw error;
  if (!data?.length) return false;
  if (mail) {
    try {
      await stuurBestelmail(db, { ...b, status: "vervallen" }, "vervallen", {});
    } catch (e) {
      console.error("[bestelling] vervalmail mislukt:", e instanceof Error ? e.message : String(e));
    }
  }
  return true;
}

// Mails -------------------------------------------------------------------------------------

export type BestelmailSoort = "wacht_op_betaling" | "bevestiging" | "herinnering" | "vervallen" | "terugbetaald" | "geannuleerd";

export const BESTELMAIL_TYPE: Record<BestelmailSoort, string> = {
  wacht_op_betaling: "bestelling_wacht_op_betaling",
  bevestiging: "bestelling_bevestiging",
  herinnering: "bestelling_herinnering",
  vervallen: "bestelling_vervallen",
  terugbetaald: "bestelling_terugbetaald",
  geannuleerd: "bestelling_geannuleerd",
};

const euro = (n: number | string) => formatCurrencyNL(Number(n) || 0);

function regelsTabel(b: Bestelling): string {
  const rijen = b.regels
    .map((r) => `<tr><td style="padding:4px 8px 4px 0">${sanitizeHtml(r.omschrijving)}${r.aantal > 1 && r.soort !== "korting" ? ` × ${r.aantal}` : ""}</td><td style="padding:4px 0;text-align:right;white-space:nowrap">${euro(r.bedrag)}</td></tr>`)
    .join("");
  return `<table style="border-collapse:collapse;width:100%;margin:12px 0">${rijen}<tr><td style="padding:8px 8px 4px 0;border-top:1px solid #ddd"><strong>Totaal</strong></td><td style="padding:8px 0 4px;border-top:1px solid #ddd;text-align:right"><strong>${euro(b.totaal)}</strong></td></tr></table>`;
}

function ticketsBlok(b: Bestelling): string {
  if (!b.tickets.length) return "";
  const items = b.tickets
    .map((t) => {
      const regel = b.regels.find((r) => r.id === t.bestelregel_id);
      return `<li style="margin:4px 0"><code style="font-size:16px;letter-spacing:1px">${sanitizeHtml(t.code)}</code> ${sanitizeHtml(regel?.omschrijving ?? "")}${t.naam ? ` voor ${sanitizeHtml(t.naam)}` : ""}</li>`;
    })
    .join("");
  return `<h3>Uw tickets</h3><ul style="list-style:none;padding:0">${items}</ul><p>De tickets met QR-code staan ook op uw bestelpagina. Daar kunt u de namen van de deelnemers invullen.</p>`;
}

const datumLang = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("nl-NL", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

/** De kamerbevestiging (fase 2): per kamerregel het hotel, de datums en wie er slaapt. */
export function verblijfBlok(b: Bestelling): string {
  const kamers = b.regels.filter((r) => r.soort === "kamer");
  if (!kamers.length) return "";
  const items = kamers
    .map((r) => `<li style="margin:4px 0"><strong>${sanitizeHtml(r.omschrijving)}</strong> voor ${r.aantal} ${r.aantal === 1 ? "persoon" : "personen"}${r.aankomst && r.vertrek ? `<br>Aankomst ${sanitizeHtml(datumLang(r.aankomst))}, vertrek ${sanitizeHtml(datumLang(r.vertrek))}` : ""}</li>`)
    .join("");
  return `<h3>Uw verblijf</h3><ul style="list-style:none;padding:0">${items}</ul><p>Het hotel krijgt uw naam en uw dieetwensen van ons; u hoeft zelf niets te boeken. Deze bevestiging is uw boekingsbewijs voor het verblijf. Het verblijf koopt u van het hotel; Bureau Vlieland bemiddelt. Voor het verblijf geldt de annuleringsstaffel van de organisator.</p>`;
}

function bootBlok(b: Bestelling): string {
  if (!b.edities) return "";
  const boot = bootTekst({ doeksenCode: b.edities.doeksen_code, doeksenTekst: b.edities.doeksen_tekst }, b.doeksen_code);
  return `<h3>${sanitizeHtml(boot.kop)}</h3><p>${sanitizeHtml(boot.tekst)}</p>${boot.code ? `<p>Uw kortingscode voor Rederij Doeksen: <strong>${sanitizeHtml(boot.code)}</strong></p>` : ""}`;
}

export interface BestelmailInhoud {
  subject: string;
  html: string;
}

/** Puur: onderwerp en binnen-HTML van elke bestelmail. */
export function bouwBestelmail(
  soort: BestelmailSoort,
  b: Bestelling,
  extra: { origin?: string; factuurnummer?: string | null; bank?: Bankgegevens; terugbetaald?: number },
): BestelmailInhoud {
  const titel = evenementTitel(b);
  const link = portaalUrl(b, extra.origin);
  const aanhef = `<p>Beste ${sanitizeHtml(b.koper_naam)},</p>`;
  const slot = `<p>Uw bestelpagina: <a href="${link}">${link}</a></p><p>Met vriendelijke groet,<br>${sanitizeHtml(b.edities?.evenementen?.organisatoren?.afzender_naam || "Bureau Vlieland")}</p>`;
  const kop = `<p><strong>${sanitizeHtml(titel)}</strong><br>${sanitizeHtml(datumTekst(b))}<br>Bestelnummer ${sanitizeHtml(b.nummer)}</p>`;

  switch (soort) {
    case "wacht_op_betaling": {
      const o = extra.bank ? overschrijving(b, extra.bank) : null;
      const uiterlijk = b.betaaltermijn_tot ? new Date(b.betaaltermijn_tot).toLocaleDateString("nl-NL", { weekday: "long", day: "numeric", month: "long" }) : "binnen twee dagen";
      return {
        subject: `Uw bestelling ${b.nummer} voor ${titel}: nog te betalen`,
        html: `${aanhef}<p>Dank voor uw bestelling. Wij houden uw plaatsen vast tot ${sanitizeHtml(uiterlijk)}. Zodra uw betaling binnen is, sturen wij de tickets.</p>${kop}${regelsTabel(b)}` +
          (o
            ? `<h3>Overmaken</h3><p>Maak ${euro(o.bedrag)} over naar ${sanitizeHtml(o.iban)} op naam van ${sanitizeHtml(o.begunstigde)}, onder vermelding van <strong>${sanitizeHtml(o.kenmerk)}</strong>.</p><p>Liever direct afrekenen met iDEAL of kaart? Dat kan op uw bestelpagina.</p>`
            : `<p>Betalen kan op uw bestelpagina.</p>`) +
          slot,
      };
    }
    case "bevestiging":
      return {
        subject: `Uw tickets voor ${titel} (${b.nummer})`,
        html: `${aanhef}<p>Uw betaling is ontvangen. Hieronder staan uw tickets; neem ze mee op uw telefoon of print ze.</p>${kop}${ticketsBlok(b)}${verblijfBlok(b)}${regelsTabel(b)}${extra.factuurnummer ? `<p>Factuurnummer: ${sanitizeHtml(extra.factuurnummer)}. De factuur staat op uw bestelpagina.</p>` : ""}${bootBlok(b)}${slot}`,
      };
    case "herinnering": {
      const o = extra.bank ? overschrijving(b, extra.bank) : null;
      return {
        subject: `Herinnering: bestelling ${b.nummer} voor ${titel} is nog niet betaald`,
        html: `${aanhef}<p>Wij hebben uw betaling voor onderstaande bestelling nog niet ontvangen. Wij houden de plaatsen nog tot ${b.betaaltermijn_tot ? sanitizeHtml(new Date(b.betaaltermijn_tot).toLocaleString("nl-NL", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })) : "kort"} vast; daarna komen ze vrij voor anderen.</p>${kop}${regelsTabel(b)}` +
          (o ? `<p>Maak ${euro(o.bedrag)} over naar ${sanitizeHtml(o.iban)} (${sanitizeHtml(o.begunstigde)}) onder vermelding van <strong>${sanitizeHtml(o.kenmerk)}</strong>, of betaal direct via uw bestelpagina.</p>` : "") +
          `<p>Al betaald? Dan kruisen onze berichten elkaar en hoeft u niets te doen.</p>${slot}`,
      };
    }
    case "vervallen":
      return {
        subject: `Bestelling ${b.nummer} voor ${titel} is vervallen`,
        html: `${aanhef}<p>Wij hebben geen betaling ontvangen voor onderstaande bestelling. De plaatsen zijn daarom weer vrijgegeven. Wilt u toch komen? Bestel dan opnieuw via de website, zolang er plaats is.</p>${kop}${regelsTabel(b)}<p>Heeft u wel betaald? Antwoord dan op deze mail, dan zoeken wij het uit.</p>${slot}`,
      };
    case "terugbetaald":
      return {
        subject: `Terugbetaling voor bestelling ${b.nummer} (${titel})`,
        html: `${aanhef}<p>Wij hebben ${euro(extra.terugbetaald ?? b.totaal)} aan u terugbetaald voor onderstaande bestelling. Afhankelijk van uw bank staat het binnen enkele werkdagen op uw rekening.</p>${kop}${regelsTabel(b)}${slot}`,
      };
    case "geannuleerd":
      return {
        subject: `Bestelling ${b.nummer} voor ${titel} is geannuleerd`,
        html: `${aanhef}<p>Uw bestelling is geannuleerd. Uw tickets zijn daarmee niet meer geldig.</p>${kop}${regelsTabel(b)}${slot}`,
      };
  }
}

export async function stuurBestelmail(
  db: Db,
  b: Bestelling,
  soort: BestelmailSoort,
  extra: { origin?: string; factuurnummer?: string | null; terugbetaald?: number },
): Promise<void> {
  const bank = soort === "wacht_op_betaling" || soort === "herinnering" ? await laadBankgegevens(db) : undefined;
  const inhoud = bouwBestelmail(soort, b, { ...extra, bank });
  const html = await wrapEmailHtml(inhoud.html, db);
  const emailType = BESTELMAIL_TYPE[soort];
  const idempotencyKey = `${emailType}-${b.id}-${soort === "bevestiging" ? b.tickets.length : b.status}`;
  const org = b.edities?.evenementen?.organisatoren;
  const replyTo = org?.antwoord_email ? { Email: org.antwoord_email, Name: org.naam } : undefined;

  const result = await sendMailjet({
    messages: [{
      From: { Email: SENDER_EMAIL, Name: org?.afzender_naam || SENDER_NAME },
      To: [{ Email: b.koper_email, Name: b.koper_naam }],
      ...(replyTo ? { ReplyTo: replyTo } : {}),
      Subject: inhoud.subject,
      HTMLPart: html,
      CustomID: `${emailType}:${b.id}`,
    }],
    source: `bestelling:${soort}`,
    idempotencyKey,
  });

  await logEmail({
    email_type: emailType,
    subject: inhoud.subject,
    recipient_email: b.koper_email,
    recipient_name: b.koper_naam,
    related_request_id: b.edities?.project_id ?? undefined,
    status: result.ok ? "sent" : "failed",
    error_message: result.ok ? undefined : result.error,
    mailjet_message_id: result.ok ? result.messageId ?? undefined : undefined,
    sent_by: "system",
    html_body: html,
    from_email: SENDER_EMAIL,
    reply_to: replyTo?.Email,
    metadata: { template_name: emailType, actor: "system", bestelling_id: b.id, bestelnummer: b.nummer, idempotency_key: idempotencyKey },
  });
  if (!result.ok) throw new Error(result.error ?? "Mail versturen mislukt");
}
