import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { logEmail } from "../_shared/email-logger.ts";
import { extractMessageIds, findRecentIdempotentSend } from "../_shared/mailjet-send.ts";
import { personalize } from "../_shared/mailing-personalize.ts";
import { getPortalBaseUrl, wrapEmailHtml } from "../_shared/email-templates.ts";
import {
  AGREEMENT_PUBLISHED_EMAIL_TYPE,
  agreementAppliesToPartner,
  agreementMailIdempotencyKey,
  buildAgreementPublishedMail,
  type AgreementMailAgreement,
} from "../_shared/partnerAgreementMail.ts";

/**
 * Mailing aan partners. Twee vormen:
 * - Vrije mailing (SendPartnerMailingDialog): `subject` en `htmlBody`, aan
 *   alle actieve partners met portaalaccount of aan `partnerIds`.
 * - Publicatie van een partnerafspraak (fase 2 van
 *   docs/plan-partnerafspraken-commissie.md): `agreementId`. De function
 *   bepaalt dan zelf tekst en ontvangers (de partners waarvoor de afspraak
 *   geldt) en slaat partners over die voor deze versie al een mail kregen.
 */

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const MAILJET_API_KEY = Deno.env.get("MAILJET_API_KEY");
const MAILJET_SECRET_KEY = Deno.env.get("MAILJET_SECRET_KEY");
const DELAY_BETWEEN_EMAILS_MS = 200;

interface MailingRequest {
  subject?: string;
  htmlBody?: string;
  partnerIds?: string[];
  /** Extra {{variabelen}} per partner-id, bijv. een lijst van wat in het profiel ontbreekt. */
  partnerVariables?: Record<string, Record<string, string>>;
  /** Publicatiemail voor deze (gepubliceerde) partnerafspraak; subject en htmlBody worden dan genegeerd. */
  agreementId?: string;
}

interface MailingResult {
  partnerId: string;
  partnerName: string;
  success: boolean;
  /** Overgeslagen: deze partner kreeg voor deze versie al een mail. */
  skipped?: boolean;
  error?: string;
}

/** Binnen dit venster krijgt een partner dezelfde publicatiemail niet nog een keer. */
const AGREEMENT_MAIL_WINDOW_MINUTES = 30 * 24 * 60;

interface PartnerRow {
  id: string;
  name: string;
  email: string | null;
  auth_user_id: string | null;
  is_active: boolean;
  receives_wedding_referrals: boolean | null;
  partner_type: string | null;
}

function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Verify admin
    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: userError } = await userClient.auth.getUser();
    if (userError || !user) {
      return new Response(
        JSON.stringify({ error: "Invalid token" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const adminClient = createClient(supabaseUrl, supabaseServiceKey);
    const { data: roleData } = await adminClient
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "admin")
      .maybeSingle();

    if (!roleData) {
      return new Response(
        JSON.stringify({ error: "Admin access required" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Parse request
    const body: MailingRequest = await req.json();
    const { partnerIds, partnerVariables, agreementId } = body;
    let subject = body.subject ?? "";
    let htmlBody = body.htmlBody ?? "";
    const origin = req.headers.get("origin") || "https://bureauvlieland.nl";

    // Publicatie van een afspraak: tekst en ontvangers uit de afspraak.
    let agreement: AgreementMailAgreement | null = null;
    /** Partners waarvoor de afspraak geldt maar die geen portaalaccount of e-mailadres hebben. */
    const withoutAccount: Array<{ partnerId: string; partnerName: string }> = [];
    let partners: PartnerRow[] = [];

    if (agreementId) {
      const { data: a, error: aError } = await adminClient
        .from("partner_agreements")
        .select("id, key, version, title, summary, effective_from, applies_to, status")
        .eq("id", agreementId)
        .maybeSingle();
      if (aError || !a) {
        return new Response(
          JSON.stringify({ error: "Afspraak niet gevonden" }),
          { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (a.status !== "published") {
        return new Response(
          JSON.stringify({ error: "Alleen een gepubliceerde afspraak kan worden gemaild" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      agreement = a as AgreementMailAgreement;
      const mail = buildAgreementPublishedMail(agreement, `${getPortalBaseUrl(origin)}/partner/afspraken`);
      subject = mail.subject;
      htmlBody = await wrapEmailHtml(mail.html, adminClient);

      const { data: alle, error: pError } = await adminClient
        .from("partners")
        .select("id, name, email, auth_user_id, is_active, receives_wedding_referrals, partner_type")
        .eq("is_active", true)
        .order("name");
      if (pError) {
        return new Response(
          JSON.stringify({ error: "Failed to fetch partners" }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      for (const p of (alle ?? []) as PartnerRow[]) {
        if (!agreementAppliesToPartner(agreement, p)) continue;
        if (!p.auth_user_id || !p.email) {
          withoutAccount.push({ partnerId: p.id, partnerName: p.name });
          continue;
        }
        partners.push(p);
      }
    } else {
      if (!subject || !htmlBody) {
        return new Response(
          JSON.stringify({ error: "Subject and htmlBody are required" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Fetch partners
      let query = adminClient
        .from("partners")
        .select("id, name, email, auth_user_id, is_active, receives_wedding_referrals, partner_type")
        .eq("is_active", true)
        .not("auth_user_id", "is", null);

      if (partnerIds && partnerIds.length > 0) {
        query = query.in("id", partnerIds);
      }

      const { data, error: partnersError } = await query;

      if (partnersError) {
        return new Response(
          JSON.stringify({ error: "Failed to fetch partners" }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      partners = (data ?? []) as PartnerRow[];
    }

    if (partners.length === 0) {
      if (agreement) {
        // Niemand te mailen is bij een afspraak geen fout: misschien heeft geen
        // enkele partner in het bereik een portaalaccount.
        return new Response(
          JSON.stringify({ results: [], withoutAccount }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      return new Response(
        JSON.stringify({ error: "No eligible partners found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!MAILJET_API_KEY || !MAILJET_SECRET_KEY) {
      return new Response(
        JSON.stringify({ error: "Mailjet credentials not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const isPreview = origin.includes("localhost") || origin.includes("127.0.0.1");
    const results: MailingResult[] = [];

    for (let i = 0; i < partners.length; i++) {
      const partner = partners[i];
      const recipientEmail = isPreview ? "erwin@bureauvlieland.nl" : partner.email!;
      const subjectLine = isPreview ? `[TEST] ${subject}` : subject;
      const idempotencyKey = agreement ? agreementMailIdempotencyKey(agreement.id, partner.id) : undefined;

      if (idempotencyKey) {
        const eerder = await findRecentIdempotentSend(idempotencyKey, AGREEMENT_MAIL_WINDOW_MINUTES);
        if (eerder) {
          results.push({ partnerId: partner.id, partnerName: partner.name, success: true, skipped: true });
          continue;
        }
      }

      // Replace variables in body
      const personalizedBody = personalize(htmlBody, partner.name, partnerVariables?.[partner.id]);

      let mailjetMessageId: string | null = null;
      try {
        const emailResponse = await fetch("https://api.mailjet.com/v3.1/send", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Basic ${btoa(`${MAILJET_API_KEY}:${MAILJET_SECRET_KEY}`)}`,
          },
          body: JSON.stringify({
            Messages: [
              {
                From: {
                  Email: "hallo@bureauvlieland.nl",
                  Name: "Bureau Vlieland",
                },
                To: [{ Email: recipientEmail, Name: partner.name }],
                Subject: subjectLine,
                HTMLPart: personalizedBody,
              },
            ],
          }),
        });

        if (!emailResponse.ok) {
          const errorText = await emailResponse.text();
          console.error(`Mailjet error for ${partner.name}:`, errorText);
          results.push({ partnerId: partner.id, partnerName: partner.name, success: false, error: "Mail verzenden mislukt" });
        } else {
          const mjJson = await emailResponse.json().catch(() => null);
          mailjetMessageId = extractMessageIds(mjJson)[0] ?? null;
          console.log(`Mailing sent to ${recipientEmail} for ${partner.name} (msgId=${mailjetMessageId})`);
          results.push({ partnerId: partner.id, partnerName: partner.name, success: true });
        }

        // Log email
        await logEmail({
          email_type: agreement ? AGREEMENT_PUBLISHED_EMAIL_TYPE : "partner_mailing",
          subject: subjectLine,
          recipient_email: recipientEmail,
          recipient_name: partner.name,
          related_partner_id: partner.id,
          status: results[results.length - 1].success ? "sent" : "failed",
          sent_by: "admin",
          mailjet_message_id: mailjetMessageId ?? undefined,
          html_body: personalizedBody,
          idempotency_key: idempotencyKey,
          metadata: agreement
            ? {
              template_name: AGREEMENT_PUBLISHED_EMAIL_TYPE,
              actor: "admin → partner (publicatie afspraak)",
              original_recipient: partner.email,
              agreement_id: agreement.id,
              agreement_key: agreement.key,
              agreement_version: agreement.version,
            }
            : {
              template_name: "partner_mailing",
              actor: "admin → partner (bulk mailing)",
              original_recipient: partner.email,
            },
        });
      } catch (err) {
        console.error(`Error sending to ${partner.name}:`, err);
        results.push({
          partnerId: partner.id,
          partnerName: partner.name,
          success: false,
          error: err instanceof Error ? err.message : "Unknown error",
        });
      }

      if (i < partners.length - 1) {
        await delay(DELAY_BETWEEN_EMAILS_MS);
      }
    }

    // Log admin activity
    await adminClient.from("admin_activity_log").insert({
      user_id: user.id,
      action: agreement ? "send_partner_agreement_mail" : "send_partner_mailing",
      entity_type: agreement ? "partner_agreement" : "partner",
      entity_id: agreement?.id,
      details: {
        subject,
        total: partners.length,
        successful: results.filter(r => r.success && !r.skipped).length,
        skipped: results.filter(r => r.skipped).length,
        failed: results.filter(r => !r.success).length,
        without_account: withoutAccount.length,
      },
    });

    return new Response(
      JSON.stringify({ results, withoutAccount }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Error in send-partner-mailing:", err);
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
