import { format } from "date-fns";
import { nl } from "date-fns/locale";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Euro,
  Building2,
  Calendar,
  FileText,
  ExternalLink,
  Paperclip,
  Check,
  Clock,
} from "lucide-react";
import { useQuoteExtras } from "@/hooks/useQuoteExtras";
import {
  calculateExtraTotal,
  calculateExtrasTotal,
  EXTRA_CATEGORY_LABELS,
  EXTRA_CATEGORY_ICONS,
  type ExtraCategory,
} from "@/types/accommodationExtras";
import type { RoomConfiguration } from "@/types/accommodation";
import { BOARD_TYPES, getBoardDisplay, validateBoardSelection } from "@/types/accommodation";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { History } from "lucide-react";
import { reportError } from "@/lib/errorReporting";

interface QuoteData {
  id: string;
  accommodation_name: string;
  description: string | null;
  room_configuration: any;
  price_total: number;
  price_per_person_per_night: number | null;
  price_includes_vat: boolean | null;
  vat_rate: number | null;
  includes: any;
  conditions: string | null;
  board_type?: string | null;
  board_notes?: string | null;
  valid_until: string;
  status: string;
  submitted_at: string | null;
  selected_at: string | null;
  partner_notes: string | null;
  quote_attachment_path: string | null;
  quote_attachment_filename: string | null;
  quote_external_url: string | null;
  invoiced_amount: number | null;
  invoiced_number: string | null;
  invoiced_date: string | null;
  commission_percentage: number | null;
  commission_amount: number | null;
  commission_status: string | null;
  fb_base_excl_vat?: number | null;
  fb_base_source?: string | null;
  fb_base_note?: string | null;
  forwarded_at: string | null;
  partner?: { id: string; name: string; email: string; gallery_images?: { url: string; alt?: string }[]; about_text?: string; highlight_features?: string[] } | null;
}

interface AdminAccommodationQuoteSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  quote: QuoteData | null;
  numberOfGuests: number;
  numberOfNights: number;
}

const QUOTE_STATUS_MAP: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  pending: { label: "Wacht op reactie", variant: "secondary" },
  submitted: { label: "Offerte ontvangen", variant: "default" },
  selected: { label: "Geselecteerd", variant: "default" },
  rejected: { label: "Afgewezen", variant: "destructive" },
  declined: { label: "Afgewezen door partner", variant: "destructive" },
  cancelled: { label: "Geannuleerd", variant: "outline" },
  expired: { label: "Verlopen", variant: "destructive" },
};

/**
 * Resolves a private storage path in `accommodation-quote-attachments` to a
 * short-lived signed URL so admins can preview the partner-uploaded document.
 * Falls back to using the value as-is if it's already a full URL (legacy data).
 */
function QuoteAttachmentLink({
  path,
  filename,
}: {
  path: string;
  filename: string | null;
}) {
  const { data: href } = useQuery({
    queryKey: ["accommodation-quote-attachment-signed-url", path],
    queryFn: async () => {
      if (/^https?:\/\//i.test(path)) return path;
      const { data, error } = await supabase.storage
        .from("accommodation-quote-attachments")
        .createSignedUrl(path, 60 * 60);
      if (error) {
        reportError(error, { where: "AdminAccommodationQuoteSheet: Failed to sign attachment URL" });
        return null;
      }
      return data?.signedUrl ?? null;
    },
    staleTime: 50 * 60 * 1000,
  });

  if (!href) {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
        <Paperclip className="h-3.5 w-3.5" />
        {filename || "Bijlage"}
      </span>
    );
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline"
    >
      <Paperclip className="h-3.5 w-3.5" />
      {filename || "Bijlage"}
    </a>
  );
}


export function AdminAccommodationQuoteSheet({
  open,
  onOpenChange,
  quote,
  numberOfGuests,
  numberOfNights,
}: AdminAccommodationQuoteSheetProps) {
  const { data: extras, isLoading: extrasLoading } = useQuoteExtras(quote?.id);
  const queryClient = useQueryClient();

  // Verzorging is bewerkbaar zodat de admin bestaande offertes kan aanvullen
  // zonder de partner opnieuw te bevragen.
  const [boardType, setBoardType] = useState<string>("");
  const [boardNotes, setBoardNotes] = useState<string>("");
  const [savingBoard, setSavingBoard] = useState(false);
  // F&b-grondslag uit de partnerfactuur (fase 3): tonen, en corrigeren met reden.
  const [fbEdit, setFbEdit] = useState(false);
  const [fbValue, setFbValue] = useState("");
  const [fbNote, setFbNote] = useState("");
  const [savingFb, setSavingFb] = useState(false);

  const saveFbBase = async () => {
    if (!quote) return;
    const n = Number(fbValue.replace(",", "."));
    if (fbValue.trim() === "" || !Number.isFinite(n) || n < 0) {
      toast.error("Vul een bedrag ex btw in (0 of hoger).");
      return;
    }
    if (!fbNote.trim()) {
      toast.error("Een correctie heeft een reden nodig.");
      return;
    }
    setSavingFb(true);
    const { error } = await supabase
      .from("accommodation_quotes")
      .update({ fb_base_excl_vat: Math.round(n * 100) / 100, fb_base_source: "manual", fb_base_note: fbNote.trim() })
      .eq("id", quote.id);
    setSavingFb(false);
    if (error) {
      reportError(error, { source: "AdminAccommodationQuoteSheet.saveFbBase" });
      toast.error("F&b-grondslag niet opgeslagen", { description: error.message });
      return;
    }
    toast.success("F&b-grondslag gecorrigeerd");
    setFbEdit(false);
    await queryClient.invalidateQueries({ queryKey: ["accommodation-quotes"] });
    await queryClient.invalidateQueries({ queryKey: ["commission-worklist"] });
  };

  useEffect(() => {
    setBoardType(quote?.board_type ?? "");
    setBoardNotes(quote?.board_notes ?? "");
  }, [quote?.id, quote?.board_type, quote?.board_notes]);

  const boardDirty =
    boardType !== (quote?.board_type ?? "") || boardNotes !== (quote?.board_notes ?? "");

  const saveBoard = async () => {
    if (!quote) return;
    const validation = validateBoardSelection(boardType, boardNotes);
    if (validation) {
      toast.error(validation);
      return;
    }
    setSavingBoard(true);
    const { error } = await supabase
      .from("accommodation_quotes")
      .update({ board_type: boardType, board_notes: boardNotes.trim() || null })
      .eq("id", quote.id);
    setSavingBoard(false);
    if (error) {
      toast.error("Verzorging opslaan mislukt");
      return;
    }
    toast.success("Verzorging bijgewerkt");
    
    // Let op: invalidatie is prefix-based. De logies-detailpagina registreert
    // de offertes onder ["admin-accommodation-quotes", id], dus die key moet
    // hier expliciet mee — anders blijft de sheet bij heropenen leeg.
    queryClient.invalidateQueries({ queryKey: ["accommodation-quotes"] });
    queryClient.invalidateQueries({ queryKey: ["admin-accommodation-quotes"] });
    queryClient.invalidateQueries({ queryKey: ["admin-accommodation-request"] });
    queryClient.invalidateQueries({ queryKey: ["admin-request-detail"] });
    queryClient.invalidateQueries({ queryKey: ["werkbank-detail-todos"] });
  };

  const { data: history } = useQuery({
    queryKey: ["accommodation-quote-history", quote?.id],
    queryFn: async () => {
      if (!quote?.id) return [];
      const { data } = await supabase
        .from("accommodation_quote_history")
        .select("*")
        .eq("quote_id", quote.id)
        .order("version", { ascending: false });
      return data || [];
    },
    enabled: !!quote?.id && open,
  });

  if (!quote) return null;

  const statusConfig = QUOTE_STATUS_MAP[quote.status] || QUOTE_STATUS_MAP.pending;
  const rooms = (quote.room_configuration as RoomConfiguration[]) || [];
  const includes = (quote.includes as string[]) || [];
  const extrasTotal = extras ? calculateExtrasTotal(extras) : 0;
  const grandTotal = quote.price_total + extrasTotal;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="sm:max-w-xl w-full overflow-y-auto">
        <SheetHeader className="pb-4">
          <div className="flex items-center justify-between gap-2 pr-6">
            <SheetTitle className="text-lg">{quote.accommodation_name || "Offerte"}</SheetTitle>
            <Badge variant={statusConfig.variant}>{statusConfig.label}</Badge>
          </div>
          {quote.partner?.about_text && (
            <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{quote.partner.about_text}</p>
          )}
          {quote.partner?.gallery_images && quote.partner.gallery_images.length > 0 && (
            <div className="flex gap-2 mt-3 overflow-x-auto pb-1">
              {quote.partner.gallery_images.slice(0, 4).map((img, i) => (
                <img key={i} src={img.url} alt={img.alt || `Foto ${i + 1}`} className="h-16 w-24 rounded-md object-cover shrink-0 border" />
              ))}
            </div>
          )}
          {quote.partner?.highlight_features && quote.partner.highlight_features.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {(quote.partner.highlight_features as string[]).map((f, i) => (
                <Badge key={i} variant="outline" className="text-xs">{f}</Badge>
              ))}
            </div>
          )}
          {quote.partner && (
            <SheetDescription>{quote.partner.name} • {quote.partner.email}</SheetDescription>
          )}
        </SheetHeader>

        <div className="space-y-5 pb-6">
          {/* Price summary */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 bg-muted rounded-lg">
              <p className="text-xs text-muted-foreground">Totaalprijs</p>
              <p className="text-xl font-bold">€{grandTotal.toLocaleString()}</p>
              {extrasTotal > 0 && (
                <p className="text-xs text-muted-foreground">
                  Logies €{quote.price_total.toLocaleString()} + extras €{extrasTotal.toLocaleString()}
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                {quote.price_includes_vat ? "Incl." : "Excl."} BTW ({quote.vat_rate || 9}%)
              </p>
            </div>
            {quote.price_per_person_per_night != null && (
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-xs text-muted-foreground">Per persoon per nacht</p>
                <p className="text-xl font-bold">€{quote.price_per_person_per_night.toLocaleString("nl-NL", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                <p className="text-xs text-muted-foreground">
                  {numberOfGuests} gasten • {numberOfNights} nachten
                </p>
              </div>
            )}
          </div>

          {/* Verzorging — bewerkbaar */}
          <>
            <Separator />
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-semibold">Verzorging</h4>
                {!getBoardDisplay(quote.board_type).isKnown && (
                  <Badge variant="outline" className="text-xs">Nog niet vastgelegd</Badge>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {BOARD_TYPES.map((board) => (
                  <Badge
                    key={board.value}
                    variant={boardType === board.value ? "default" : "outline"}
                    className="cursor-pointer"
                    onClick={() => setBoardType(board.value)}
                  >
                    {boardType === board.value && <Check className="h-3 w-3 mr-1" />}
                    {board.icon} {board.label}
                  </Badge>
                ))}
              </div>
              {(boardType === "other" || boardNotes) && (
                <div className="space-y-1.5">
                  <Label className="text-xs">Toelichting</Label>
                  <Textarea
                    value={boardNotes}
                    onChange={(e) => setBoardNotes(e.target.value)}
                    rows={2}
                    maxLength={500}
                    placeholder="Bijv. 3-gangen diner op dag 2"
                  />
                </div>
              )}
              {boardDirty && (
                <Button size="sm" onClick={saveBoard} disabled={savingBoard}>
                  {savingBoard ? "Opslaan..." : "Verzorging opslaan"}
                </Button>
              )}
            </div>
          </>

          {/* Room configuration */}
          {rooms.length > 0 && (
            <>
              <Separator />
              <div>
                <h4 className="text-sm font-semibold mb-2 flex items-center gap-1.5">
                  <Building2 className="h-4 w-4" /> Kamerconfiguratie
                </h4>
                <div className="space-y-2">
                  {rooms.map((room, i) => (
                    <div key={i} className="flex items-center justify-between text-sm p-2 bg-muted/50 rounded">
                      <div>
                        <span className="font-medium">{room.count}× {room.type}</span>
                        <span className="text-muted-foreground ml-2">({room.occupancy} pers.)</span>
                      </div>
                      <span>€{room.price_per_night}/nacht</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Extras */}
          {extrasLoading ? (
            <Skeleton className="h-20 w-full" />
          ) : extras && extras.length > 0 ? (
            <>
              <Separator />
              <div>
                <h4 className="text-sm font-semibold mb-2">Extra's</h4>
                <div className="space-y-2">
                  {extras.map((extra) => {
                    const icon = extra.category
                      ? EXTRA_CATEGORY_ICONS[extra.category as ExtraCategory]
                      : "📦";
                    const catLabel = extra.category
                      ? EXTRA_CATEGORY_LABELS[extra.category as ExtraCategory]
                      : "";
                    return (
                      <div key={extra.id} className="flex items-center justify-between text-sm p-2 bg-muted/50 rounded">
                        <div>
                          <span>{icon} </span>
                          <span className="font-medium">{extra.name}</span>
                          {catLabel && (
                            <span className="text-muted-foreground ml-1 text-xs">({catLabel})</span>
                          )}
                          {extra.pricing_type === "per_person" && (
                            <span className="text-muted-foreground ml-1 text-xs">
                              {extra.quantity}× €{extra.unit_price}
                            </span>
                          )}
                        </div>
                        <span>€{calculateExtraTotal(extra).toLocaleString()}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          ) : null}

          {/* Includes */}
          {includes.length > 0 && (
            <>
              <Separator />
              <div>
                <h4 className="text-sm font-semibold mb-2">Inbegrepen</h4>
                <ul className="space-y-1">
                  {includes.map((item, i) => (
                    <li key={i} className="text-sm flex items-center gap-1.5">
                      <Check className="h-3.5 w-3.5 text-green-600 shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}

          {/* Description */}
          {quote.description && (
            <>
              <Separator />
              <div>
                <h4 className="text-sm font-semibold mb-1">Beschrijving</h4>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">{quote.description}</p>
              </div>
            </>
          )}

          {/* Conditions */}
          {quote.conditions && (
            <>
              <Separator />
              <div>
                <h4 className="text-sm font-semibold mb-1">Voorwaarden</h4>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">{quote.conditions}</p>
              </div>
            </>
          )}

          {/* Partner notes */}
          {quote.partner_notes && (
            <>
              <Separator />
              <div>
                <h4 className="text-sm font-semibold mb-1">Toelichting voor de klant</h4>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">{quote.partner_notes}</p>
              </div>
            </>
          )}

          {/* Attachments */}
          {(quote.quote_attachment_path || quote.quote_external_url) && (
            <>
              <Separator />
              <div>
                <h4 className="text-sm font-semibold mb-2">Bijlagen</h4>
                <div className="flex flex-wrap gap-2">
                  {quote.quote_external_url && (
                    <a
                      href={quote.quote_external_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Externe link
                    </a>
                  )}
                  {quote.quote_attachment_path && (
                    <QuoteAttachmentLink
                      path={quote.quote_attachment_path}
                      filename={quote.quote_attachment_filename}
                    />
                  )}
                </div>
              </div>
            </>
          )}


          {/* Validity & dates */}
          <Separator />
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <Calendar className="h-3.5 w-3.5" />
              Geldig tot: {format(new Date(quote.valid_until), "EEE d MMM yyyy", { locale: nl })}
            </div>
            {quote.submitted_at && (
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <Clock className="h-3.5 w-3.5" />
                Ontvangen: {format(new Date(quote.submitted_at), "EEE d MMM yyyy", { locale: nl })}
              </div>
            )}
            {quote.selected_at && (
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <Check className="h-3.5 w-3.5" />
                Geselecteerd: {format(new Date(quote.selected_at), "EEE d MMM yyyy", { locale: nl })}
              </div>
            )}
            {quote.forwarded_at && (
              <div className="flex items-center gap-1.5 text-green-600">
                <Check className="h-3.5 w-3.5" />
                Doorgestuurd: {format(new Date(quote.forwarded_at), "EEE d MMM yyyy", { locale: nl })}
              </div>
            )}
          </div>

          {/* Admin-only: F&b-grondslag uit de partnerfactuur (fase 3) */}
          {(quote.fb_base_excl_vat != null || fbEdit) && (
            <>
              <Separator />
              <div className="p-3 bg-muted/40 border rounded-lg space-y-2">
                <h4 className="text-sm font-semibold">F&amp;b volgens partnerfactuur (ex btw)</h4>
                {!fbEdit ? (
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <div>
                      <p className="font-medium">€{(quote.fb_base_excl_vat ?? 0).toLocaleString("nl-NL", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                      <p className="text-xs text-muted-foreground">
                        {quote.fb_base_source === "manual"
                          ? `Handmatig gecorrigeerd${quote.fb_base_note ? `: ${quote.fb_base_note}` : ""}`
                          : "Som van de f&b-regels van de toegepaste inkoopfactuur. De f&b-extra's van de offerte tellen niet meer apart mee."}
                      </p>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => { setFbValue(String(quote.fb_base_excl_vat ?? "")); setFbNote(quote.fb_base_note ?? ""); setFbEdit(true); }}>
                      Corrigeren
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm">€</span>
                      <input
                        type="number"
                        min={0}
                        step={0.01}
                        value={fbValue}
                        onChange={(e) => setFbValue(e.target.value)}
                        className="h-8 w-32 rounded-md border bg-background px-2 text-sm"
                        aria-label="F&b-grondslag ex btw"
                      />
                      <span className="text-xs text-muted-foreground">ex btw</span>
                    </div>
                    <Textarea value={fbNote} onChange={(e) => setFbNote(e.target.value)} rows={2} placeholder="Reden van de correctie (verplicht)" />
                    <div className="flex gap-2">
                      <Button size="sm" onClick={saveFbBase} disabled={savingFb}>
                        {savingFb ? "Opslaan..." : "Opslaan als handmatig"}
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setFbEdit(false)} disabled={savingFb}>
                        Annuleren
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
          {quote.fb_base_excl_vat == null && !fbEdit && (quote.invoiced_number || quote.commission_amount != null) && (
            <div className="px-1">
              <Button size="sm" variant="link" className="h-auto p-0 text-xs" onClick={() => { setFbValue(""); setFbNote(""); setFbEdit(true); }}>
                F&amp;b-grondslag handmatig vastleggen
              </Button>
            </div>
          )}

          {/* Admin-only: Commission info */}
          {(quote.commission_percentage != null || quote.commission_amount != null) && (
            <>
              <Separator />
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                <h4 className="text-sm font-semibold mb-2 flex items-center gap-1.5">
                  <Euro className="h-4 w-4" /> Commissie (admin)
                </h4>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  {quote.commission_percentage != null && (
                    <div>
                      <p className="text-muted-foreground">Percentage</p>
                      <p className="font-medium">{quote.commission_percentage}%</p>
                    </div>
                  )}
                  {quote.commission_amount != null && (
                    <div>
                      <p className="text-muted-foreground">Bedrag</p>
                      <p className="font-medium">€{quote.commission_amount.toLocaleString()}</p>
                    </div>
                  )}
                  {quote.commission_status && (
                    <div>
                      <p className="text-muted-foreground">Status</p>
                      <p className="font-medium">{quote.commission_status}</p>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {/* Admin-only: Invoice info */}
          {(quote.invoiced_amount != null || quote.invoiced_number) && (
            <>
              <Separator />
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <h4 className="text-sm font-semibold mb-2 flex items-center gap-1.5">
                  <FileText className="h-4 w-4" /> Facturatie (admin)
                </h4>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  {quote.invoiced_number && (
                    <div>
                      <p className="text-muted-foreground">Factuurnummer</p>
                      <p className="font-medium">{quote.invoiced_number}</p>
                    </div>
                  )}
                  {quote.invoiced_amount != null && (
                    <div>
                      <p className="text-muted-foreground">Bedrag</p>
                      <p className="font-medium">€{quote.invoiced_amount.toLocaleString()}</p>
                    </div>
                  )}
                  {quote.invoiced_date && (
                    <div>
                      <p className="text-muted-foreground">Datum</p>
                      <p className="font-medium">
                        {format(new Date(quote.invoiced_date), "EEE d MMM yyyy", { locale: nl })}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {/* Version history */}
          {history && history.length > 0 && (
            <>
              <Separator />
              <div className="p-3 bg-muted/50 border border-border rounded-lg">
                <h4 className="text-sm font-semibold mb-3 flex items-center gap-1.5">
                  <History className="h-4 w-4" /> Versiehistorie ({history.length})
                </h4>
                <div className="space-y-2">
                  {history.map((h: any) => (
                    <div key={h.id} className="text-sm border border-border rounded p-2 bg-background">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-medium text-muted-foreground">Versie {h.version}</span>
                        {h.submitted_at && (
                          <span className="text-xs text-muted-foreground">
                            Ingediend {format(new Date(h.submitted_at), "d MMM yyyy", { locale: nl })}
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-xs">
                        <div>
                          <span className="text-muted-foreground">Prijs: </span>
                          <span className="font-medium">€{h.price_total?.toLocaleString() || "—"}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Gasten: </span>
                          <span className="font-medium">{h.number_of_guests || "—"}</span>
                        </div>
                        <div>
                          {h.forwarded_at ? (
                            <span className="text-xs text-muted-foreground">
                              Doorgestuurd {format(new Date(h.forwarded_at), "d MMM", { locale: nl })}
                            </span>
                          ) : (
                            <span className="text-xs text-muted-foreground">Niet doorgestuurd</span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
