/**
 * Allotments van logiespartners (docs/plan-thematische-reizen.md, fase 2):
 * laden, de kamerlijst en de mails aan partner en bureau. Gedeeld door
 * allotment-beheren (admin), partner-allotments (portaal) en
 * bestellingen-controle (herinnering na zeven dagen, release, besluitdatum).
 */
import { sendMailjet } from "./mailjet-send.ts";
import { logEmail } from "./email-logger.ts";
import { formatCurrencyNL, getBureauAdminEmail, getPortalBaseUrl, sanitizeHtml, SENDER_EMAIL, SENDER_NAME, wrapEmailHtml } from "./email-templates.ts";
import { BEZETTING_LABEL, type Bezetting, VERZORGING_LABEL, type Verzorging } from "./evenementen.ts";

// deno-lint-ignore no-explicit-any
export type Db = any;

export const HERINNERING_NA_DAGEN = 7;

export interface AllotmentRij {
  id: string;
  verzoek_id: string | null;
  editie_id: string;
  partner_id: string;
  room_type_id: string | null;
  kamertype: string;
  max_bezetting: number;
  aantal_gevraagd: number;
  aantal: number;
  prijs_per_nacht: number | string | null;
  bijdrage_pp: number | string;
  toeslag_eenpersoons: number | string;
  verlenging_prijs_per_nacht: number | string | null;
  max_extra_nachten: number;
  btw_tarief: number | string;
  verzorging: string;
  aankomst: string;
  vertrek: string;
  releasedatum: string | null;
  status: string;
  bericht_partner: string | null;
  beantwoord_at: string | null;
  vrijgegeven_at: string | null;
  kamerlijst_verzonden_at: string | null;
  edities?: { id: string; naam: string | null; begin_datum: string; eind_datum: string; evenementen?: { id: string; titel: string } | null } | null;
}

export interface PartnerKort {
  id: string;
  name: string;
  email: string;
  contact_email: string | null;
  partner_token: string;
}

export interface Verzoek {
  id: string;
  evenement_id: string;
  partner_id: string;
  titel: string;
  bericht: string | null;
  releasedatum: string | null;
  status: string;
  berichten: Array<{ van: "bureau" | "partner"; tekst: string; at: string }>;
  verzonden_at: string | null;
  herinnerd_op: string | null;
  beantwoord_at: string | null;
  created_at: string;
  allotments: AllotmentRij[];
  partner: PartnerKort;
  evenementen: { id: string; titel: string } | null;
}

export const ALLOTMENT_SELECT =
  "id, verzoek_id, editie_id, partner_id, room_type_id, kamertype, max_bezetting, aantal_gevraagd, aantal, prijs_per_nacht, bijdrage_pp, toeslag_eenpersoons, verlenging_prijs_per_nacht, max_extra_nachten, btw_tarief, verzorging, aankomst, vertrek, releasedatum, status, bericht_partner, beantwoord_at, vrijgegeven_at, kamerlijst_verzonden_at, " +
  "edities(id, naam, begin_datum, eind_datum, evenementen(id, titel))";

export async function laadVerzoek(db: Db, id: string): Promise<Verzoek | null> {
  const { data, error } = await db
    .from("allotmentverzoeken")
    .select("*, partners(id, name, email, contact_email, partner_token), evenementen(id, titel)")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const { data: allotments, error: e2 } = await db.from("allotments").select(ALLOTMENT_SELECT).eq("verzoek_id", id).order("aankomst").order("kamertype");
  if (e2) throw e2;
  const { partners, ...rest } = data as Record<string, unknown> & { partners: PartnerKort };
  return { ...(rest as Omit<Verzoek, "allotments" | "partner">), berichten: Array.isArray(rest.berichten) ? (rest.berichten as Verzoek["berichten"]) : [], allotments: (allotments ?? []) as AllotmentRij[], partner: partners };
}

export async function laadAllotment(db: Db, id: string): Promise<(AllotmentRij & { partners: PartnerKort }) | null> {
  const { data, error } = await db.from("allotments").select(`${ALLOTMENT_SELECT}, partners(id, name, email, contact_email, partner_token)`).eq("id", id).maybeSingle();
  if (error) throw error;
  return (data as (AllotmentRij & { partners: PartnerKort }) | null) ?? null;
}

export interface KamerlijstRij {
  bestelling_id: string;
  nummer: string;
  status: string;
  koper_naam: string;
  koper_email: string;
  koper_telefoon: string | null;
  personen: number;
  bezetting: string | null;
  kamers: number;
  aankomst: string | null;
  vertrek: string | null;
  nachten: number | null;
  omschrijving: string;
  dieet: string | null;
  opmerkingen: string | null;
  namen: string | null;
}

export async function laadKamerlijst(db: Db, allotmentId: string): Promise<KamerlijstRij[]> {
  const { data, error } = await db.rpc("allotment_kamerlijst", { p_allotment_id: allotmentId });
  if (error) throw error;
  return (data ?? []) as KamerlijstRij[];
}

// Teksten ----------------------------------------------------------------------------------

const euro = (n: number | string | null | undefined) => formatCurrencyNL(Number(n) || 0);
const datum = (d: string | null | undefined) => (d ? new Date(`${d}T12:00:00Z`).toLocaleDateString("nl-NL", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : "");
const datumKort = (d: string | null | undefined) => (d ? new Date(`${d}T12:00:00Z`).toLocaleDateString("nl-NL", { day: "numeric", month: "short", year: "numeric" }) : "");
export const verzorgingTekst = (v: string) => VERZORGING_LABEL[(v in VERZORGING_LABEL ? v : "logies_ontbijt") as Verzorging];
export const bezettingTekst = (b: string | null) => (b && b in BEZETTING_LABEL ? BEZETTING_LABEL[b as Bezetting] : "");

export const ALLOTMENT_STATUS_TEKST: Record<string, string> = {
  uitgevraagd: "Wacht op uw antwoord",
  toegezegd: "Toegezegd",
  aangepast: "Toegezegd met aanpassing",
  geweigerd: "Geweigerd",
  vrijgegeven: "Vrijgegeven",
  afgerekend: "Afgerekend",
};

export const editieNaam = (a: AllotmentRij): string => a.edities?.naam || `${datumKort(a.edities?.begin_datum)}${a.edities && a.edities.eind_datum !== a.edities.begin_datum ? ` tot ${datumKort(a.edities.eind_datum)}` : ""}`;

/** Tabel met de gevraagde of toegezegde kamers per editie en kamertype. */
export function allotmentsTabel(allotments: AllotmentRij[]): string {
  const rijen = allotments
    .map((a) => `<tr>
      <td style="padding:4px 8px 4px 0">${sanitizeHtml(editieNaam(a))}</td>
      <td style="padding:4px 8px 4px 0">${sanitizeHtml(a.kamertype)}</td>
      <td style="padding:4px 8px 4px 0;white-space:nowrap">${sanitizeHtml(datumKort(a.aankomst))} tot ${sanitizeHtml(datumKort(a.vertrek))}</td>
      <td style="padding:4px 8px 4px 0;text-align:right">${a.status === "uitgevraagd" ? a.aantal_gevraagd : a.aantal}</td>
      <td style="padding:4px 8px 4px 0;text-align:right;white-space:nowrap">${euro(a.bijdrage_pp)} p.p.p.n.</td>
      <td style="padding:4px 8px 4px 0;text-align:right;white-space:nowrap">${euro(a.toeslag_eenpersoons)}</td>
      <td style="padding:4px 0">${sanitizeHtml(verzorgingTekst(a.verzorging))}</td>
    </tr>`)
    .join("");
  return `<table style="border-collapse:collapse;width:100%;margin:12px 0;font-size:14px">
    <tr style="text-align:left;color:#666"><th style="padding:4px 8px 4px 0">Editie</th><th style="padding:4px 8px 4px 0">Kamertype</th><th style="padding:4px 8px 4px 0">Verblijf</th><th style="padding:4px 8px 4px 0;text-align:right">Kamers</th><th style="padding:4px 8px 4px 0;text-align:right">Per persoon per nacht</th><th style="padding:4px 8px 4px 0;text-align:right">Toeslag alleen</th><th style="padding:4px 0">Verzorging</th></tr>
    ${rijen}</table>`;
}

export function kamerlijstTabel(rijen: KamerlijstRij[]): string {
  if (!rijen.length) return "<p>Er zijn geen kamers verkocht uit dit allotment.</p>";
  const body = rijen
    .map((r) => `<tr>
      <td style="padding:4px 8px 4px 0">${sanitizeHtml(r.koper_naam)}${r.namen ? `<br><span style="color:#666">${sanitizeHtml(r.namen)}</span>` : ""}</td>
      <td style="padding:4px 8px 4px 0">${sanitizeHtml(bezettingTekst(r.bezetting))}</td>
      <td style="padding:4px 8px 4px 0;text-align:right">${r.personen}</td>
      <td style="padding:4px 8px 4px 0;text-align:right">${r.kamers}</td>
      <td style="padding:4px 8px 4px 0;white-space:nowrap">${sanitizeHtml(datumKort(r.aankomst))} tot ${sanitizeHtml(datumKort(r.vertrek))}</td>
      <td style="padding:4px 8px 4px 0">${sanitizeHtml(r.dieet ?? "")}</td>
      <td style="padding:4px 0">${sanitizeHtml(r.opmerkingen ?? "")}</td>
    </tr>`)
    .join("");
  return `<table style="border-collapse:collapse;width:100%;margin:12px 0;font-size:14px">
    <tr style="text-align:left;color:#666"><th style="padding:4px 8px 4px 0">Gast</th><th style="padding:4px 8px 4px 0">Kamer</th><th style="padding:4px 8px 4px 0;text-align:right">Personen</th><th style="padding:4px 8px 4px 0;text-align:right">Kamers</th><th style="padding:4px 8px 4px 0">Verblijf</th><th style="padding:4px 8px 4px 0">Dieet</th><th style="padding:4px 0">Bijzonderheden</th></tr>
    ${body}</table>`;
}

export type AllotmentmailSoort = "verzoek" | "herinnering" | "antwoord" | "kamerlijst" | "vrijgegeven" | "besluit";

export const ALLOTMENTMAIL_TYPE: Record<AllotmentmailSoort, string> = {
  verzoek: "allotment_verzoek",
  herinnering: "allotment_herinnering",
  antwoord: "allotment_antwoord",
  kamerlijst: "allotment_kamerlijst",
  vrijgegeven: "allotment_vrijgegeven",
  besluit: "editie_besluit",
};

export interface Mailinhoud {
  subject: string;
  html: string;
}

const portaalLink = (origin?: string) => `${getPortalBaseUrl(origin)}/partner/allotments`;

/** Puur: onderwerp en binnen-HTML van de mails rond een allotmentverzoek aan de partner. */
export function bouwVerzoekmail(soort: "verzoek" | "herinnering", v: Verzoek, origin?: string): Mailinhoud {
  const link = portaalLink(origin);
  const titel = v.evenementen?.titel ?? v.titel;
  const aanhef = `<p>Beste ${sanitizeHtml(v.partner.name)},</p>`;
  const slot = `<p>Reageren kan in het partnerportaal: <a href="${link}">${link}</a>. Daar ziet u ook de verkoopstand en krijgt u op de releasedatum de kamerlijst.</p><p>Met vriendelijke groet,<br>Bureau Vlieland</p>`;
  const release = v.releasedatum ? `<p>Releasedatum: <strong>${sanitizeHtml(datum(v.releasedatum))}</strong>. Kamers die dan niet verkocht zijn, komen terug in uw eigen verkoop.</p>` : "";
  const bericht = v.bericht ? `<p>${sanitizeHtml(v.bericht).replace(/\n/g, "<br>")}</p>` : "";
  if (soort === "verzoek") {
    return {
      subject: `Kamers gevraagd voor ${titel}`,
      html: `${aanhef}<p>Voor <strong>${sanitizeHtml(titel)}</strong> verkopen wij tickets met verblijf. Wij vragen u onderstaande kamers voor onze gasten vast te houden tegen uw gewone kamerprijs; de commissie rekenen wij achteraf af zoals u van ons gewend bent.</p>${bericht}${allotmentsTabel(v.allotments)}${release}<p>Komt het aantal of de prijs u niet uit? Pas het aan bij het toezeggen, dan werken wij daarmee.</p>${slot}`,
    };
  }
  return {
    subject: `Herinnering: kamers gevraagd voor ${titel}`,
    html: `${aanhef}<p>Een week geleden vroegen wij u kamers voor <strong>${sanitizeHtml(titel)}</strong>. Wij hebben nog geen antwoord gezien. Zegt u toe, past u aan of weigert u? Zolang wij niets horen, kunnen gasten uw kamers niet boeken.</p>${allotmentsTabel(v.allotments.filter((a) => a.status === "uitgevraagd"))}${release}${slot}`,
  };
}

/** Puur: de melding aan het bureau dat een partner geantwoord heeft. */
export function bouwAntwoordmail(v: Verzoek, adminUrl: string): Mailinhoud {
  const titel = v.evenementen?.titel ?? v.titel;
  const regels = v.allotments.map((a) => `<li>${sanitizeHtml(editieNaam(a))}, ${sanitizeHtml(a.kamertype)}: <strong>${sanitizeHtml(ALLOTMENT_STATUS_TEKST[a.status] ?? a.status)}</strong>${a.status === "aangepast" ? ` (${a.aantal} van ${a.aantal_gevraagd} kamers, ${euro(a.bijdrage_pp)} p.p.p.n., toeslag ${euro(a.toeslag_eenpersoons)})` : a.status === "toegezegd" ? ` (${a.aantal} kamers)` : ""}${a.bericht_partner ? `<br><em>${sanitizeHtml(a.bericht_partner)}</em>` : ""}</li>`).join("");
  return {
    subject: `${v.partner.name} heeft geantwoord op het allotmentverzoek voor ${titel}`,
    html: `<p>${sanitizeHtml(v.partner.name)} heeft gereageerd op het allotmentverzoek voor <strong>${sanitizeHtml(titel)}</strong>.</p><ul>${regels}</ul><p>Toegezegde kamers staan nu in de kassa. <a href="${adminUrl}">Naar het evenement</a>.</p>`,
  };
}

/** Puur: de definitieve kamerlijst aan de partner op de releasedatum. */
export function bouwKamerlijstmail(a: AllotmentRij & { partners: PartnerKort }, rijen: KamerlijstRij[], origin?: string): Mailinhoud {
  const titel = a.edities?.evenementen?.titel ?? "het evenement";
  const betaald = rijen.filter((r) => r.status === "betaald");
  const kamers = betaald.reduce((s, r) => s + r.kamers, 0);
  const personen = betaald.reduce((s, r) => s + r.personen, 0);
  return {
    subject: `Kamerlijst ${titel}, ${editieNaam(a)}: ${a.kamertype}`,
    html: `<p>Beste ${sanitizeHtml(a.partners.name)},</p><p>Dit is de kamerlijst voor <strong>${sanitizeHtml(titel)}</strong> (${sanitizeHtml(editieNaam(a))}), kamertype ${sanitizeHtml(a.kamertype)}, ${sanitizeHtml(verzorgingTekst(a.verzorging).toLowerCase())}. Verkocht: <strong>${kamers} van ${a.aantal} kamers</strong> voor ${personen} ${personen === 1 ? "persoon" : "personen"}. De overige kamers zijn weer van u.</p>${kamerlijstTabel(betaald)}<p>Gasten die een kamer delen, deelt u zelf in met een andere delende gast. Wijzigingen na vandaag sturen wij u apart. De gasten hebben van ons de bevestiging; zij hoeven bij u niets te boeken. Factureer het verblijf zoals afgesproken via het project; de commissie rekenen wij achteraf af.</p><p>De lijst staat ook in het partnerportaal: <a href="${portaalLink(origin)}">${portaalLink(origin)}</a>.</p><p>Met vriendelijke groet,<br>Bureau Vlieland</p>`,
  };
}

/** Puur: samenvatting aan het bureau van alles wat op een releasedatum vrijgegeven is. */
export function bouwVrijgegevenmail(allotments: Array<AllotmentRij & { verkocht: number }>, adminUrl: string): Mailinhoud {
  const regels = allotments.map((a) => `<li>${sanitizeHtml(a.edities?.evenementen?.titel ?? "")}, ${sanitizeHtml(editieNaam(a))}: ${sanitizeHtml(a.kamertype)}, ${a.verkocht} van ${a.aantal} kamers verkocht, ${a.aantal - a.verkocht} terug naar het hotel</li>`).join("");
  return {
    subject: `Releasedatum: ${allotments.length} ${allotments.length === 1 ? "allotment" : "allotments"} vrijgegeven, kamerlijsten verstuurd`,
    html: `<p>Vandaag is de releasedatum verstreken. De hotels hebben hun kamerlijst gekregen; onverkochte kamers zijn terug.</p><ul>${regels}</ul><p><a href="${adminUrl}">Naar de evenementen</a>.</p>`,
  };
}

/** Puur: het bureau moet besluiten over een editie die het minimum niet haalt. */
export function bouwBesluitmail(e: { titel: string; editie: string; min: number; verkocht: number; besluitdatum: string }, adminUrl: string): Mailinhoud {
  return {
    subject: `Besluit nodig: ${e.titel} (${e.editie}) heeft ${e.verkocht} van minimaal ${e.min} deelnemers`,
    html: `<p>De besluitdatum (${sanitizeHtml(datum(e.besluitdatum))}) van <strong>${sanitizeHtml(e.titel)}</strong>, ${sanitizeHtml(e.editie)}, is verstreken. Er zijn <strong>${e.verkocht}</strong> deelnemers betaald; het minimum is ${e.min}.</p><p>Gaat de editie door, dan hoeft u niets te doen. Gaat hij niet door, zet de editie dan op afgelast en betaal de bestellingen terug vanuit het beheer. <a href="${adminUrl}">Naar het evenement</a>.</p>`,
  };
}

// Versturen --------------------------------------------------------------------------------

export async function stuurAllotmentMail(
  db: Db,
  soort: AllotmentmailSoort,
  inhoud: Mailinhoud,
  aan: { email: string; naam: string },
  log: { partnerId?: string | null; idempotencyKey: string; extra?: Record<string, unknown> },
): Promise<void> {
  const html = await wrapEmailHtml(inhoud.html, db);
  const emailType = ALLOTMENTMAIL_TYPE[soort];
  const result = await sendMailjet({
    messages: [{
      From: { Email: SENDER_EMAIL, Name: SENDER_NAME },
      To: [{ Email: aan.email, Name: aan.naam }],
      Subject: inhoud.subject,
      HTMLPart: html,
      CustomID: `${emailType}:${log.idempotencyKey}`,
    }],
    source: `allotment:${soort}`,
    idempotencyKey: `${emailType}-${log.idempotencyKey}`,
  });
  await logEmail({
    email_type: emailType,
    subject: inhoud.subject,
    recipient_email: aan.email,
    recipient_name: aan.naam,
    related_partner_id: log.partnerId ?? undefined,
    status: result.ok ? "sent" : "failed",
    error_message: result.ok ? undefined : result.error,
    mailjet_message_id: result.ok ? result.messageId ?? undefined : undefined,
    sent_by: "system",
    html_body: html,
    from_email: SENDER_EMAIL,
    metadata: { template_name: emailType, actor: soort === "antwoord" ? "partner → bureau" : soort === "besluit" || soort === "vrijgegeven" ? "system → bureau" : "bureau → partner", idempotency_key: log.idempotencyKey, ...(log.extra ?? {}) },
  });
  if (!result.ok) throw new Error(result.error ?? "Mail versturen mislukt");
}

export const partnerMailadres = (p: PartnerKort) => p.contact_email || p.email;

export async function bureauAdres(db: Db): Promise<string> {
  return await getBureauAdminEmail(db);
}
