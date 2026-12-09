// Deprecated: import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { getRecipientEmail, getSubjectPrefix, buildReplyTo, getBureauAdminEmail } from "../_shared/email-templates.ts";
import { logEmail } from "../_shared/email-logger.ts";
import { isPartnerInvoicingReleased } from "../_shared/partnerInvoicing.ts";
import {
  findItemsAlreadyInvoiced,
  findLikelyDuplicate,
  looksLikeProjectReference,
  type ItemInvoiceLink,
} from "../_shared/purchaseInvoiceDuplicateRules.ts";

import { extractMessageIds } from "../_shared/mailjet-send.ts";
import { isValidBilledTo, normalizeBilledTo } from "../_shared/invoiceBilledTo.ts";
import { parseVatRate, resolveVatRate } from "../_shared/vatRate.ts";
import { getCommissionRate } from "../_shared/commissionRates.ts";
import { loadCommissionDefaults } from "../_shared/commissionDefaultsLoader.ts";
// Bedragen in taakteksten in Nederlandse notatie (€ 1.234,50).
const formatEuroNL = (n: number) =>
  new Intl.NumberFormat("nl-NL", { style: "currency", currency: "EUR" }).format(Number.isFinite(n) ? n : 0);

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const MAILJET_API_KEY = Deno.env.get("MAILJET_API_KEY");
const MAILJET_SECRET_KEY = Deno.env.get("MAILJET_SECRET_KEY");

async function sendEmailNotification(
  to: string,
  toName: string,
  subject: string,
  htmlContent: string,
  referenceNumber?: string | null
): Promise<{ ok: boolean; messageId: string | null }> {
  if (!MAILJET_API_KEY || !MAILJET_SECRET_KEY) {
    console.error("Mailjet credentials not configured");
    return { ok: false, messageId: null };
  }

  try {
    const replyTo = buildReplyTo(referenceNumber);
    const response = await fetch("https://api.mailjet.com/v3.1/send", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${btoa(`${MAILJET_API_KEY}:${MAILJET_SECRET_KEY}`)}`,
      },
      body: JSON.stringify({
        Messages: [
          { TrackClicks: "disabled", TrackOpens: "enabled",
            From: {
              Email: "hallo@bureauvlieland.nl",
              Name: "Bureau Vlieland",
            },
            To: [{ Email: to, Name: toName }],
            ...(replyTo ? { ReplyTo: replyTo } : {}),
            Subject: subject,
            HTMLPart: htmlContent,
          },
        ],
      }),
    });
    // MessageID hier teruggeven i.p.v. naar een niet-bestaande module-scope
    // variabele schrijven (dat gooide een ReferenceError die stil werd
    // opgevangen, waardoor elke mail zonder MessageID werd gelogd).
    let messageId: string | null = null;
    try { messageId = extractMessageIds(await response.clone().text())[0] ?? null; } catch { /* non-JSON */ }

    if (!response.ok) {
      const error = await response.text();
      console.error("Mailjet error:", error);
      return { ok: false, messageId };
    }

    return { ok: true, messageId };
  } catch (error) {
    console.error("Error sending email:", error);
    return { ok: false, messageId: null };
  }
}

Deno.serve(async (req) => {
  let mailjetMessageId: string | null = null;
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const reqBody = await req.json();
    const {
      partnerToken,
      invoicedNumber,
      invoicedDate,
      notes,
      filePath,
      viaEmail,
      // Aan wie de partner factureerde: "bureau" (default) of "customer" (de
      // gast betaalde rechtstreeks; alleen commissiegrondslag).
      billedTo: billedToRaw,
      // Legacy single-item mode:
      itemId,
      invoicedAmount,
      // New collective mode (preferred):
      items, // [{ itemId, amount }]
    } = reqBody;
    const origin = reqBody.origin || req.headers.get("origin") || "";
    const isViaEmail = viaEmail === true;

    // Normalize to items[] array. Legacy single-item callers still supported.
    // Het btw-tarief komt van de client; ontbreekt het, dan geldt het tarief
    // van het onderdeel zelf (zie hieronder), nooit blind 21%.
    const itemsList: Array<{ itemId: string; amount: number; vatRate: number | null }> =
      Array.isArray(items) && items.length > 0
        ? items
            .filter((x: any) => x && x.itemId && Number(x.amount) > 0)
            .map((x: any) => ({
              itemId: String(x.itemId),
              amount: Number(x.amount),
              vatRate: parseVatRate(x.vatRate),
            }))
        : itemId && Number(invoicedAmount) > 0
          ? [{ itemId: String(itemId), amount: Number(invoicedAmount), vatRate: parseVatRate(reqBody.vatRate) }]
          : [];

    if (!partnerToken || !invoicedNumber || !invoicedDate || itemsList.length === 0) {
      return new Response(
        JSON.stringify({ error: "Missing required fields" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    if (billedToRaw !== undefined && billedToRaw !== null && !isValidBilledTo(billedToRaw)) {
      return new Response(
        JSON.stringify({ error: "Ongeldige waarde voor billedTo (bureau of customer)." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    const billedTo = normalizeBilledTo(billedToRaw);
    const customerPaid = billedTo === "customer";

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Verify partner token
    const { data: partner, error: partnerError } = await supabase
      .from("partners")
      .select("*")
      .eq("partner_token", partnerToken)
      .eq("is_active", true)
      .single();

    if (partnerError || !partner) {
      return new Response(
        JSON.stringify({ error: "Invalid partner token" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (partner.id === "bureau") {
      return new Response(
        JSON.stringify({ error: "Bureau Vlieland kan geen inkoopfactuur aan zichzelf registreren." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Ons projectnummer is nooit het factuurnummer van de partner. Laten we dat
    // toch toe, dan komt dezelfde factuur later met het echte nummer via de inbox
    // binnen en staat hij dubbel.
    if (looksLikeProjectReference(invoicedNumber)) {
      return new Response(
        JSON.stringify({
          error: "Dit is ons projectnummer, niet uw factuurnummer. Vul het nummer in dat op uw eigen factuur staat.",
          code: "invoice_number_is_project_reference",
        }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // Bestaande facturen van deze partner, voor de dubbel-controles hieronder.
    const { data: existingInvoices } = await supabase
      .from("partner_purchase_invoices")
      .select("id, invoice_number, invoice_date, amount_incl_vat, amount_excl_vat, status, request_id, item_id")
      .eq("partner_id", partner.id)
      .is("refund_pending_at", null)
      .order("created_at", { ascending: false })
      .limit(100);
    const existingRows = (existingInvoices || []) as Array<{
      id: string;
      invoice_number: string | null;
      invoice_date: string | null;
      amount_incl_vat: number | null;
      amount_excl_vat: number | null;
      status: string;
      request_id: string | null;
      item_id: string | null;
    }>;
    const duplicateResponse = (dup: (typeof existingRows)[number], reason: "number" | "amount") =>
      new Response(
        JSON.stringify({
          error: reason === "number"
            ? `Factuurnummer ${dup.invoice_number} is al geregistreerd op ${dup.invoice_date} (€${Number(dup.amount_incl_vat ?? dup.amount_excl_vat).toFixed(2)}). Neem contact op met Bureau Vlieland als dit een nieuwe factuur betreft.`
            : `Er is voor dit project al een factuur van €${Number(dup.amount_incl_vat ?? dup.amount_excl_vat).toFixed(2)} geregistreerd (nummer ${dup.invoice_number}, ${dup.invoice_date}). Waarschijnlijk is dit dezelfde factuur. Neem contact op met Bureau Vlieland als het toch een nieuwe factuur is.`,
          code: "duplicate_invoice",
          duplicate: dup,
        }),
        { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );

    // Duplicate guard 1: zelfde partner + zelfde factuurnummer (genormaliseerd).
    const byNumber = findLikelyDuplicate({ invoice_number: invoicedNumber }, existingRows);
    if (byNumber && byNumber.reason === "number") {
      return duplicateResponse(byNumber.invoice, "number");
    }


    // Fetch all items, verify they belong to this partner and share the same project
    const itemIds = itemsList.map((x) => x.itemId);
    const { data: dbItems, error: itemsError } = await supabase
      .from("program_request_items")
      .select("*, program_requests!inner(id, customer_name, customer_email, customer_company, selected_dates, invoicing_mode, reference_number, terms_accepted_at, completion_status, created_at)")
      .in("id", itemIds)
      .eq("provider_id", partner.id);

    if (itemsError || !dbItems || dbItems.length !== itemsList.length) {
      return new Response(
        JSON.stringify({ error: "One or more items not found or not assigned to this partner" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // All items must belong to the same project (1 project per verzamelfactuur).
    const requestIds = Array.from(new Set(dbItems.map((i: any) => i.request_id)));
    if (requestIds.length !== 1) {
      return new Response(
        JSON.stringify({ error: "Een verzamelfactuur mag maar één project bevatten." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    const requestId = requestIds[0];
    const project = dbItems[0].program_requests;

    // Same rule as the partner portal: customer signed the terms, or the
    // bureau released the project for invoicing.
    if (!isPartnerInvoicingReleased(project)) {
      return new Response(
        JSON.stringify({
          error: "Dit project is nog niet vrijgegeven voor facturatie: de klant heeft de voorwaarden nog niet geaccepteerd. Neem contact op met Bureau Vlieland.",
          code: "invoicing_not_released",
        }),
        { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const invoicingMode = project.invoicing_mode || "bureau_central";
    // Partnerpercentage: het profiel gaat voor; een leeg veld volgt de standaard
    // op de boekingsdatum van het onderdeel (klantakkoord, anders de aanvraag;
    // commission_defaults, fase 5). Een percentage dat al op het onderdeel
    // staat is de afspraak voor dat onderdeel en gaat voor, net als in de
    // databasetrigger sync_item_invoice_fields.
    const commissionDefaults = await loadCommissionDefaults(supabase);
    const pctForItem = (it: {
      commission_percentage?: number | string | null;
      customer_approved_at?: string | null;
      customer_accepted_at?: string | null;
    } | undefined): number => {
      const own = it?.commission_percentage;
      if (own === null || own === undefined || own === "" || Number.isNaN(Number(own))) {
        return getCommissionRate(partner, "activity", {
          defaults: commissionDefaults,
          bookingDate: it?.customer_approved_at ?? it?.customer_accepted_at ?? project.created_at ?? null,
        });
      }
      return Number(own);
    };
    const commissionPercentage = getCommissionRate(partner, "activity", {
      defaults: commissionDefaults,
      bookingDate: project.created_at ?? null,
    });

    // Build allocations + totals. VAT rate comes per item from the client
    // (derived from the building block). Without it: the item's own rate.
    // Een vast 21% maakte van een 9%-factuur (lunch) een te hoog bedrag:
    // de dialoog rekende incl→excl met 9% en deze functie telde er 21% bij.
    const infoByItem = new Map(itemsList.map((x) => [x.itemId, x]));
    let totalExcl = 0;
    let totalVat = 0;
    const allocations = dbItems.map((it: any, idx: number) => {
      const info = infoByItem.get(it.id);
      const amt = Number(info?.amount || 0);
      const rate = resolveVatRate(info?.vatRate, it.vat_rate);
      const vatAmt = +(amt * (rate / 100)).toFixed(2);
      totalExcl += amt;
      totalVat += vatAmt;
      return {
        item_id: it.id,
        amount_excl_vat: amt,
        vat_rate: rate,
        vat_amount: vatAmt,
        amount_incl_vat: +(amt + vatAmt).toFixed(2),
        sort_order: idx,
      };
    });
    totalExcl = +totalExcl.toFixed(2);
    totalVat = +totalVat.toFixed(2);
    const totalIncl = +(totalExcl + totalVat).toFixed(2);
    // Header VAT rate: use first allocation's rate if uniform, else 0 (mixed)
    const uniqueRates = Array.from(new Set(allocations.map((a) => a.vat_rate)));
    const headerVatRate = uniqueRates.length === 1 ? uniqueRates[0] : 0;
    const itemById = new Map(dbItems.map((it: any) => [it.id, it]));
    const totalCommission = +allocations
      .reduce((sum, a) => sum + (a.amount_excl_vat * pctForItem(itemById.get(a.item_id))) / 100, 0)
      .toFixed(2);

    // Duplicate guard 2: zelfde bedrag op hetzelfde project (of rond dezelfde
    // datum), onder een ander nummer. Zo is de factuur die het bureau al uit de
    // inbox verwerkte niet nog een keer via het portaal te registreren.
    const byAmount = findLikelyDuplicate(
      { invoice_number: null, invoice_date: invoicedDate, amount_incl_vat: totalIncl, request_id: requestId },
      existingRows,
    );
    if (byAmount) {
      return duplicateResponse(byAmount.invoice, "amount");
    }

    // Duplicate guard 3: een onderdeel waar al een inkoopfactuur van deze partner
    // aan hangt (direct of via een verdeling), ook als het bureau die registreerde
    // en het onderdeel daardoor nog geen factuurnummer droeg.
    const { data: existingAllocations } = existingRows.length > 0
      ? await supabase
        .from("partner_purchase_invoice_allocations")
        .select("item_id, invoice_id")
        .in("invoice_id", existingRows.map((r) => r.id))
        .in("item_id", itemIds)
      : { data: [] as Array<{ item_id: string | null; invoice_id: string }> };
    const numberById = new Map(existingRows.map((r) => [r.id, r.invoice_number]));
    const itemLinks: ItemInvoiceLink[] = [
      ...existingRows.map((r) => ({ item_id: r.item_id, invoice_id: r.id, invoice_number: r.invoice_number })),
      ...((existingAllocations || []) as Array<{ item_id: string | null; invoice_id: string }>).map((a) => ({
        item_id: a.item_id,
        invoice_id: a.invoice_id,
        invoice_number: numberById.get(a.invoice_id) ?? null,
      })),
    ];
    const alreadyInvoiced = findItemsAlreadyInvoiced(itemIds, itemLinks);
    if (alreadyInvoiced.size > 0) {
      const names = (dbItems as Array<{ id: string; block_name: string | null }>)
        .filter((it) => alreadyInvoiced.has(it.id))
        .map((it) => `"${it.block_name}" (factuur ${alreadyInvoiced.get(it.id)?.invoice_number || "zonder nummer"})`)
        .join(", ");
      return new Response(
        JSON.stringify({
          error: `Voor ${names} is al een factuur geregistreerd. Neem contact op met Bureau Vlieland als dit niet klopt.`,
          code: "item_already_invoiced",
          items: Array.from(alreadyInvoiced.keys()),
        }),
        { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const isCollective = dbItems.length > 1;
    const baseDescription = isCollective
      ? `Verzamelfactuur ${dbItems.length} onderdelen — ${project.customer_company || project.customer_name}${project.reference_number ? ` (${project.reference_number})` : ""}`
      : `${dbItems[0].block_name} — ${project.customer_company || project.customer_name}`;
    const headerDescription = isViaEmail ? `[via e-mail] ${baseDescription}` : baseDescription;
    const headerStatus = isViaEmail ? "pending_email_match" : "pending";

    // Create ONE purchase invoice header (bureau_central is the default; we always store it
    // so admin has a single source of truth, regardless of mode).
    const { data: newInvoice, error: purchaseError } = await supabase
      .from("partner_purchase_invoices")
      .insert({
        request_id: requestId,
        item_id: isCollective ? null : dbItems[0].id,
        partner_id: partner.id,
        invoice_number: invoicedNumber,
        invoice_date: invoicedDate,
        amount_excl_vat: totalExcl,
        vat_rate: headerVatRate,
        vat_amount: totalVat,
        amount_incl_vat: totalIncl,
        description: headerDescription,
        file_path: filePath || null,
        status: headerStatus,
        registered_by: "partner",
        billed_to: billedTo,
      })
      .select()
      .single();

    if (purchaseError || !newInvoice) {
      console.error("Error creating purchase invoice:", purchaseError);
      return new Response(
        JSON.stringify({ error: "Failed to register purchase invoice" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Insert allocations (always — even with one item, so the data shape is consistent)
    const allocationRows = allocations.map((a) => ({ ...a, invoice_id: newInvoice.id }));
    const { error: allocErr } = await supabase
      .from("partner_purchase_invoice_allocations")
      .insert(allocationRows);
    if (allocErr) {
      console.error("Error inserting allocations:", allocErr);
      // Non-fatal: header is created. Roll back to keep data clean.
      await supabase.from("partner_purchase_invoices").delete().eq("id", newInvoice.id);
      return new Response(
        JSON.stringify({ error: "Failed to register invoice allocations" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Update each program_request_items row with denormalized invoice metadata
    // so existing UI (admin + partner) keeps working until fully migrated.
    for (const a of allocations) {
      const itemPct = pctForItem(itemById.get(a.item_id));
      const itemCommission = +((a.amount_excl_vat * itemPct) / 100).toFixed(2);
      await supabase
        .from("program_request_items")
        .update({
          invoiced_amount: a.amount_excl_vat,
          invoiced_number: invoicedNumber,
          invoiced_date: invoicedDate,
          invoiced_file_path: filePath || null,
          commission_percentage: itemPct,
          commission_amount: itemCommission,
          commission_status: itemPct > 0 ? "pending" : "not_applicable",
          commission_notes: notes || null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", a.item_id);
    }

    // Log to history (one entry per item)
    for (const a of allocations) {
      const it = dbItems.find((i: any) => i.id === a.item_id);
      await supabase.from("program_request_history").insert({
        request_id: requestId,
        item_id: a.item_id,
        action: "purchase_invoice_registered",
        actor: "partner",
        actor_name: partner.name,
        new_value: {
          invoice_id: newInvoice.id,
          invoiced_amount: a.amount_excl_vat,
          invoiced_number: invoicedNumber,
          invoiced_date: invoicedDate,
          commission_percentage: commissionPercentage,
          collective: isCollective,
          billed_to: billedTo,
        },
        notes: customerPaid
          ? `Partner heeft factuur ${invoicedNumber} aan de gast geregistreerd voor onderdeel "${it?.block_name}" (€${a.amount_excl_vat}, door de gast betaald; alleen commissie)`
          : isCollective
          ? `Partner heeft onderdeel "${it?.block_name}" gefactureerd op verzamelfactuur ${invoicedNumber} (€${a.amount_excl_vat})`
          : `Partner heeft inkoopfactuur ${invoicedNumber} geregistreerd aan Bureau Vlieland (€${a.amount_excl_vat})`,
      });
    }

    // Commission todo (once per invoice)
    if (commissionPercentage > 0 && totalCommission > 0) {
      await supabase.from("admin_todos").insert({
        title: `Commissie factureren: ${partner.name} — ${formatEuroNL(totalCommission)}`,
        description: `Van ${partner.name} is factuur ${invoicedNumber} ontvangen (${dbItems.length} onderdeel${dbItems.length > 1 ? "en" : ""}) voor project ${project.reference_number || requestId}. Factureer de commissie van ${commissionPercentage}% via de Commissie-werklijst.`,
        priority: "normal",
        status: "todo",
        related_request_id: requestId,
        related_partner_id: partner.id,
        auto_type: "commission_pending",
        auto_entity_id: newInvoice.id,
      });
    }

    // Purchase invoice processing todo (once per invoice). Een factuur aan de
    // gast is geen kostenpost van het bureau: niets door te sturen of te betalen.
    if (invoicingMode === "bureau_central" && !customerPaid) {
      await supabase.from("admin_todos").insert({
        title: `Inkoopfactuur verwerken: ${partner.name} — ${invoicedNumber}`,
        description: `Van ${partner.name} is inkoopfactuur ${invoicedNumber} (${formatEuroNL(Number(totalExcl))} ex btw) ontvangen voor project ${project.reference_number || requestId}. Stuur de factuur door naar de boekhouding.`,
        priority: "normal",
        status: "todo",
        related_request_id: requestId,
        related_partner_id: partner.id,
        auto_type: "purchase_invoice_pending",
        auto_entity_id: newInvoice.id,
      });
    }

    // Notification email to Bureau Vlieland
    const customerName = project.customer_company || project.customer_name;
    const itemsListHtml = dbItems
      .map((it: any) => {
        const amt = infoByItem.get(it.id)?.amount || 0;
        return `<tr><td style="padding:6px 0;">${it.block_name}</td><td style="padding:6px 0;text-align:right;">€${amt.toFixed(2)}</td></tr>`;
      })
      .join("");

    const viaEmailBanner = isViaEmail
      ? `<div style="background:#fff7ed;border:1px solid #fed7aa;color:#9a3412;padding:12px 16px;border-radius:8px;margin:16px 0;font-size:14px;">
           <strong>Let op:</strong> partner heeft aangegeven dat de PDF per e-mail is verzonden naar
           <a href="mailto:invoices@reply.bureauvlieland.nl">invoices@reply.bureauvlieland.nl</a>.
           De factuur wordt automatisch gekoppeld zodra hij binnenkomt.
         </div>`
      : "";
    const customerPaidBanner = customerPaid
      ? `<div style="background:#eff6ff;border:1px solid #bfdbfe;color:#1e3a8a;padding:12px 16px;border-radius:8px;margin:16px 0;font-size:14px;">
           <strong>Aan de gast gericht:</strong> de gast heeft deze factuur rechtstreeks aan de partner betaald.
           Bureau Vlieland betaalt niets en stuurt de factuur niet door naar Snelstart; alleen de commissie wordt gefactureerd.
         </div>`
      : "";

    const bureauEmailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #1a365d;">Nieuwe ${isCollective ? "verzamelfactuur" : "factuurregistratie"}${isViaEmail ? " (via e-mail)" : ""}</h2>
        <p><strong>${partner.name}</strong> heeft een ${isCollective ? "verzamelfactuur" : "factuur"} geregistreerd voor project <strong>${project.reference_number || requestId}</strong> (${customerName}).</p>

        ${viaEmailBanner}
        ${customerPaidBanner}

        <div style="background:#f7fafc;padding:20px;border-radius:8px;margin:20px 0;">
          <h3 style="margin-top:0;color:#2d3748;">Factuurgegevens</h3>
          <table style="width:100%;border-collapse:collapse;">
            <tr><td style="padding:6px 0;color:#718096;">Factuurnummer:</td><td style="padding:6px 0;font-weight:bold;">${invoicedNumber}</td></tr>
            <tr><td style="padding:6px 0;color:#718096;">Factuurdatum:</td><td style="padding:6px 0;">${invoicedDate}</td></tr>
            <tr><td style="padding:6px 0;color:#718096;">Totaal excl. BTW:</td><td style="padding:6px 0;font-weight:bold;">€${totalExcl.toFixed(2)}</td></tr>
            ${commissionPercentage > 0 ? `<tr><td style="padding:6px 0;color:#718096;">Commissie (${commissionPercentage}%):</td><td style="padding:6px 0;font-weight:bold;color:#2b6cb0;">€${totalCommission.toFixed(2)}</td></tr>` : ""}
          </table>
        </div>

        <div style="background:#edf2f7;padding:20px;border-radius:8px;margin:20px 0;">
          <h3 style="margin-top:0;color:#2d3748;">Onderdelen op deze factuur</h3>
          <table style="width:100%;border-collapse:collapse;font-size:14px;">
            ${itemsListHtml}
            <tr><td style="padding-top:10px;border-top:1px solid #cbd5e0;font-weight:bold;">Totaal excl. BTW</td><td style="padding-top:10px;border-top:1px solid #cbd5e0;text-align:right;font-weight:bold;">€${totalExcl.toFixed(2)}</td></tr>
          </table>
        </div>

        ${notes ? `<div style="background:#fffaf0;padding:15px;border-radius:8px;margin:20px 0;"><strong>Opmerking partner:</strong><br/>${notes}</div>` : ""}

        <hr style="border:none;border-top:1px solid #e2e8f0;margin:30px 0;" />
        <p style="color:#a0aec0;font-size:12px;">Automatisch bericht van Bureau Vlieland.</p>
      </div>
    `;

    const bureauRecipient = getRecipientEmail(await getBureauAdminEmail(supabase), origin);
    const bureauSubject = `${getSubjectPrefix(origin)}${isCollective ? "Verzamelfactuur" : "Factuur"} geregistreerd${isViaEmail ? " (via e-mail)" : ""}${customerPaid ? " (aan de gast)" : ""}: ${partner.name} - ${project.reference_number || customerName}`;
    const sendResult = await sendEmailNotification(
      bureauRecipient,
      "Bureau Vlieland",
      bureauSubject,
      bureauEmailHtml,
      project.reference_number || null
    );
    const sendOk = sendResult.ok;
    mailjetMessageId = sendResult.messageId;

    await logEmail({
      mailjet_message_id: mailjetMessageId ?? undefined,
      email_type: "partner_invoice_registered_bureau",
      recipient_email: bureauRecipient,
      recipient_name: "Bureau Vlieland",
      subject: bureauSubject,
      status: sendOk ? "sent" : "failed",
      sent_by: "system",
      related_request_id: requestId,
      related_partner_id: partner.id,
      metadata: {
        template_name: "partner_invoice_registered_bureau",
        actor: "partner → bureau",
        invoicedNumber,
        invoicedAmount: totalExcl,
        commissionAmount: totalCommission,
        invoicingMode,
        collective: isCollective,
        viaEmail: isViaEmail,
        billedTo,
        itemCount: dbItems.length,
        invoiceId: newInvoice.id,
      },
    });

    return new Response(
      JSON.stringify({
        success: true,
        invoiceId: newInvoice.id,
        billedTo,
        commission: {
          percentage: commissionPercentage,
          amount: totalCommission,
        },
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error in register-partner-invoice:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
