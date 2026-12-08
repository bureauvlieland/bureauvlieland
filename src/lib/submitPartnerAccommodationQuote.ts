/**
 * Indienen van een logiesofferte door een partner: één pad voor beide
 * partnerpagina's (/partner/logies en /partner/logies/:id).
 *
 * Naast het opslaan van de offerte hoort hier de bureau-kant bij: de edge
 * function create-quote-review-todo maakt de werkbanktaak én mailt het
 * bureau, en de dossier-tijdlijn krijgt een regel. De projectpagina sloeg
 * die stappen over, waardoor het bureau sinds juni geen melding meer kreeg
 * van nieuwe logiesoffertes.
 */
import { supabase } from "@/integrations/supabase/client";
import { reportError } from "@/lib/errorReporting";
import type { Json } from "@/integrations/supabase/types";
import type { AccommodationQuoteSubmitData } from "@/components/partner-portal/PartnerAccommodationQuoteSheet";

export interface SubmitPartnerQuoteTarget {
  quoteId: string;
  partnerId: string;
  partnerName: string;
  requestId: string;
  /** Huidige status van de logiesaanvraag (bij "accepted" gaat hij terug naar "processing"). */
  requestStatus: string | null | undefined;
  linkedProgramId: string | null | undefined;
  existingAttachmentPath: string | null | undefined;
  existingAttachmentFilename: string | null | undefined;
}

/**
 * Slaat de offerte op en meldt hem bij het bureau. Gooit bij een mislukte
 * opslag; de meldingen zelf falen nooit hard (ze worden gerapporteerd).
 */
export async function submitPartnerAccommodationQuote(
  target: SubmitPartnerQuoteTarget,
  quoteData: AccommodationQuoteSubmitData,
): Promise<void> {
  let attachmentPath = target.existingAttachmentPath ?? null;
  let attachmentFilename = target.existingAttachmentFilename ?? null;

  if (quoteData.attachmentFile) {
    const file = quoteData.attachmentFile;
    const ext = file.name.split(".").pop() || "pdf";
    const filePath = `${target.partnerId}/${target.quoteId}/${Date.now()}.${ext}`;
    const { error: uploadError } = await supabase.storage
      .from("accommodation-quote-attachments")
      .upload(filePath, file, { upsert: true });
    if (uploadError) throw uploadError;
    // Ruwe opslagpad; signed URL's worden bij het lezen gemaakt.
    attachmentPath = filePath;
    attachmentFilename = file.name;
  }

  const { error } = await supabase
    .from("accommodation_quotes")
    .update({
      accommodation_name: quoteData.accommodationName,
      description: quoteData.description,
      price_total: quoteData.priceTotal,
      price_per_person_per_night: quoteData.pricePerPersonPerNight,
      price_includes_vat: quoteData.priceIncludesVat,
      vat_rate: quoteData.vatRate,
      includes: quoteData.includes,
      conditions: quoteData.conditions,
      valid_until: quoteData.validUntil,
      partner_notes: quoteData.partnerNotes,
      room_configuration: quoteData.roomConfiguration as unknown as Json,
      images: (quoteData.images ?? []) as unknown as Json,
      board_type: quoteData.boardType || null,
      board_notes: quoteData.boardNotes || null,
      quote_external_url: quoteData.quoteExternalUrl || null,
      quote_attachment_path: attachmentPath,
      quote_attachment_filename: attachmentFilename,
      status: "submitted",
      submitted_at: new Date().toISOString(),
      // Een (herziene) offerte moet opnieuw naar de klant kunnen.
      forwarded_at: null,
      reset_reason: null,
    })
    .eq("id", target.quoteId);
  if (error) throw error;

  // Was de aanvraag al geaccepteerd (partner dient een herziene offerte in),
  // dan terug naar "processing" zodat de klant opnieuw kan kiezen.
  if (target.requestStatus === "accepted") {
    await supabase.from("accommodation_requests").update({ status: "processing" }).eq("id", target.requestId);
  }

  // Werkbanktaak + bureaumail (service role, in de edge function). Een
  // mislukking mag de indiening niet ongedaan maken, maar moet wel zichtbaar zijn.
  try {
    const { data, error: invokeError } = await supabase.functions.invoke("create-quote-review-todo", {
      body: { quoteId: target.quoteId },
    });
    const functionError = invokeError ?? ((data as { error?: string } | null)?.error ? new Error((data as { error: string }).error) : null);
    if (functionError) throw functionError;
  } catch (todoError) {
    reportError(todoError, { where: "submitPartnerAccommodationQuote: create-quote-review-todo failed" });
  }

  // Dossier-tijdlijn (activiteitenfeed van het bureau).
  if (target.linkedProgramId) {
    const { error: historyError } = await supabase.from("program_request_history").insert({
      request_id: target.linkedProgramId,
      action: "accommodation_quote_submitted",
      actor: "partner",
      actor_name: target.partnerName,
      notes: quoteData.accommodationName,
      new_value: {
        price_total: quoteData.priceTotal,
        accommodation_name: quoteData.accommodationName,
        quote_id: target.quoteId,
      },
    });
    if (historyError) {
      reportError(historyError, { where: "submitPartnerAccommodationQuote: history insert failed" });
    }
  }
}
