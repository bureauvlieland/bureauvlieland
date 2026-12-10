// Herinnering aan partners die een gepubliceerde afspraak na 14 dagen nog
// niet hebben geaccepteerd (docs/plan-partnerafspraken-commissie.md, fase 2,
// "herinnering na 14 dagen"). Draait dagelijks via pg_cron; de zuivere
// selectie staat in _shared/partnerAgreementMail.ts (agreementRemindersDue).
//
// Eén herinnering per partner per versie: de idempotentiesleutel in email_log
// bewaakt dat (venster een jaar). Wie later alsnog akkoord geeft, krijgt
// niets meer; wie niet reageert, krijgt geen tweede mail. Het bureau ziet in
// Systeem, Partnerafspraken wie nog open staat.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { logEmail } from "../_shared/email-logger.ts";
import { findRecentIdempotentSend, sendMailjet } from "../_shared/mailjet-send.ts";
import { personalize } from "../_shared/mailing-personalize.ts";
import { getPortalBaseUrl, wrapEmailHtml } from "../_shared/email-templates.ts";
import {
  AGREEMENT_REMINDER_EMAIL_TYPE,
  agreementReminderIdempotencyKey,
  agreementRemindersDue,
  buildAgreementReminderMail,
  type ReminderAcceptance,
  type ReminderAgreement,
  type ReminderPartner,
} from "../_shared/partnerAgreementMail.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

/** Eén herinnering per partner per versie. */
const REMINDER_WINDOW_MINUTES = 365 * 24 * 60;
const DELAY_BETWEEN_EMAILS_MS = 200;

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  try {
    const body = await req.json().catch(() => ({}));
    const dryRun: boolean = body?.dryRun === true;
    const origin: string | undefined = typeof body?.origin === "string" ? body.origin : undefined;
    const portalUrl = `${getPortalBaseUrl(origin)}/partner/afspraken`;
    const now = new Date();

    const [{ data: agreements, error: aErr }, { data: partners, error: pErr }] = await Promise.all([
      supabase
        .from("partner_agreements")
        .select("id, key, version, title, summary, effective_from, applies_to, status, published_at")
        .eq("status", "published"),
      supabase
        .from("partners")
        .select("id, name, email, auth_user_id, is_active, receives_wedding_referrals, partner_type")
        .eq("is_active", true),
    ]);
    if (aErr) throw aErr;
    if (pErr) throw pErr;

    const agreementIds = (agreements ?? []).map((a) => a.id);
    let acceptances: ReminderAcceptance[] = [];
    if (agreementIds.length > 0) {
      const { data, error } = await supabase
        .from("partner_agreement_acceptances")
        .select("agreement_id, partner_id")
        .in("agreement_id", agreementIds);
      if (error) throw error;
      acceptances = (data ?? []) as ReminderAcceptance[];
    }

    const due = agreementRemindersDue({
      agreements: (agreements ?? []) as ReminderAgreement[],
      acceptances,
      partners: (partners ?? []) as ReminderPartner[],
      now,
    });

    let sent = 0;
    let skipped = 0;
    let failed = 0;
    const planned: Array<{ agreementId: string; partnerId: string }> = [];
    const htmlPerAgreement = new Map<string, { subject: string; html: string }>();

    for (const d of due) {
      const key = agreementReminderIdempotencyKey(d.agreement.id, d.partner.id);
      if (await findRecentIdempotentSend(key, REMINDER_WINDOW_MINUTES)) {
        skipped++;
        continue;
      }
      planned.push({ agreementId: d.agreement.id, partnerId: d.partner.id });
      if (dryRun) continue;

      let mail = htmlPerAgreement.get(d.agreement.id);
      if (!mail) {
        const gebouwd = buildAgreementReminderMail(d.agreement, portalUrl, d.daysOpen);
        mail = { subject: gebouwd.subject, html: await wrapEmailHtml(gebouwd.html, supabase) };
        htmlPerAgreement.set(d.agreement.id, mail);
      }
      const html = personalize(mail.html, d.partner.name, undefined);

      const result = await sendMailjet({
        source: "send-agreement-reminders",
        idempotencyKey: key,
        idempotencyWindowMinutes: REMINDER_WINDOW_MINUTES,
        messages: [{
          From: { Email: "hallo@bureauvlieland.nl", Name: "Bureau Vlieland" },
          To: [{ Email: d.partner.email!, Name: d.partner.name }],
          Subject: mail.subject,
          HTMLPart: html,
        }],
      });

      if (result.ok && result.skipped === "suppressed") {
        failed++;
      } else if (result.ok) {
        sent++;
      } else {
        failed++;
      }

      await logEmail({
        email_type: AGREEMENT_REMINDER_EMAIL_TYPE,
        subject: mail.subject,
        recipient_email: d.partner.email!,
        recipient_name: d.partner.name,
        related_partner_id: d.partner.id,
        status: result.ok && result.skipped !== "suppressed" ? "sent" : "failed",
        error_message: result.ok ? (result.skipped === "suppressed" ? "Adres geblokkeerd" : undefined) : result.error,
        sent_by: "system",
        mailjet_message_id: result.ok ? (result.messageId ?? undefined) : undefined,
        html_body: html,
        idempotency_key: key,
        metadata: {
          template_name: AGREEMENT_REMINDER_EMAIL_TYPE,
          actor: "cron → partner (herinnering afspraak)",
          agreement_id: d.agreement.id,
          agreement_key: d.agreement.key,
          agreement_version: d.agreement.version,
          days_open: d.daysOpen,
        },
      });

      await delay(DELAY_BETWEEN_EMAILS_MS);
    }

    return new Response(
      JSON.stringify({ success: true, dryRun, due: due.length, sent, skipped, failed, planned: dryRun ? planned : undefined }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err) {
    console.error("send-agreement-reminders error:", err);
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
