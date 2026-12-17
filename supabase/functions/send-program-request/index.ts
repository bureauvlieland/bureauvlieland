// Using Deno.serve() instead of deprecated import
import { z } from "https://esm.sh/zod@3.23.8";

const MAILJET_API_KEY = Deno.env.get("MAILJET_API_KEY");
const MAILJET_SECRET_KEY = Deno.env.get("MAILJET_SECRET_KEY");

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

// Rate limiting - in-memory store (resets on cold start)
const rateLimitMap = new Map<string, number[]>();
const RATE_LIMIT_WINDOW_MS = 60000; // 1 minute
const MAX_REQUESTS_PER_WINDOW = 10;

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const requests = rateLimitMap.get(ip) || [];
  
  const recentRequests = requests.filter(time => now - time < RATE_LIMIT_WINDOW_MS);
  
  if (recentRequests.length >= MAX_REQUESTS_PER_WINDOW) {
    return true;
  }
  
  recentRequests.push(now);
  rateLimitMap.set(ip, recentRequests);
  
  return false;
}

// Zod schema for server-side validation
const BlockItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  category: z.string().nullable().optional().transform(v => v ?? ""),
  provider: z.string().nullable().optional().transform(v => v ?? "Bureau Vlieland"),
  providerId: z.string().nullable().optional().transform(v => v ?? ""),
  providerEmail: z.string().email().nullable().optional().or(z.literal("")),
  priceIndication: z.string().nullable().optional().transform(v => v ?? "Op aanvraag"),
  priceNote: z.string().nullable().optional(),
  blockType: z.enum(["bureau", "partner", "self_arranged"]),
  externalUrl: z.string().nullable().optional(),
  preferredTime: z.string().nullable().optional(),
  itemNotes: z.string().max(500).nullable().optional().or(z.literal("")),
  dayIndex: z.number().optional(),
});

const ProgramRequestSchema = z.object({
  name: z.string().trim().min(2, "Naam moet minimaal 2 karakters zijn").max(100),
  company: z.string().trim().max(100).optional().or(z.literal("")),
  email: z.string().trim().email("Ongeldig e-mailadres").max(255),
  phone: z.string().trim().min(10, "Telefoonnummer moet minimaal 10 karakters zijn").max(20),
  numberOfPeople: z.number().min(1).max(1000),
  selectedDate: z.string().optional(),
  notes: z.string().trim().max(2000).optional().or(z.literal("")),
  blocks: z.array(BlockItemSchema),
  bureauFee: z.number(),
  customerToken: z.string().min(8).max(32).optional(),
  origin: z.string().optional(), // For test mode detection
  // Plan website 2027, fase 1: de vragen vooraan in het formulier. Optioneel,
  // zodat oudere ingangen zonder deze vragen blijven werken.
  wantsAccommodation: z.boolean().nullable().optional(),
  nights: z.number().int().min(0).max(60).nullable().optional(),
  /** Het gekozen label, bijvoorbeeld "€ 100 tot € 250 per persoon". */
  budgetBand: z.string().trim().max(80).nullable().optional(),
  /** Soort uitje uit het formulier (`bruiloft` kiest de bruiloftstekst in de bevestiging). */
  eventType: z.string().trim().max(40).nullable().optional(),
});

/**
 * De regel "Groep" voor beide mails: overnachting, nachten en budget. Leeg als
 * de ingang de vragen niet stelde (dan laat het sjabloon het blok weg).
 */
export function describeGroup(input: {
  wantsAccommodation?: boolean | null;
  nights?: number | null;
  budgetBand?: string | null;
}): { accommodation: string; budget: string; groupDetails: string } {
  let accommodation = "";
  if (input.wantsAccommodation === true) {
    const n = input.nights && input.nights > 0 ? Math.floor(input.nights) : null;
    accommodation = n ? `ja, ${n} ${n === 1 ? "nacht" : "nachten"}` : "ja";
  } else if (input.wantsAccommodation === false) {
    accommodation = "nee, dagprogramma";
  }
  const budget = (input.budgetBand ?? "").trim();
  const parts: string[] = [];
  if (accommodation) parts.push(`overnachting ${accommodation}`);
  if (budget) parts.push(`budget ${budget.charAt(0).toLowerCase()}${budget.slice(1)}`);
  return { accommodation, budget, groupDetails: parts.join(" · ") };
}

// Import shared email utilities
import { 
  sanitizeHtml, 
  isTestMode, 
  getRecipientEmail, 
  getSubjectPrefix,
  getRenderedTemplate,
  replaceVariables,
  buildReplyTo,
  TemplateIds,
  getBureauAdminEmail, getPortalBaseUrl } from "../_shared/email-templates.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { logEmail } from "../_shared/email-logger.ts";
import { extractMessageIds } from "../_shared/mailjet-send.ts";

type ProgramRequest = z.infer<typeof ProgramRequestSchema>;
type BlockItem = z.infer<typeof BlockItemSchema>;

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

  if (!response.ok) {
    const errorText = await response.text();
    console.error("Mailjet API error:", errorText);
    throw new Error("EMAIL_SERVICE_ERROR");
  }

  return await response.json();
};

// Group blocks by type for email formatting
function groupBlocksByType(blocks: BlockItem[]) {
  return {
    bureau: blocks.filter((b) => b.blockType === "bureau"),
    partner: blocks.filter((b) => b.blockType === "partner"),
    self_arranged: blocks.filter((b) => b.blockType === "self_arranged"),
  };
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const clientIp = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || 
                     req.headers.get("cf-connecting-ip") || 
                     "unknown";
    
    if (isRateLimited(clientIp)) {
      console.warn(`Rate limit exceeded for IP: ${clientIp}`);
      return new Response(
        JSON.stringify({ error: "Te veel verzoeken. Probeer het over een minuut opnieuw." }),
        {
          status: 429,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    const rawData = await req.json();
    
    const validationResult = ProgramRequestSchema.safeParse(rawData);
    
    if (!validationResult.success) {
      const errors = validationResult.error.errors.map(e => e.message).join(", ");
      console.warn("Validation failed:", errors);
      return new Response(
        JSON.stringify({ error: `Validatiefout: ${errors}` }),
        {
          status: 400,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    const requestData: ProgramRequest = validationResult.data;
    const origin = requestData.origin;
    const testMode = isTestMode(origin);
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const subjectPrefix = getSubjectPrefix(origin);
    
    console.log(`Program request received for: ${requestData.email} [Test mode: ${testMode}]`);

    // Sanitize all string fields
    const safeName = sanitizeHtml(requestData.name);
    const safeCompany = sanitizeHtml(requestData.company);
    const safeEmail = sanitizeHtml(requestData.email);
    const safePhone = sanitizeHtml(requestData.phone);
    const safeNotes = sanitizeHtml(requestData.notes);
    const safeDate = sanitizeHtml(requestData.selectedDate);
    const customerToken = requestData.customerToken || null;
    const portalUrl = customerToken ? `https://bureauvlieland.nl/mijn-programma/${customerToken}` : null;

    const group = describeGroup(requestData);
    const safeAccommodation = sanitizeHtml(group.accommodation);
    const safeBudget = sanitizeHtml(group.budget);
    const safeGroupDetails = sanitizeHtml(group.groupDetails);
    const isWedding = requestData.eventType === "bruiloft";

    const groupedBlocks = groupBlocksByType(requestData.blocks);
    const hasBillableItems = groupedBlocks.bureau.length > 0 || groupedBlocks.partner.length > 0;

    // Build blocks HTML for emails (with time and notes)
    const buildBlocksListHtml = (blocks: BlockItem[], showExternal = false) => {
      return blocks.map(block => {
        const externalLink = showExternal && block.externalUrl 
          ? ` — <a href="${sanitizeHtml(block.externalUrl)}" style="color: #0066cc;">${sanitizeHtml(block.externalUrl)}</a>`
          : '';
        const timeInfo = block.preferredTime 
          ? `<br><span style="color: #666; font-size: 12px;">⏰ Gewenste tijd: ${sanitizeHtml(block.preferredTime)}</span>` 
          : '';
        const notesInfo = block.itemNotes 
          ? `<br><span style="color: #666; font-size: 12px;">💬 ${sanitizeHtml(block.itemNotes)}</span>` 
          : '';
        return `<li style="margin-bottom: 8px;">
          <strong>${sanitizeHtml(block.name)}</strong> (${sanitizeHtml(block.provider)}) — ${sanitizeHtml(block.priceIndication)}${block.priceNote ? ` ${sanitizeHtml(block.priceNote)}` : ''}${externalLink}
          ${timeInfo}
          ${notesInfo}
        </li>`;
      }).join('');
    };

    // Build template variables
    const bureauItemsHtml = buildBlocksListHtml(groupedBlocks.bureau);
    const partnerItemsHtml = buildBlocksListHtml(groupedBlocks.partner);
    const selfArrangedItemsHtml = buildBlocksListHtml(groupedBlocks.self_arranged, true);
    const coordinatedItemsHtml = buildBlocksListHtml([...groupedBlocks.bureau, ...groupedBlocks.partner]);

    // Self-arranged items for customer email (with booking links)
    const selfArrangedCustomerHtml = groupedBlocks.self_arranged.map(block => `
      <li style="margin-bottom: 10px;">
        <strong>${sanitizeHtml(block.name)}</strong><br>
        <span style="color: #78350f;">${sanitizeHtml(block.priceIndication)}${block.priceNote ? ` ${sanitizeHtml(block.priceNote)}` : ''}</span><br>
        ${block.externalUrl ? `<a href="${sanitizeHtml(block.externalUrl)}" style="color: #0066cc; font-weight: bold;">→ Boek bij ${sanitizeHtml(block.provider)}</a>` : ''}
      </li>
    `).join('');

    // Try to get templates from database
    const bureauTemplate = await getRenderedTemplate(TemplateIds.PROGRAM_REQUEST_BUREAU, {
      customer_name: safeName,
      customer_company: safeCompany,
      customer_email: safeEmail,
      customer_phone: safePhone,
      number_of_people: String(requestData.numberOfPeople),
      group_details: safeGroupDetails,
      selected_date: safeDate || 'Nog niet gekozen',
      bureau_fee: String(requestData.bureauFee),
      bureau_items: bureauItemsHtml,
      partner_items: partnerItemsHtml,
      self_arranged_items: selfArrangedItemsHtml,
      notes: safeNotes ? safeNotes.replace(/\n/g, '<br>') : '',
      // Knop naar de Werkbank; geen vaste URL in de template (trigger
      // email_templates_block_hardcoded_urls).
      admin_url: `${getPortalBaseUrl(origin)}/admin/werkbank`,
    }, { customer_name: requestData.name, number_of_people: String(requestData.numberOfPeople) });

    const customerTemplate = await getRenderedTemplate(TemplateIds.PROGRAM_REQUEST_CUSTOMER, {
      customer_name: safeName,
      selected_date: safeDate || 'Nog niet gekozen',
      number_of_people: String(requestData.numberOfPeople),
      accommodation: safeAccommodation,
      budget: safeBudget,
      is_wedding: isWedding ? "ja" : "",
      coordinated_items: coordinatedItemsHtml,
      self_arranged_items: selfArrangedCustomerHtml,
      notes: safeNotes ? safeNotes.replace(/\n/g, '<br>') : '',
      portal_url: portalUrl || '',
      bureau_fee: hasBillableItems ? String(requestData.bureauFee) : '',
    });

    // Fallback bureau email
    const bureauEmailHtml = bureauTemplate?.body || `
      <h2>Nieuwe Programma Aanvraag</h2>
      <h3>Contactgegevens</h3>
      <p><strong>Naam:</strong> ${safeName}</p>
      ${safeCompany ? `<p><strong>Bedrijf:</strong> ${safeCompany}</p>` : ''}
      <p><strong>Email:</strong> ${safeEmail}</p>
      <p><strong>Telefoon:</strong> ${safePhone}</p>
      <h3>Programma Details</h3>
      <p><strong>Aantal personen:</strong> ${requestData.numberOfPeople}</p>
      ${safeGroupDetails ? `<p><strong>Groep:</strong> ${safeGroupDetails}</p>` : ''}
      <p><strong>Gewenste datum:</strong> ${safeDate || 'Nog niet gekozen'}</p>
      ${groupedBlocks.bureau.length > 0 ? `<h3>Bureau Vlieland factureert</h3><ul>${bureauItemsHtml}</ul>` : ''}
      ${groupedBlocks.partner.length > 0 ? `<h3>Door te zetten naar partners</h3><ul>${partnerItemsHtml}</ul>` : ''}
      ${groupedBlocks.self_arranged.length > 0 ? `<h3>Zelf te regelen door klant</h3><ul>${selfArrangedItemsHtml}</ul>` : ''}
      ${safeNotes ? `<h3>Opmerkingen</h3><p>${safeNotes.replace(/\n/g, '<br>')}</p>` : ''}
    `;

    // Fallback customer email
    const customerEmailHtml = customerTemplate?.body || `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #1a365d;">Beste ${safeName},</h2>
        <p>Hartelijk dank voor uw aanvraag bij Bureau Vlieland.</p>
        ${isWedding
          ? `<p>Trouwen op Vlieland regelen wij samen met onze partners op het eiland. Meestal binnen een paar werkdagen hoort u van ons of van onze partner hoe wij u verder helpen.</p>`
          : `<p>Wij bekijken uw aanvraag en laten u meestal binnen een paar werkdagen weten hoe wij u verder helpen: met een eigen voorstel, of via een van onze vaste eilandpartners als dat beter bij uw groep past.</p>`}
        <p>Met vriendelijke groet,<br><strong>Erwin & Team Bureau Vlieland</strong></p>
      </div>
    `;

    const bureauEmail = getRecipientEmail(await getBureauAdminEmail(supabase), origin);

    // Prefix ([TEST]) altijd één keer, ongeacht of het onderwerp uit de template komt.
    const bureauSubject = `${subjectPrefix}${bureauTemplate?.subject || `Nieuwe programma aanvraag - ${requestData.numberOfPeople} personen`}`;
    const customerSubject = `${subjectPrefix}${customerTemplate?.subject || "Bevestiging programma aanvraag - Bureau Vlieland"}`;

    console.log(`Sending emails: 1 to bureau, 1 to customer`);

    const emailResponse = await sendEmailViaMailjet([
      {
        From: { Email: "hallo@bureauvlieland.nl", Name: "Bureau Vlieland Website" },
        To: [{ Email: bureauEmail, Name: "Bureau Vlieland" }],
        Subject: bureauSubject,
        HTMLPart: bureauEmailHtml,
      },
      {
        From: { Email: "hallo@bureauvlieland.nl", Name: "Bureau Vlieland" },
        To: [{ Email: requestData.email, Name: requestData.name }],
        Subject: customerSubject,
        HTMLPart: customerEmailHtml,
      }
    ]);

    // Extract MessageIDs so open/click/bounce events kunnen worden gekoppeld.
    const [bureauMsgId, customerMsgId] = extractMessageIds(emailResponse);

    // Log beide mails — bureau + klantbevestiging — zodat ze in email_log/dashboard verschijnen.
    await Promise.all([
      logEmail({
        email_type: "program_request_bureau",
        subject: bureauSubject,
        recipient_email: bureauEmail,
        recipient_name: "Erwin Soolsma",
        status: "sent",
        sent_by: "system",
        mailjet_message_id: bureauMsgId ?? null,
        metadata: {
          template_name: "program_request_bureau",
          actor: "klant → bureau (aanvraag)",
          customer_email: safeEmail,
          number_of_people: requestData.numberOfPeople,
          test_mode: testMode,
        },
      }),
      logEmail({
        email_type: "program_request_customer",
        subject: customerSubject,
        recipient_email: requestData.email,
        recipient_name: requestData.name,
        status: "sent",
        sent_by: "system",
        mailjet_message_id: customerMsgId ?? null,
        metadata: {
          template_name: "program_request_customer",
          actor: "system → klant (bevestiging aanvraag)",
          number_of_people: requestData.numberOfPeople,
          has_portal_url: !!portalUrl,
          test_mode: testMode,
        },
      }),
    ]);

    console.log("Program request emails sent successfully");

    // Geen eigen Werkbank-taak (new_request_received) meer: de DB-trigger
    // new_program_request op program_requests maakt al één taak per aanvraag,
    // ook voor aanvragen die niet via de website komen. Zie
    // docs/plan-notificaties.md, fase 3.

    if (customerToken) {
      try {
        const supabaseAdmin = createClient(
          Deno.env.get("SUPABASE_URL")!,
          Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
        );

        // Find the program request by token
        const { data: programReq } = await supabaseAdmin
          .from("program_requests")
          .select("id")
          .eq("customer_token", customerToken)
          .maybeSingle();

        if (programReq) {
          // Get items with non-bureau provider_id
          const { data: items } = await supabaseAdmin
            .from("program_request_items")
            .select("id, provider_id")
            .eq("request_id", programReq.id)
            .neq("provider_id", "")
            .neq("provider_id", "bureau");

          if (items && items.length > 0) {
            const uniqueProviderIds = [...new Set(items.map((i: any) => i.provider_id))];

            const { data: partners } = await supabaseAdmin
              .from("partners")
              .select("id, display_name, email, contact_email")
              .in("id", uniqueProviderIds);

            if (partners && partners.length > 0) {
              const partnerMap = new Map(partners.map((p: any) => [p.id, p]));

              for (const item of items) {
                const partner = partnerMap.get(item.provider_id);
                if (partner) {
                  await supabaseAdmin
                    .from("program_request_items")
                    .update({
                      provider_name: partner.display_name,
                      provider_email: partner.contact_email || partner.email,
                    })
                    .eq("id", item.id);
                }
              }
              console.log(`Enriched ${items.length} items with partner names`);
            }
          }
        }
      } catch (enrichError) {
        console.error("Non-critical: Failed to enrich provider names:", enrichError);
      }
    }

    return new Response(
      JSON.stringify({ 
        success: true,
        message: "Aanvraag verzonden"
      }), 
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  } catch (error: any) {
    console.error("Error in send-program-request function:", error);
    return new Response(
      JSON.stringify({ error: "Er kon geen email worden verstuurd. Probeer het later opnieuw of neem direct contact met ons op." }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

if (import.meta.main) Deno.serve(handler);
