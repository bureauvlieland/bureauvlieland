// Edge function for partner dashboard data
import { createClient } from "npm:@supabase/supabase-js@2";
import { canPartnerInvoiceItem } from "../_shared/partnerInvoicing.ts";
import { findItemsAlreadyInvoiced, type ItemInvoiceLink } from "../_shared/purchaseInvoiceDuplicateRules.ts";
import { normalizeBilledTo } from "../_shared/invoiceBilledTo.ts";
import { isPartnerDashboardItemVisible } from "../_shared/partnerDashboardItems.ts";
import { resolveCommissionRate } from "../_shared/commissionRates.ts";
import { loadCommissionDefaults } from "../_shared/commissionDefaultsLoader.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const partnerToken = url.searchParams.get("token");

    if (!partnerToken) {
      return new Response(
        JSON.stringify({ error: "Partner token is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get partner by token
    const { data: partner, error: partnerError } = await supabase
      .from("partners")
      .select("*")
      .eq("partner_token", partnerToken)
      .eq("is_active", true)
      .single();

    if (partnerError || !partner) {
      return new Response(
        JSON.stringify({ error: "Invalid or inactive partner token" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // --- "Sinds laatste bezoek" tracking (Batch 4 #12) ---
    const previousLastSeenAt: string | null = partner.last_dashboard_seen_at ?? null;
    let changesSinceLastSeen: Array<{
      item_id: string;
      request_id: string;
      block_name: string;
      field: string;
      old_value: unknown;
      new_value: unknown;
      published_at: string;
    }> = [];
    try {
      if (previousLastSeenAt) {
        const { data: changeRows } = await supabase
          .from("program_change_log")
          .select("item_id, request_id, field, old_value, new_value, published_at, program_request_items!inner(block_name, provider_id)")
          .eq("program_request_items.provider_id", partner.id)
          .not("published_at", "is", null)
          .gt("published_at", previousLastSeenAt)
          .order("published_at", { ascending: false })
          .limit(50);
        changesSinceLastSeen = (changeRows || []).map((r: any) => ({
          item_id: r.item_id,
          request_id: r.request_id,
          block_name: r.program_request_items?.block_name ?? "",
          field: r.field,
          old_value: r.old_value,
          new_value: r.new_value,
          published_at: r.published_at,
        }));
      }
      await supabase
        .from("partners")
        .update({ last_dashboard_seen_at: new Date().toISOString() })
        .eq("id", partner.id);
    } catch (e) {
      console.error("last_seen tracking failed:", e);
    }


    // Get all items assigned to this partner (activity items)
    // Billing details are shown in the portal once invoicing is released
    // (terms accepted or bureau released, see _shared/partnerInvoicing.ts)
    // Also include invoicing_mode for UI display
    const { data: items, error: itemsError } = await supabase
      .from("program_request_items")
      .select(`
        *,
        program_requests!inner (
          id,
          customer_name,
          customer_email,
          customer_phone,
          customer_company,
          number_of_people,
          selected_dates,
          status,
          reference_number,
          cancelled_at,
          cancellation_reason,
          completed_at,
          terms_accepted_at,
          completion_status,
          invoicing_mode,
          billing_company_name,
          billing_kvk_number,
          billing_vat_number,
          billing_address_street,
          billing_address_postal,
          billing_address_city,
          billing_contact_name,
          billing_contact_email,
          billing_reference,
          guest_names,
          dietary_notes,
          guest_details_updated_at
        )
      `)
      .eq("provider_id", partner.id)
      .neq("block_type", "self_arranged")
      .order("created_at", { ascending: false });

    if (itemsError) {
      console.error("Error fetching items:", itemsError);
      return new Response(
        JSON.stringify({ error: "Failed to fetch items" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Welke onderdelen de partner ziet staat in _shared/partnerDashboardItems.ts:
    // lopende altijd, afgesloten drie maanden, geannuleerd twaalf maanden en
    // gefactureerd altijd (facturatiehistorie voor Facturatie en de jaarcijfers).
    const now = new Date();
    const cutoffDate = new Date(now);
    cutoffDate.setMonth(cutoffDate.getMonth() - 3);
    const cancelledCutoff = new Date(now);
    cancelledCutoff.setFullYear(cancelledCutoff.getFullYear() - 1);
    const activeItems = (items || []).filter((item) => isPartnerDashboardItemVisible(item, now));

    // Onderdelen waarvoor het bureau zelf al een inkoopfactuur registreerde
    // (uit de inbox of handmatig) dragen geen factuurnummer. Het portaal bood ze
    // dan opnieuw aan als "te factureren", en zo is één factuur twee keer
    // geregistreerd en uitbetaald. Neem het nummer van die factuur over, zodat
    // het onderdeel als gefactureerd telt.
    // Daarnaast: aan wie de factuur gericht was (`billed_to`), zodat het
    // portaal "Aan de gast" kan tonen bij een factuur die de gast zelf betaalde.
    const activeItemIds = activeItems.map((i) => i.id);
    const unnumberedIds = activeItems.filter((i) => !i.invoiced_number).map((i) => i.id);
    if (activeItemIds.length > 0) {
      const { data: partnerInvoices } = await supabase
        .from("partner_purchase_invoices")
        .select("id, item_id, invoice_number, invoice_date, file_path, billed_to")
        .eq("partner_id", partner.id)
        .is("refund_pending_at", null);
      const invoiceRows = (partnerInvoices || []) as Array<{
        id: string;
        item_id: string | null;
        invoice_number: string | null;
        invoice_date: string | null;
        file_path: string | null;
        billed_to: string | null;
      }>;
      if (invoiceRows.length > 0) {
        const { data: allocationRows } = await supabase
          .from("partner_purchase_invoice_allocations")
          .select("item_id, invoice_id")
          .in("invoice_id", invoiceRows.map((r) => r.id))
          .in("item_id", activeItemIds);
        const byId = new Map(invoiceRows.map((r) => [r.id, r]));
        const links: ItemInvoiceLink[] = [
          ...invoiceRows.map((r) => ({ item_id: r.item_id, invoice_id: r.id, invoice_number: r.invoice_number })),
          ...((allocationRows || []) as Array<{ item_id: string | null; invoice_id: string }>).map((a) => ({
            item_id: a.item_id,
            invoice_id: a.invoice_id,
            invoice_number: byId.get(a.invoice_id)?.invoice_number ?? null,
          })),
        ];
        const found = findItemsAlreadyInvoiced(activeItemIds, links);
        for (const item of activeItems) {
          const link = found.get(item.id);
          if (!link) continue;
          const inv = byId.get(link.invoice_id);
          item.invoiced_billed_to = normalizeBilledTo(inv?.billed_to);
          if (!unnumberedIds.includes(item.id)) continue;
          item.invoiced_number = link.invoice_number || "(geregistreerd door Bureau Vlieland)";
          item.invoiced_date = item.invoiced_date ?? inv?.invoice_date ?? null;
          item.invoiced_file_path = item.invoiced_file_path ?? inv?.file_path ?? null;
        }
      }
    }

    // Get all request IDs to fetch sibling items for conflict detection
    const requestIds = [...new Set(activeItems.map(i => i.request_id))];
    
    // Fetch all items from the same requests for conflict detection
    // This includes items from OTHER partners on the same day
    let allRequestItems: Record<string, any[]> = {};
    if (requestIds.length > 0) {
      const { data: siblingItems, error: siblingError } = await supabase
        .from("program_request_items")
        .select(`
          id,
          request_id,
          block_name,
          day_index,
          preferred_time,
          proposed_time,
          confirmed_time,
          duration,
          status,
          provider_name
        `)
        .in("request_id", requestIds)
        .not("status", "in", '("cancelled","unavailable")');
      
      if (!siblingError && siblingItems) {
        // Group by request_id for easy lookup
        for (const item of siblingItems) {
          if (!allRequestItems[item.request_id]) {
            allRequestItems[item.request_id] = [];
          }
          allRequestItems[item.request_id].push(item);
        }
      }
    }

    // Wijzigingen ná de partnerreactie (kaart: "Gewijzigd sinds uw reactie").
    // Alleen voor onderdelen die weer open staan terwijl de partner al eerder
    // reageerde: de klant (program_request_history) of het bureau
    // (program_change_log, gepubliceerd) heeft dan iets aangepast en het
    // onderdeel is teruggezet naar pending. Zonder deze lijst ziet de partner
    // alleen "reactie gevraagd" en zijn oude voorstel, en niet waarom.
    type ItemChange = { field: string; old_value: unknown; new_value: unknown; changed_at: string; actor: "customer" | "bureau" };
    const changesByItem: Record<string, ItemChange[]> = {};
    const respondedAtByItem: Record<string, string> = {};
    for (const it of activeItems as any[]) {
      if (it.status !== "pending" && it.status !== "counter_proposed") continue;
      const stamps = [it.status_updated_at, it.quoted_at].filter((s: unknown): s is string => typeof s === "string" && s.length > 0).sort();
      const respondedAt = stamps.at(-1);
      if (respondedAt) respondedAtByItem[it.id] = respondedAt;
    }
    const reopenedIds = Object.keys(respondedAtByItem);
    if (reopenedIds.length > 0) {
      const historyActionField: Record<string, string> = {
        time_changed: "time",
        day_changed: "day",
        people_changed: "people",
        notes_changed: "notes",
        dates_changed: "dates",
      };
      const reopenedRequestIds = [...new Set((activeItems as any[]).filter((i) => respondedAtByItem[i.id]).map((i) => i.request_id))];
      const earliestResponse = Object.values(respondedAtByItem).sort()[0];
      const push = (itemId: string, change: ItemChange) => {
        if (change.changed_at <= respondedAtByItem[itemId]) return;
        (changesByItem[itemId] ||= []).push(change);
      };
      try {
        const { data: historyRows } = await supabase
          .from("program_request_history")
          .select("item_id, request_id, action, actor, old_value, new_value, created_at")
          .in("request_id", reopenedRequestIds)
          .in("action", Object.keys(historyActionField))
          .gt("created_at", earliestResponse)
          .order("created_at", { ascending: false })
          .limit(200);
        for (const r of (historyRows || []) as any[]) {
          const change: ItemChange = {
            field: historyActionField[r.action],
            old_value: r.old_value,
            new_value: r.new_value,
            changed_at: r.created_at,
            actor: r.actor === "customer" ? "customer" : "bureau",
          };
          if (r.item_id) {
            if (respondedAtByItem[r.item_id]) push(r.item_id, change);
          } else if (r.action === "dates_changed") {
            // Datumwijziging van het hele programma raakt elk open onderdeel erin.
            for (const it of activeItems as any[]) {
              if (it.request_id === r.request_id && respondedAtByItem[it.id]) push(it.id, change);
            }
          }
        }
        const { data: logRows } = await supabase
          .from("program_change_log")
          .select("item_id, field, old_value, new_value, published_at")
          .in("item_id", reopenedIds)
          .in("field", ["time", "day", "people", "notes"])
          .not("published_at", "is", null)
          .gt("published_at", earliestResponse)
          .order("published_at", { ascending: false })
          .limit(200);
        for (const r of (logRows || []) as any[]) {
          push(r.item_id, { field: r.field, old_value: r.old_value, new_value: r.new_value, changed_at: r.published_at, actor: "bureau" });
        }
      } catch (e) {
        console.error("changes_since_response failed:", e);
      }
    }

    // Enrich items with building_blocks descriptions so partner sees same omschrijving as customer
    const blockIds = [...new Set(activeItems.map((i: any) => i.block_id).filter(Boolean))];
    let blockDescMap: Record<string, { short_description: string | null; description: string | null }> = {};
    if (blockIds.length > 0) {
      const { data: blocks } = await supabase
        .from("building_blocks")
        .select("id, short_description, description")
        .in("id", blockIds);
      for (const b of blocks || []) {
        blockDescMap[(b as any).id] = {
          short_description: (b as any).short_description ?? null,
          description: (b as any).description ?? null,
        };
      }
    }

    // Attach sibling items to each partner item for conflict detection
    // Also strip customer contact details for bureau_central projects
    // For "concept" items (skip_partner_notification=true & pending) — strip ALL PII;
    // partner sees only that something is in preparation.
    const itemsWithSiblings = activeItems.map(item => {
      const isConcept = !!item.skip_partner_notification && item.status === "pending";
      const isBureauCentral = item.program_requests?.invoicing_mode === "bureau_central";
      let programRequests = item.program_requests;
      if (isConcept) {
        programRequests = {
          ...programRequests,
          customer_name: "",
          customer_email: undefined,
          customer_phone: undefined,
          customer_company: null,
          billing_company_name: null,
          billing_kvk_number: null,
          billing_vat_number: null,
          billing_address_street: null,
          billing_address_postal: null,
          billing_address_city: null,
          billing_contact_name: null,
          billing_contact_email: null,
          billing_reference: null,
          guest_names: null,
          dietary_notes: null,
        };
      } else if (isBureauCentral) {
        programRequests = {
          ...programRequests,
          customer_email: undefined,
          customer_phone: undefined,
        };
      }

      return {
        ...item,
        is_concept: isConcept,
        block_short_description: blockDescMap[item.block_id]?.short_description ?? null,
        block_description: blockDescMap[item.block_id]?.description ?? null,
        program_requests: programRequests,
        sibling_items: allRequestItems[item.request_id] || [],
        changes_since_response: changesByItem[item.id] || [],
      };
    });

    // Group items by status for easy display (new status flow)
    const pendingConfirmation = itemsWithSiblings.filter((i) => i.status === "pending");
    const confirmed = itemsWithSiblings.filter((i) => i.status === "confirmed"); // Waiting for customer acceptance
    const accepted = itemsWithSiblings.filter((i) => i.status === "accepted");
    const executed = itemsWithSiblings.filter((i) => i.status === "executed");
    const invoiced = itemsWithSiblings.filter((i) => i.status === "invoiced" || i.invoiced_number !== null);
    const closed = itemsWithSiblings.filter((i) => ["unavailable", "cancelled"].includes(i.status));
    
    // Items ready for invoice: executed AND invoicing released
    // (customer accepted terms or bureau released the project)
    const readyForInvoice = itemsWithSiblings.filter(
      (i) => i.status === "executed" && canPartnerInvoiceItem(i, i.program_requests)
    );

    // Fetch accommodation quotes if partner offers accommodation
    let accommodationQuotes: any[] = [];
    let accommodationSummary = {
      pending: 0,
      submitted: 0,
      selected: 0,
      closed: 0,
      total: 0,
    };

    const partnerType = partner.partner_type || "activity_provider";
    const isAccommodationPartner = partnerType === "accommodation" || partnerType === "both";

    if (isAccommodationPartner) {
      const { data: quotes, error: quotesError } = await supabase
        .from("accommodation_quotes")
        .select(`
          *,
          accommodation_requests!inner (
            id,
            customer_name,
            customer_email,
            customer_phone,
            customer_company,
            arrival_date,
            departure_date,
            number_of_guests,
            accommodation_type,
            room_count,
            room_types,
            location_preference,
            budget_range,
            special_requests,
            status,
            created_at,
            reference_number,
            linked_program_id,
            room_assignment
          )
        `)
        .eq("partner_id", partner.id)
        .order("created_at", { ascending: false });

      if (!quotesError && quotes) {
        // Active quotes always shown; cancelled/closed blijven 12 maanden zichtbaar
        // voor archief/zoeken in de partnerportal.
        const activeQuoteStatuses = ["pending", "submitted", "selected"];
        accommodationQuotes = quotes.filter((q) => {
          const reqCancelled = q.accommodation_requests?.status === "cancelled";
          const quoteCancelled = ["cancelled", "rejected", "declined"].includes(q.status);
          if (reqCancelled || quoteCancelled) {
            return new Date(q.updated_at) > cancelledCutoff;
          }
          if (activeQuoteStatuses.includes(q.status)) return true;
          return new Date(q.updated_at) > cutoffDate;
        });

        // Resolve invoicing mode from linked program and redact customer contact for bureau_central
        const linkedProgramIds = [
          ...new Set(
            accommodationQuotes
              .map((q) => q.accommodation_requests?.linked_program_id)
              .filter((id): id is string => Boolean(id))
          ),
        ];

        const invoicingModeByProgramId = new Map<string, string>();
        // Logies dat het bureau van zijn factuur haalde: de accommodatie rekent
        // rechtstreeks met de gast af, dus de factuurkeuze staat vooraf op "aan de gast".
        const accommodationDirectByProgramId = new Set<string>();
        // Gastenlijst en dieetwensen vult de klant op het programma in; de
        // logiespartner moet ze ook zien (voorheen zag hij alleen special_requests).
        const guestInfoByProgramId = new Map<string, { guest_names: string | null; dietary_notes: string | null }>();

        if (linkedProgramIds.length > 0) {
          const { data: programModes } = await supabase
            .from("program_requests")
            .select("id, invoicing_mode, guest_names, dietary_notes, excluded_fees")
            .in("id", linkedProgramIds);

          (programModes || []).forEach((program) => {
            if (program?.id && program?.invoicing_mode) {
              invoicingModeByProgramId.set(program.id, program.invoicing_mode);
            }
            if (program?.id && Array.isArray(program.excluded_fees) && program.excluded_fees.includes("accommodation")) {
              accommodationDirectByProgramId.add(program.id);
            }
            if (program?.id) {
              guestInfoByProgramId.set(program.id, {
                guest_names: program.guest_names ?? null,
                dietary_notes: program.dietary_notes ?? null,
              });
            }
          });
        }

        accommodationQuotes = accommodationQuotes.map((quote) => {
          const linkedProgramId = quote.accommodation_requests?.linked_program_id;
          const invoicingMode = linkedProgramId ? invoicingModeByProgramId.get(linkedProgramId) ?? null : null;
          const isBureauCentral = invoicingMode === "bureau_central";

          const guestInfo = linkedProgramId ? guestInfoByProgramId.get(linkedProgramId) : undefined;

          return {
            ...quote,
            accommodation_requests: {
              ...quote.accommodation_requests,
              invoicing_mode: invoicingMode,
              accommodation_billed_directly: !!linkedProgramId && accommodationDirectByProgramId.has(linkedProgramId),
              program_guest_names: guestInfo?.guest_names ?? null,
              program_dietary_notes: guestInfo?.dietary_notes ?? null,
              ...(isBureauCentral
                ? {
                    customer_email: undefined,
                    customer_phone: undefined,
                  }
                : {}),
            },
          };
        });

        accommodationSummary = {
          pending: accommodationQuotes.filter((q) => q.status === "pending").length,
          submitted: accommodationQuotes.filter((q) => q.status === "submitted").length,
          selected: accommodationQuotes.filter((q) => q.status === "selected").length,
          closed: accommodationQuotes.filter((q) => 
            ["rejected", "expired"].includes(q.status)
          ).length,
          total: accommodationQuotes.length,
        };
      }
    }

    // Facturen en inboxmails van deze partner, voor de status per project op
    // "Nog te factureren" (plan-inkoopfacturen-via-inbox.md, §3.1): de
    // partner mailt de pdf en ziet hier of hij is ontvangen, verwerkt en
    // betaald. Mails tellen op afzendadres (partner- of contactadres); het
    // project herkennen we aan ons referentienummer in onderwerp, tekst of
    // scan. Alleen het laatste half jaar.
    const sinceIso = new Date(now.getTime() - 183 * 24 * 60 * 60 * 1000).toISOString();
    let purchaseInvoices: Array<{
      id: string;
      request_ids: string[];
      invoice_number: string | null;
      invoice_date: string | null;
      amount_incl_vat: number | null;
      status: string;
      paid_at: string | null;
      created_at: string;
    }> = [];
    let invoiceMails: Array<{
      id: string;
      received_at: string;
      status: string;
      scan_status: string | null;
      reference_numbers: string[];
      processed_invoice_id: string | null;
    }> = [];
    try {
      const { data: invRows } = await supabase
        .from("partner_purchase_invoices")
        .select("id, request_id, invoice_number, invoice_date, amount_incl_vat, status, paid_at, created_at")
        .eq("partner_id", partner.id)
        .is("refund_pending_at", null)
        .gte("created_at", sinceIso);
      const invList = (invRows ?? []) as Array<{ id: string; request_id: string | null; invoice_number: string | null; invoice_date: string | null; amount_incl_vat: number | null; status: string; paid_at: string | null; created_at: string }>;
      const lineRequestIds = new Map<string, Set<string>>();
      if (invList.length > 0) {
        const { data: lineRows } = await supabase
          .from("purchase_invoice_lines")
          .select("invoice_id, request_id")
          .in("invoice_id", invList.map((r) => r.id))
          .not("request_id", "is", null);
        for (const l of (lineRows ?? []) as Array<{ invoice_id: string; request_id: string }>) {
          const set = lineRequestIds.get(l.invoice_id) ?? new Set<string>();
          set.add(l.request_id);
          lineRequestIds.set(l.invoice_id, set);
        }
      }
      purchaseInvoices = invList.map((r) => {
        const ids = lineRequestIds.get(r.id) ?? new Set<string>();
        if (r.request_id) ids.add(r.request_id);
        return {
          id: r.id,
          request_ids: [...ids],
          invoice_number: r.invoice_number,
          invoice_date: r.invoice_date,
          amount_incl_vat: r.amount_incl_vat == null ? null : Number(r.amount_incl_vat),
          status: r.status,
          paid_at: r.paid_at,
          created_at: r.created_at,
        };
      });

      const senderEmails = [partner.email, partner.contact_email]
        .map((e: string | null) => (e ?? "").trim().toLowerCase())
        .filter(Boolean);
      if (senderEmails.length > 0) {
        const { data: mailRows } = await supabase
          .from("purchase_invoice_inbox")
          .select("id, created_at, from_email, subject, body_text, scan_result, scan_status, status, processed_invoice_id")
          .gte("created_at", sinceIso)
          .order("created_at", { ascending: false })
          .limit(200);
        const refPattern = /\bBV-\d{4}-\d{4}\b/gi;
        invoiceMails = ((mailRows ?? []) as Array<{ id: string; created_at: string; from_email: string | null; subject: string | null; body_text: string | null; scan_result: unknown; scan_status: string | null; status: string; processed_invoice_id: string | null }>)
          .filter((m) => senderEmails.includes((m.from_email ?? "").trim().toLowerCase()))
          .map((m) => {
            const haystack = [m.subject ?? "", m.body_text ?? "", m.scan_result ? JSON.stringify(m.scan_result) : ""].join("\n");
            const refs = [...new Set((haystack.match(refPattern) ?? []).map((r) => r.toUpperCase()))];
            return {
              id: m.id,
              received_at: m.created_at,
              status: m.status,
              scan_status: m.scan_status,
              reference_numbers: refs,
              processed_invoice_id: m.processed_invoice_id,
            };
          });
      }
    } catch (e) {
      console.error("invoice status lookup failed:", e);
    }

    // Open commissiefacturen van het bureau aan deze partner (verstuurd of
    // doorgestuurd, nog niet betaald). Partners kunnen commission_invoices
    // niet zelf lezen; dit is de bron voor "commissie open" op het dashboard.
    const { data: openCommissionRows } = await supabase
      .from("commission_invoices")
      .select("id, amount_incl_vat, status")
      .eq("partner_id", partner.id)
      .in("status", ["sent", "forwarded"]);
    const openCommissionInvoices = {
      count: (openCommissionRows ?? []).length,
      amountInclVat: (openCommissionRows ?? []).reduce(
        (sum, row) => sum + (Number(row.amount_incl_vat) || 0),
        0,
      ),
    };

    const commissionDefaults = await loadCommissionDefaults(supabase);
    const activityRate = resolveCommissionRate(partner, "activity", { defaults: commissionDefaults });
    const lodgingRate = resolveCommissionRate(partner, "lodging", { defaults: commissionDefaults });

    return new Response(
      JSON.stringify({
        partner: {
          id: partner.id,
          name: partner.name,
          email: partner.email,
          partner_token: partner.partner_token,
          // Effectieve percentages (vandaag): eigen profiel, anders de
          // standaard uit commission_defaults (fase 5). De bron staat erbij
          // zodat het portaal "standaard" kan tonen.
          commission_percentage: activityRate.rate,
          accommodation_commission_percentage: lodgingRate.rate,
          commission_rate_source: activityRate.source,
          accommodation_commission_rate_source: lodgingRate.source,
          partner_type: partnerType,
          accommodation_description: partner.accommodation_description,
        },
        items: itemsWithSiblings,
        summary: {
          pending: pendingConfirmation.length,
          confirmed: confirmed.length,
          accepted: accepted.length,
          executed: executed.length,
          closed: closed.length,
          readyForInvoice: readyForInvoice.length,
          invoiced: invoiced.length,
          total: activeItems.length,
        },
        accommodationQuotes,
        accommodationSummary,
        openCommissionInvoices,
        purchaseInvoices,
        invoiceMails,
        previousLastSeenAt,
        changesSinceLastSeen,
      }),

      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error in get-partner-dashboard:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
