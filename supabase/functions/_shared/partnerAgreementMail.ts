// Mail aan partners bij het publiceren van een partnerafspraak
// (docs/plan-partnerafspraken-commissie.md, fase 2).
//
// Zuiver: geen I/O. `send-partner-mailing` bepaalt de ontvangers met
// `agreementAppliesToPartner` (dezelfde regel als `partner_agreement_applies()`
// in de database en `appliesToPartner` in src/lib/partnerAgreements.ts) en
// wikkelt `buildAgreementPublishedMail` in wrapEmailHtml. `{{partner_name}}`
// blijft staan voor `personalize`.
import { sanitizeHtml } from "./email-templates.ts";

export interface AgreementMailAgreement {
  id: string;
  key: string;
  version: number;
  title: string;
  summary: string | null;
  effective_from: string;
  applies_to: string;
}

export interface AgreementScopePartner {
  is_active: boolean;
  receives_wedding_referrals: boolean | null;
  partner_type: string | null;
}

/** Geldt de afspraak voor deze partner? Inactieve partners nooit. */
export function agreementAppliesToPartner(agreement: Pick<AgreementMailAgreement, "applies_to">, partner: AgreementScopePartner): boolean {
  if (!partner.is_active) return false;
  const type = partner.partner_type ?? "activity_provider";
  switch (agreement.applies_to) {
    case "wedding_referral_partners":
      return partner.receives_wedding_referrals === true;
    case "accommodation_partners":
      return type === "accommodation" || type === "both";
    case "activity_partners":
      return type === "activity_provider" || type === "both";
    default:
      return true;
  }
}

/** Sleutel waarmee `findRecentIdempotentSend` een tweede mail aan dezelfde partner voor dezelfde versie herkent. */
export function agreementMailIdempotencyKey(agreementId: string, partnerId: string): string {
  return `partner-agreement-${agreementId}-${partnerId}`;
}

export const AGREEMENT_PUBLISHED_EMAIL_TYPE = "partner_agreement_published";

const MAANDEN = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];

/** "1 januari 2027" uit een ISO-datum; valt terug op de invoer als die niet te lezen is. */
export function formatDutchDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return iso;
  const maand = MAANDEN[Number(m[2]) - 1];
  if (!maand) return iso;
  return `${Number(m[3])} ${maand} ${m[1]}`;
}

export interface AgreementPublishedMail {
  subject: string;
  /** Binnenkant van de mail, met `{{partner_name}}` voor personalisatie. */
  html: string;
}

/**
 * Onderwerp en tekst van de publicatiemail. U-vorm, zonder gedachtestreepjes.
 * `portalUrl` is de afsprakenpagina in het portaal.
 */
export function buildAgreementPublishedMail(agreement: AgreementMailAgreement, portalUrl: string): AgreementPublishedMail {
  const titel = sanitizeHtml(agreement.title);
  const samenvatting = agreement.summary?.trim() ? sanitizeHtml(agreement.summary.trim()) : "";
  const ingang = formatDutchDate(agreement.effective_from);
  const nieuweVersie = agreement.version > 1;
  const subject = nieuweVersie ? `Nieuwe versie van de afspraak: ${agreement.title}` : `Nieuwe afspraak: ${agreement.title}`;

  const p = (inner: string) => `<p style="margin:0 0 16px; font-size:15px; line-height:1.6; color:#1a1a1a;">${inner}</p>`;
  const aanhef = p("Beste {{partner_name}},");
  const intro = nieuweVersie
    ? p(`Bureau Vlieland heeft een nieuwe versie van de afspraak <strong>${titel}</strong> gepubliceerd in het partnerportaal (versie ${agreement.version}). Deze versie geldt vanaf ${ingang}.`)
    : p(`Bureau Vlieland heeft een nieuwe afspraak voor u gepubliceerd in het partnerportaal: <strong>${titel}</strong>. De afspraak geldt vanaf ${ingang}.`);
  const toelichting = samenvatting ? p(`<strong>Wat is er veranderd:</strong> ${samenvatting}`) : "";
  const verzoek = p(
    `Wij vragen u de afspraak in het portaal te lezen en daar uw akkoord te geven. Uw akkoord wordt vastgelegd met datum, versie en de tekst van dat moment, zodat beide partijen er later op terug kunnen vallen.`,
  );
  const knop = `<p style="margin:0 0 24px;"><a href="${portalUrl}" style="display:inline-block; padding:12px 20px; background-color:#1a1a1a; color:#ffffff; text-decoration:none; border-radius:6px; font-size:15px;">Naar de afspraken in het portaal</a></p>`;
  const vragen = p("Heeft u vragen over de afspraak? Antwoord dan op deze mail, dan nemen wij contact met u op.");
  const groet = p("Met vriendelijke groet,<br>Bureau Vlieland");

  return { subject, html: `<div>${aanhef}${intro}${toelichting}${verzoek}${knop}${vragen}${groet}</div>` };
}
