// Using Deno.serve() instead of deprecated import
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { logEmail, EmailTypes } from "../_shared/email-logger.ts";
import { extractMessageIds } from "../_shared/mailjet-send.ts";
import { 
  getRenderedTemplate, 
  sanitizeHtml, 
  formatDateNL, 
  getSubjectPrefix,
  getRecipientEmail,
  getPortalBaseUrl,
  TemplateIds 
} from "../_shared/email-templates.ts";

const MAILJET_API_KEY = Deno.env.get("MAILJET_API_KEY");
const MAILJET_SECRET_KEY = Deno.env.get("MAILJET_SECRET_KEY");

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const sendEmailViaMailjet = async (messages: any[]) => {
  const auth = btoa(`${MAILJET_API_KEY}:${MAILJET_SECRET_KEY}`);
  
  const response = await fetch("https://api.mailjet.com/v3.1/send", {
    method: "POST",
    headers: {
      "Authorization": `Basic ${auth}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ Messages: messages }),
  });
  try { mailjetMessageId = extractMessageIds(await response.clone().text())[0] ?? null; } catch { /* body already consumed or non-JSON */ }

  if (!response.ok) {
    const errorText = await response.text();
    console.error("Mailjet API error:", errorText);
    throw new Error("EMAIL_SERVICE_ERROR");
  }

  return await response.json();
};

// Fallback templates if database templates not found
function getFallbackBureauHtml(request: any, typeLabels: Record<string, string>, budgetLabels: Record<string, string>, adminBaseUrl: string): string {
  const safeName = sanitizeHtml(request.customer_name);
  const safeCompany = sanitizeHtml(request.customer_company);
  const safePhone = sanitizeHtml(request.customer_phone);
  const safeSpecialRequests = sanitizeHtml(request.special_requests);
  const budgetDisplay = request.budget_range ? (budgetLabels[request.budget_range] || request.budget_range) : "";

  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #1a365d; border-bottom: 2px solid #1a365d; padding-bottom: 10px;">
        Nieuwe Logies Aanvraag
      </h2>
      
      <div style="background: #f7fafc; padding: 20px; border-radius: 8px; margin: 20px 0;">
        <h3 style="margin-top: 0; color: #2d3748;">📋 Klantgegevens</h3>
        <table style="width: 100%; border-collapse: collapse;">
          <tr><td style="padding: 5px 0; color: #666;">Naam:</td><td><strong>${safeName}</strong></td></tr>
          ${safeCompany ? `<tr><td style="padding: 5px 0; color: #666;">Bedrijf:</td><td><strong>${safeCompany}</strong></td></tr>` : ''}
          <tr><td style="padding: 5px 0; color: #666;">Email:</td><td><a href="mailto:${request.customer_email}">${request.customer_email}</a></td></tr>
          <tr><td style="padding: 5px 0; color: #666;">Telefoon:</td><td>${safePhone}</td></tr>
        </table>
      </div>
      
      <div style="background: #f7fafc; padding: 20px; border-radius: 8px; margin: 20px 0;">
        <h3 style="margin-top: 0; color: #2d3748;">📅 Verblijf Details</h3>
        <table style="width: 100%; border-collapse: collapse;">
          <tr><td style="padding: 5px 0; color: #666;">Aankomst:</td><td><strong>${formatDateNL(request.arrival_date)}</strong></td></tr>
          <tr><td style="padding: 5px 0; color: #666;">Vertrek:</td><td><strong>${formatDateNL(request.departure_date)}</strong></td></tr>
          <tr><td style="padding: 5px 0; color: #666;">Aantal gasten:</td><td><strong>${request.number_of_guests}</strong></td></tr>
          <tr><td style="padding: 5px 0; color: #666;">Type:</td><td>${typeLabels[request.accommodation_type] || request.accommodation_type}</td></tr>
          ${request.room_count ? `<tr><td style="padding: 5px 0; color: #666;">Kamers:</td><td>${request.room_count}</td></tr>` : ''}
          ${budgetDisplay ? `<tr><td style="padding: 5px 0; color: #666;">Budget:</td><td>${budgetDisplay}</td></tr>` : ''}
        </table>
      </div>
      
      ${safeSpecialRequests ? `
      <div style="background: #fff8e6; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #f6ad55;">
        <h3 style="margin-top: 0; color: #c05621;">💬 Bijzondere wensen</h3>
        <p style="margin-bottom: 0; white-space: pre-line;">${safeSpecialRequests}</p>
      </div>
      ` : ''}
      
      <p style="margin-top: 30px;">
        <a href="${adminBaseUrl}/admin/logies/${request.id}" 
           style="display: inline-block; background-color: #1a365d; color: white; 
                  padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: bold;">
          Bekijk in admin →
        </a>
      </p>
    </div>
  `;
}

/**
 * Als het databasetemplate accommodation_request_customer ontbreekt: dezelfde
 * tekst als in migratie 20261218100000_logies-aanvraag-kort-formulier.sql.
 */
function getFallbackCustomerHtml(v: {
  customer_name: string;
  period: string;
  number_of_guests: string;
  number_of_nights: string;
  accommodation_type: string;
  portal_link: string;
}): string {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <p>Beste ${v.customer_name},</p>
      <p>Bedankt voor uw aanvraag. Dit hebben we genoteerd:</p>
      <table style="border-collapse:collapse;margin:8px 0 16px;">
        <tr><td style="padding:3px 16px 3px 0;color:#64748b;">Periode:</td><td style="padding:3px 0;"><strong>${v.period}</strong></td></tr>
        <tr><td style="padding:3px 16px 3px 0;color:#64748b;">Aantal personen:</td><td style="padding:3px 0;"><strong>${v.number_of_guests}</strong></td></tr>
        <tr><td style="padding:3px 16px 3px 0;color:#64748b;">Aantal nachten:</td><td style="padding:3px 0;"><strong>${v.number_of_nights}</strong></td></tr>
        <tr><td style="padding:3px 16px 3px 0;color:#64748b;">Type logies:</td><td style="padding:3px 0;"><strong>${v.accommodation_type}</strong></td></tr>
      </table>
      <p><strong>Wat er nu gebeurt:</strong> wij checken de beschikbaarheid bij de accommodaties op Vlieland die bij uw groep passen en vragen daar offertes op. Die sturen we u meestal binnen een paar werkdagen overzichtelijk toe. U vergelijkt en kiest zelf. Past er niets bij, dan laat u het erbij, zonder kosten of verplichtingen.</p>
      <p>De offertes verschijnen ook op <a href="${v.portal_link}">uw persoonlijke pagina</a>, waar u ze naast elkaar kunt bekijken.</p>
      <p>Klopt er iets niet in bovenstaande gegevens, of wilt u iets toevoegen? Antwoord dan gewoon op deze mail.</p>
      <p>Met vriendelijke groet,<br>Erwin Soolsma<br>Bureau Vlieland<br>0562 700 208<br><a href="mailto:hallo@bureauvlieland.nl">hallo@bureauvlieland.nl</a></p>
    </div>
  `;
}

/**
 * Periode voor in de mail: de datums als die er zijn, anders de tekst van de
 * klant uit het korte formulier (period_text), anders "nog open".
 */
export function describePeriod(request: {
  arrival_date?: string | null;
  departure_date?: string | null;
  period_text?: string | null;
}): string {
  if (request.arrival_date && request.departure_date) {
    return `${formatDateNL(request.arrival_date)} tot ${formatDateNL(request.departure_date)}`;
  }
  const text = request.period_text?.trim();
  return text ? sanitizeHtml(text) : "nog open";
}

/** Aantal nachten uit de datums, anders het gevraagde aantal, anders "nog open". */
export function describeNights(request: {
  arrival_date?: string | null;
  departure_date?: string | null;
  nights_requested?: number | null;
}): string {
  if (request.arrival_date && request.departure_date) {
    const nights = Math.round(
      (new Date(request.departure_date).getTime() - new Date(request.arrival_date).getTime()) / 86_400_000,
    );
    if (nights > 0) return String(nights);
  }
  if (request.nights_requested && request.nights_requested > 0) return String(request.nights_requested);
  return "nog open";
}

Deno.serve(async (req) => {
  let mailjetMessageId: string | null = null;
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { accommodationRequestId } = await req.json();

    if (!accommodationRequestId) {
      return new Response(
        JSON.stringify({ error: "accommodationRequestId is verplicht" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Fetch the accommodation request with linked program
    const { data: request, error: requestError } = await supabase
      .from("accommodation_requests")
      .select(`
        *,
        linked_program:program_requests!accommodation_requests_linked_program_id_fkey(customer_token)
      `)
      .eq("id", accommodationRequestId)
      .single();

    if (requestError || !request) {
      console.error("Request error:", requestError);
      return new Response(
        JSON.stringify({ error: "Aanvraag niet gevonden" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get origin for test mode
    const origin = req.headers.get("origin") || "";
    const subjectPrefix = getSubjectPrefix(origin);

    // Always use the program token for the portal URL (unified customer experience)
    const programToken = request.linked_program?.customer_token;
    const baseUrl = getPortalBaseUrl(origin);
    const portalUrl = programToken 
      ? `${baseUrl}/mijn-programma/${programToken}`
      : `${baseUrl}/mijn-logies/${request.customer_token}`;

    // Format accommodation type
    const typeLabels: Record<string, string> = {
      hotel: "Hotel",
      vacation_home: "Vakantiewoning",
      vakantiehuis: "Vakantiehuis",
      groepsaccommodatie: "Groepsaccommodatie",
      group_accommodation: "Groepsaccommodatie",
      camping: "Camping",
      no_preference: "Geen voorkeur",
    };

    // Format budget labels
    const budgetLabels: Record<string, string> = {
      "50-75": "€50 - €75 p.p.p.n.",
      "75-100": "€75 - €100 p.p.p.n.",
      "100-150": "€100 - €150 p.p.p.n.",
      "150+": "€150+ p.p.p.n.",
      "no_max": "Geen maximum",
    };

    // Prepare template variables. Sinds het korte formulier (december 2026)
    // kan een aanvraag zonder datums binnenkomen; period en number_of_nights
    // vallen dan terug op wat de klant heeft ingevuld.
    const accommodationTypeLabel =
      !request.accommodation_type || request.accommodation_type === "no_preference"
        ? "geen voorkeur"
        : typeLabels[request.accommodation_type] || request.accommodation_type;
    const templateVariables = {
      customer_name: sanitizeHtml(request.customer_name),
      company_name: sanitizeHtml(request.customer_company) || "",
      customer_email: request.customer_email,
      customer_phone: sanitizeHtml(request.customer_phone) || "",
      period: describePeriod(request),
      arrival_date: request.arrival_date ? formatDateNL(request.arrival_date) : "",
      departure_date: request.departure_date ? formatDateNL(request.departure_date) : "",
      number_of_guests: String(request.number_of_guests),
      number_of_nights: describeNights(request),
      accommodation_type: accommodationTypeLabel,
      room_count: request.room_count ? String(request.room_count) : "",
      budget_range: request.budget_range ? (budgetLabels[request.budget_range] || request.budget_range) : "",
      special_requests: sanitizeHtml(request.special_requests) || "",
      portal_link: portalUrl,
      admin_link: `${baseUrl}/admin/logies/${request.id}`,
    };

    // Bureau ziet nieuwe logies-aanvraag in admin-dashboard; geen aparte bureau-mail meer.
    const customerTemplate = await getRenderedTemplate(TemplateIds.ACCOMMODATION_REQUEST_CUSTOMER, templateVariables);
    const customerEmailHtml = customerTemplate?.body || getFallbackCustomerHtml(templateVariables);
    const customerSubject = `${subjectPrefix}${customerTemplate?.subject || "Uw logiesaanvraag voor Vlieland is ontvangen"}`;

    // Reply-to is het bureau: een antwoord van de klant komt bij hallo@ binnen.
    await sendEmailViaMailjet([
      {
        From: { Email: "hallo@bureauvlieland.nl", Name: "Bureau Vlieland" },
        ReplyTo: { Email: "hallo@bureauvlieland.nl", Name: "Bureau Vlieland" },
        To: [{ Email: getRecipientEmail(request.customer_email, origin), Name: request.customer_name }],
        Subject: customerSubject,
        HTMLPart: customerEmailHtml,
      },
    ]);

    await logEmail({
      mailjet_message_id: mailjetMessageId ?? undefined,
      email_type: EmailTypes.ACCOMMODATION_REQUEST_CUSTOMER,
      subject: customerSubject,
      recipient_email: request.customer_email,
      recipient_name: request.customer_name,
      related_accommodation_id: request.id,
      status: "sent",
      sent_by: "send-accommodation-request",
      metadata: {
        template_name: EmailTypes.ACCOMMODATION_REQUEST_CUSTOMER,
        actor: "system → klant (bevestiging logies-aanvraag)",
      },
    });

    console.log("Accommodation request customer email sent successfully");

    return new Response(
      JSON.stringify({ success: true }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error in send-accommodation-request:", error);
    return new Response(
      JSON.stringify({ error: "Er kon geen email worden verstuurd" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
