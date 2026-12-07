import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/**
 * Returns a map: invoiceId → most-recent-sent-at timestamp (ISO string)
 * for emails sent of type "bureau_invoice_to_customer" linked to a request.
 */
export const useInvoiceCustomerSendStatus = (requestId: string | undefined, invoiceIds: string[]) => {
  const ids = [...invoiceIds].sort().join(",");

  return useQuery({
    queryKey: ["bureau-invoice-customer-sends", requestId, ids],
    enabled: !!requestId && invoiceIds.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("email_log")
        .select("metadata, sent_at, status")
        .eq("related_request_id", requestId!)
        .eq("email_type", "bureau_invoice_to_customer")
        // De Mailjet-webhook zet de status na verzending door naar
        // delivered/opened/clicked (en unsubscribed). Die mails zijn wél
        // verstuurd, dus niet alleen op "sent" filteren. Bounced/blocked/spam
        // blijven buiten beeld: die zijn niet bij de klant aangekomen.
        .in("status", ["sent", "delivered", "opened", "clicked", "unsubscribed"])
        .order("sent_at", { ascending: false });

      if (error) throw error;

      const map: Record<string, string> = {};
      (data || []).forEach((row) => {
        const meta = (row.metadata ?? {}) as Record<string, unknown>;
        const id = typeof meta.invoiceId === "string" ? meta.invoiceId : null;
        // Fallback: mails verstuurd voordat de factuur geregistreerd was hebben
        // geen invoiceId, alleen een factuurnummer.
        const number = typeof meta.invoiceNumber === "string" ? `number:${meta.invoiceNumber}` : null;
        if (!row.sent_at) return;
        if (id && !map[id]) map[id] = row.sent_at as string;
        if (number && !map[number]) map[number] = row.sent_at as string;
      });
      return map;
    },
    staleTime: 30_000,
  });
};
