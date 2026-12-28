import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { getRecipientEmail, getSubjectPrefix, buildReplyTo, formatCurrencyNL } from "../_shared/email-templates.ts";
import { logEmail } from "../_shared/email-logger.ts";

import { extractMessageIds } from "../_shared/mailjet-send.ts";
import {
  base64FromString,
  buildInvoiceUbl,
  customerFromProject,
  fmt,
  groupLinesByVatRate,
  loadUblSupplier,
  round2,
  type UblLine,
} from "../_shared/ublInvoice.ts";
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const MAILJET_API_KEY = Deno.env.get("MAILJET_API_KEY");
const MAILJET_SECRET_KEY = Deno.env.get("MAILJET_SECRET_KEY");

const invoiceTypeLabels: Record<string, string> = {
  partial: "Deelfactuur",
  final: "Eindfactuur",
  credit: "Creditnota",
};

// Read app_settings value (json) and unwrap to plain string/number
const readSetting = async (
  supabase: ReturnType<typeof createClient>,
  id: string,
  fallback: string,
): Promise<string> => {
  const { data } = await supabase.from("app_settings").select("value").eq("id", id).maybeSingle();
  if (!data?.value) return fallback;
  const v = data.value as unknown;
  if (typeof v === "string") return v.replace(/^"|"$/g, "");
  if (typeof v === "number") return String(v);
  return fallback;
};

type BillingLineRow = UblLine;

Deno.serve(async (req) => {
  let mailjetMessageId: string | null = null;
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: roleData } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "admin")
      .maybeSingle();

    if (!roleData) {
      return new Response(JSON.stringify({ error: "Admin access required" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const reqBody = await req.json();
    const { invoiceId, pdfBase64, pdfFilename } = reqBody as {
      invoiceId?: string;
      pdfBase64?: string;
      pdfFilename?: string;
      origin?: string;
    };
    const origin = reqBody.origin || req.headers.get("origin") || "";

    if (!invoiceId) {
      return new Response(JSON.stringify({ error: "Invoice ID required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Fetch bureau invoice with project
    const { data: invoice, error: invoiceError } = await supabase
      .from("bureau_invoices")
      .select(`
        *,
        program_requests!inner(id, reference_number, customer_name, customer_company, customer_email, billing_company_name, billing_kvk_number, billing_vat_number, billing_address_street, billing_address_postal, billing_address_city, billing_country, billing_contact_email)
      `)
      .eq("id", invoiceId)
      .single();

    if (invoiceError || !invoice) {
      return new Response(JSON.stringify({ error: "Invoice not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Snelstart inbox
    const snelstartEmail = await readSetting(supabase, "snelstart_email", "bureauvlieland@boekhouding.nl");

    // Bureau company info for UBL
    const supplier = await loadUblSupplier(supabase);

    // Bevroren factuurregels (bureau_invoice_lines, fase 3): de UBL-regels
    // komen daaruit. Groepsregels (item_group) dragen geen btw; hun subregels
    // wel. Een klein centverschil met de kop gaat op de laatste btw-regel.
    const { data: storedRows } = await supabase
      .from("bureau_invoice_lines")
      .select("kind, description, quantity, unit_price_excl_vat, vat_rate, amount_excl_vat, vat_amount")
      .eq("invoice_id", invoiceId)
      .order("sort_order", { ascending: true });
    const storedLines: BillingLineRow[] = ((storedRows || []) as Array<BillingLineRow & { kind: string }>)
      .filter((r) => r.kind !== "item_group")
      .map((r) => ({
        description: r.description,
        quantity: Number(r.quantity) || 1,
        unit_price_excl_vat: Number(r.unit_price_excl_vat) || 0,
        vat_rate: round2(Number(r.vat_rate) || 0),
        amount_excl_vat: round2(Number(r.amount_excl_vat) || 0),
        vat_amount: round2(Number(r.vat_amount) || 0),
      }));

    // Btw-verhouding van het project voor de terugval: de actieve regels
    // van de proforma (docs/plan-proforma-factuur.md), concept of geregistreerd.
    let projectLines: BillingLineRow[] = [];
    {
      const { data: proformaHeads } = await supabase
        .from("project_proformas")
        .select("id, status, created_at")
        .eq("request_id", invoice.request_id)
        .order("created_at", { ascending: false });
      const head = (proformaHeads || []).find((h: any) => h.status === "concept") ?? (proformaHeads || [])[0] ?? null;
      if (head) {
        const { data: lineRows } = await supabase
          .from("project_proforma_lines")
          .select("description, quantity, unit_price_excl_vat, vat_rate, amount_excl_vat, vat_amount, kind")
          .eq("proforma_id", head.id)
          .eq("line_status", "active")
          .order("sort_order", { ascending: true });
        projectLines = ((lineRows || []) as Array<BillingLineRow & { kind: string }>)
          .filter((r) => r.kind !== "item_group")
          .map(({ kind: _kind, ...rest }) => rest);
      }
    }

    const isCredit = invoice.invoice_type === "credit";
    const invoiceExcl = Math.abs(Number(invoice.amount_excl_vat || 0));
    const invoiceVat = Math.abs(Number(invoice.vat_amount || 0));
    const typeLabelForLine = invoiceTypeLabels[invoice.invoice_type] || invoice.invoice_type;

    // Aggregate project totals per VAT-rate
    const rateTotals = new Map<number, { excl: number; vat: number }>();
    for (const l of projectLines) {
      const r = round2(Number(l.vat_rate || 0));
      const cur = rateTotals.get(r) || { excl: 0, vat: 0 };
      cur.excl = round2(cur.excl + Number(l.amount_excl_vat || 0));
      cur.vat = round2(cur.vat + Number(l.vat_amount || 0));
      rateTotals.set(r, cur);
    }
    const projectExcl = round2(
      Array.from(rateTotals.values()).reduce((s, v) => s + v.excl, 0),
    );

    let lines: BillingLineRow[] = [];

    const storedExcl = round2(storedLines.reduce((s, l) => s + l.amount_excl_vat, 0));
    const storedVat = round2(storedLines.reduce((s, l) => s + l.vat_amount, 0));
    const storedMatches =
      storedLines.length > 0 &&
      Math.abs(storedExcl - invoiceExcl) <= 0.05 &&
      Math.abs(storedVat - invoiceVat) <= 0.05;

    if (storedMatches) {
      lines = storedLines;
      const diffExcl = round2(invoiceExcl - storedExcl);
      const diffVat = round2(invoiceVat - storedVat);
      if (diffExcl !== 0 || diffVat !== 0) {
        let idx = lines.length - 1;
        for (let i = lines.length - 1; i >= 0; i--) {
          if (lines[i].vat_rate > 0) { idx = i; break; }
        }
        lines[idx].amount_excl_vat = round2(lines[idx].amount_excl_vat + diffExcl);
        lines[idx].vat_amount = round2(lines[idx].vat_amount + diffVat);
      }
    } else if (rateTotals.size === 0 || projectExcl <= 0) {
      // Fallback: single summary line derived from the invoice totals only
      const rate = invoiceExcl > 0 ? round2((invoiceVat / invoiceExcl) * 100) : 21;
      lines = [{
        description:
          invoice.description ||
          `${typeLabelForLine} ${invoice.invoice_number}`,
        quantity: 1,
        unit_price_excl_vat: invoiceExcl,
        vat_rate: rate,
        amount_excl_vat: invoiceExcl,
        vat_amount: invoiceVat,
      }];
    } else {
      // Proportional split per VAT rate, scaled to this invoice's amounts.
      // This ensures Snelstart books only the portion of BTW that belongs to
      // THIS deelfactuur — not the entire project total each time.
      const factor = projectExcl > 0 ? invoiceExcl / projectExcl : 0;
      const ratesSorted = Array.from(rateTotals.entries()).sort((a, b) => a[0] - b[0]);
      const scaled = ratesSorted.map(([rate, t]) => ({
        rate,
        excl: round2(t.excl * factor),
        vat: round2(t.vat * factor),
      }));

      // Cent-correction: make sums match invoice.amount_excl_vat / vat_amount exactly.
      // Apply the diff to the last non-zero-rate line (or last line if all zero).
      const sumExcl = round2(scaled.reduce((s, x) => s + x.excl, 0));
      const sumVat = round2(scaled.reduce((s, x) => s + x.vat, 0));
      const diffExcl = round2(invoiceExcl - sumExcl);
      const diffVat = round2(invoiceVat - sumVat);
      let correctionIdx = scaled.length - 1;
      for (let i = scaled.length - 1; i >= 0; i--) {
        if (scaled[i].rate > 0) { correctionIdx = i; break; }
      }
      if (scaled[correctionIdx]) {
        scaled[correctionIdx].excl = round2(scaled[correctionIdx].excl + diffExcl);
        scaled[correctionIdx].vat = round2(scaled[correctionIdx].vat + diffVat);
      }

      lines = scaled
        .filter((x) => x.excl !== 0 || x.vat !== 0)
        .map((x) => ({
          description: `${typeLabelForLine} ${invoice.invoice_number} — BTW ${fmt(x.rate)}%`,
          quantity: 1,
          unit_price_excl_vat: x.excl,
          vat_rate: x.rate,
          amount_excl_vat: x.excl,
          vat_amount: x.vat,
        }));

      if (lines.length === 0) {
        lines = [{
          description: `${typeLabelForLine} ${invoice.invoice_number}`,
          quantity: 1,
          unit_price_excl_vat: 0,
          vat_rate: 21,
          amount_excl_vat: 0,
          vat_amount: 0,
        }];
      }
    }

    // Amounts above are already absolute; UBL CreditNote semantics flip the sign for credits.

    // Snelstart krijgt één regel per btw-tarief; de specificatie staat in de PDF.
    const ublXml = buildInvoiceUbl({
      invoiceNumber: invoice.invoice_number,
      issueDate: String(invoice.invoice_date),
      dueDate: invoice.due_date ?? null,
      note: invoice.description,
      orderReference: invoice.program_requests.reference_number,
      isCredit,
      supplier,
      customer: customerFromProject(invoice.program_requests),
      lines: groupLinesByVatRate(lines, `${typeLabelForLine} ${invoice.invoice_number}`),
    });
    const ublBase64 = base64FromString(ublXml);

    const customerLabel =
      invoice.program_requests.customer_company || invoice.program_requests.customer_name;
    const typeLabel = invoiceTypeLabels[invoice.invoice_type] || invoice.invoice_type;
    const amountIncl = Number(invoice.amount_incl_vat ?? (Number(invoice.amount_excl_vat) + Number(invoice.vat_amount)));

    // Minimal HTML body — keeps Snelstart from saving the message itself as a separate "e-mail.pdf".
    const htmlContent = `
      <div style="font-family: Arial, sans-serif; font-size: 13px; color: #333;">
        <p>Verkoopfactuur <strong>${invoice.invoice_number}</strong> — ${customerLabel} — ${formatCurrencyNL(amountIncl)} incl. btw.</p>
        <p>Zie bijlagen: PDF (visueel) en UBL/XML (boekhoudkundige verwerking).</p>
      </div>
    `;

    const emailSubject = `${getSubjectPrefix(origin)}Verkoopfactuur ${typeLabel}: ${customerLabel} - ${invoice.invoice_number}`;
    const refNum = invoice.program_requests?.reference_number || null;
    const replyTo = buildReplyTo(refNum);

    if (!pdfBase64) {
      console.warn(
        `[forward-bureau-invoice] No PDF attachment provided for invoice ${invoice.invoice_number}.`,
      );
    }

    const baseFilename = (pdfFilename || `Factuur-${invoice.invoice_number}.pdf`).replace(/\.pdf$/i, "");

    const attachments: Array<{ ContentType: string; Filename: string; Base64Content: string }> = [];
    if (pdfBase64) {
      attachments.push({
        ContentType: "application/pdf",
        Filename: `${baseFilename}.pdf`,
        Base64Content: pdfBase64,
      });
    }
    attachments.push({
      ContentType: "application/xml",
      Filename: `${baseFilename}.xml`,
      Base64Content: ublBase64,
    });

    const emailMessage: any = {
      From: {
        Email: "hallo@bureauvlieland.nl",
        Name: "Bureau Vlieland Admin",
      },
      To: [{ Email: getRecipientEmail(snelstartEmail, origin), Name: "Boekhouding" }],
      ...(replyTo ? { ReplyTo: replyTo } : {}),
      Subject: emailSubject,
      HTMLPart: htmlContent,
      Attachments: attachments,
    };

    if (!MAILJET_API_KEY || !MAILJET_SECRET_KEY) {
      console.error("Mailjet credentials not configured");
      return new Response(JSON.stringify({ error: "Email service not configured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    emailMessage.TrackClicks = "disabled";
    emailMessage.TrackOpens = "enabled";
    const mailjetResponse = await fetch("https://api.mailjet.com/v3.1/send", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${btoa(`${MAILJET_API_KEY}:${MAILJET_SECRET_KEY}`)}`,
      },
      body: JSON.stringify({ Messages: [emailMessage] }),
    });
    try { mailjetMessageId = extractMessageIds(await mailjetResponse.clone().text())[0] ?? null; } catch { /* body already consumed or non-JSON */ }

    if (!mailjetResponse.ok) {
      const error = await mailjetResponse.text();
      console.error("Mailjet error:", error);
      return new Response(JSON.stringify({ error: "Failed to send email" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Update status
    await supabase
      .from("bureau_invoices")
      .update({
        status: "forwarded",
        forwarded_to_accounting_at: new Date().toISOString(),
        forwarded_by: user.id,
        updated_at: new Date().toISOString(),
      })
      .eq("id", invoiceId);

    // Log email (centralized helper — validates template_name + actor)
    await logEmail({
      mailjet_message_id: mailjetMessageId ?? undefined,
      email_type: "bureau_invoice_forward",
      recipient_email: getRecipientEmail(snelstartEmail, origin),
      recipient_name: "Boekhouding",
      subject: emailSubject,
      status: "sent",
      sent_by: user.id,
      related_request_id: invoice.request_id,
      metadata: {
        template_name: "bureau_invoice_forward",
        actor: "admin → boekhouding",
        invoiceId: invoice.id,
        invoiceType: invoice.invoice_type,
        hasAttachment: Boolean(pdfBase64),
        hasUblAttachment: true,
      },
    });

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error in forward-bureau-invoice:", error);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
