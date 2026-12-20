import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertTriangle, Loader2, RefreshCw } from "lucide-react";
import { isResettableQuoteStatus } from "@/lib/accommodationQuoteReset";

interface QuotePartnerInfo {
  quoteId: string;
  partnerName: string;
  status: string;
}

export interface ReRequestQuotesPayload {
  quoteIds: string[];
  reason: string;
  emailSubject: string;
  emailBody: string;
}

interface ReRequestAccommodationQuotesDialogProps {
  isOpen: boolean;
  onClose: () => void;
  quotes: QuotePartnerInfo[];
  /** Reden die de partner in het portaal ziet (reset_reason). */
  defaultReason: string;
  defaultEmailSubject: string;
  defaultEmailBody: string;
  onConfirm: (payload: ReRequestQuotesPayload) => Promise<void>;
}

const STATUS_LABELS: Record<string, string> = {
  selected: "Gekozen door klant",
  submitted: "Offerte ontvangen",
  pending: "Wachtend op offerte",
};

/**
 * Offertes opnieuw uitvragen nadat de uitvraag is veranderd (kamers of
 * verzorging). De gekozen offertes gaan terug naar "wachtend", de oude versie
 * wordt bewaard en de partners krijgen een mail met de nieuwe uitvraag.
 */
export const ReRequestAccommodationQuotesDialog = ({
  isOpen, onClose, quotes, defaultReason, defaultEmailSubject, defaultEmailBody, onConfirm,
}: ReRequestAccommodationQuotesDialogProps) => {
  const activeQuotes = quotes.filter((q) => isResettableQuoteStatus(q.status));
  const [selectedQuoteIds, setSelectedQuoteIds] = useState<string[]>([]);
  const [reason, setReason] = useState(defaultReason);
  const [emailSubject, setEmailSubject] = useState(defaultEmailSubject);
  const [emailBody, setEmailBody] = useState(defaultEmailBody);
  const [editMail, setEditMail] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setSelectedQuoteIds(activeQuotes.map((q) => q.quoteId));
    setReason(defaultReason);
    setEmailSubject(defaultEmailSubject);
    setEmailBody(defaultEmailBody);
    setEditMail(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, defaultReason, defaultEmailSubject, defaultEmailBody]);

  const toggleQuote = (quoteId: string) =>
    setSelectedQuoteIds((prev) => (prev.includes(quoteId) ? prev.filter((id) => id !== quoteId) : [...prev, quoteId]));

  const hasSelected = activeQuotes.find((q) => q.status === "selected" && selectedQuoteIds.includes(q.quoteId));
  const canConfirm = selectedQuoteIds.length > 0 && reason.trim().length > 0 && emailSubject.trim().length > 0 && emailBody.trim().length > 0;

  const handleConfirm = async () => {
    if (!canConfirm) return;
    setIsSubmitting(true);
    try {
      await onConfirm({ quoteIds: selectedQuoteIds, reason: reason.trim(), emailSubject: emailSubject.trim(), emailBody: emailBody.trim() });
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && !isSubmitting && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><RefreshCw className="h-4 w-4" />Offertes opnieuw uitvragen</DialogTitle>
          <DialogDescription>
            De gekozen offertes gaan terug naar "wachtend" en de partners krijgen een mail met de nieuwe uitvraag. De oude offerte blijft bewaard in de historie.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {activeQuotes.length === 0 ? (
            <Alert className="border-amber-200 bg-amber-50">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <AlertDescription className="text-amber-800">Er zijn geen lopende offertes om opnieuw uit te vragen.</AlertDescription>
            </Alert>
          ) : (
            <div className="space-y-2">
              <Label className="text-sm font-medium">Welke partners</Label>
              <div className="space-y-1 rounded-md border p-3">
                {activeQuotes.map((q) => (
                  <label key={q.quoteId} className="flex cursor-pointer items-center gap-3 py-1">
                    <Checkbox checked={selectedQuoteIds.includes(q.quoteId)} onCheckedChange={() => toggleQuote(q.quoteId)} />
                    <span className="flex-1 text-sm font-medium">{q.partnerName}</span>
                    <span className="text-xs text-muted-foreground">{STATUS_LABELS[q.status] ?? q.status}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="rerequest-reason">Reden (ziet de partner in het portaal)</Label>
            <Input id="rerequest-reason" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={200} />
          </div>

          {editMail ? (
            <div className="space-y-2">
              <Label htmlFor="rerequest-subject">Onderwerp</Label>
              <Input id="rerequest-subject" value={emailSubject} onChange={(e) => setEmailSubject(e.target.value)} maxLength={150} />
              <Label htmlFor="rerequest-body">Mail aan de partners</Label>
              <Textarea id="rerequest-body" value={emailBody} onChange={(e) => setEmailBody(e.target.value)} rows={12} className="font-mono text-xs" />
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Mail: <span className="text-foreground">{emailSubject}</span>{" "}
              <button type="button" className="underline underline-offset-2 hover:text-foreground" onClick={() => setEditMail(true)}>aanpassen</button>
            </p>
          )}

          {hasSelected && (
            <Alert className="border-amber-200 bg-amber-50">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <AlertDescription className="text-amber-800">
                Een door de klant gekozen offerte gaat hiermee terug naar "wachtend": de klant moet na de nieuwe offerte opnieuw kiezen.
              </AlertDescription>
            </Alert>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>Annuleren</Button>
          <Button onClick={handleConfirm} disabled={!canConfirm || isSubmitting}>
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {selectedQuoteIds.length > 0 ? `${selectedQuoteIds.length} partner${selectedQuoteIds.length > 1 ? "s" : ""} opnieuw uitvragen` : "Opnieuw uitvragen"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
