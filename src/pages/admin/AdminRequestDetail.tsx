import { useState, useEffect, useMemo } from "react";
import { cn } from "@/lib/utils";
import { BILLING_ROUTE_LABELS, PARTNER_HANDLING_LABELS, billingRouteOf, partnerHandlingOf } from "@/lib/itemHandling";
import { useParams, useNavigate, Link, useSearchParams } from "react-router-dom";
import { Helmet } from "react-helmet";
import { format } from "date-fns";
import { nl } from "date-fns/locale";
import { supabase } from "@/integrations/supabase/client";
import {
  describeQuoteValidity,
  firstProgramDate,
  isQuoteExpired as isQuoteExpiredCheck,
  isQuoteValidUntilDateDisabled,
  suggestQuoteValidUntil,
} from "@/lib/quoteValidity";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { SnoozeProjectButton } from "@/components/admin/SnoozeProjectButton";
import { PartnerCancellationNotifyDialog } from "@/components/admin/PartnerCancellationNotifyDialog";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import {
  ArrowLeft,
  User,
  Mail,
  Phone,
  Building2,
  Calendar,
  Users,
  ExternalLink,
  Hotel,
  Clock,
  History,
  FileText,
  Receipt,
  AlertCircle,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Ban,
  Sparkles,
  Plus,
  Send,
  Pencil,
  Layers,
  Save,
  Euro,
  Trash2,
  CalendarPlus,
  Check,
  ShieldCheck,
  MoreHorizontal,
  ChevronRight,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { logAdminActivity, AdminActions, EntityTypes } from "@/lib/adminLogger";
import { ensureSendItemsTodo } from "@/lib/sendItemsTodo";
import { GuestDetailsDisplay } from "@/components/shared/GuestDetailsDisplay";
import { ProjectDocumentsPanel } from "@/components/shared/ProjectDocumentsPanel";
import { AdminGuestDetailsDialog } from "@/components/admin/AdminGuestDetailsDialog";
import { 
  itemStatusConfig, 
  type ItemStatus, 
  type ProgramType,
  type QuoteStatus,
  type ItemQuoteStatus,
} from "@/types/programRequest";
import { describeGroupSituation } from "@/types/programRequest";
import { getItemSendPhase, getItemSendCounts } from "@/lib/projectWorkflow";

import { FinancialOverviewCard } from "@/components/admin/FinancialOverviewCard";
import { AdminPostChargesSection } from "@/components/admin/AdminPostChargesSection";
import { RegisterBureauInvoiceDialog } from "@/components/admin/RegisterBureauInvoiceDialog";

import { RequestCompletionStatus } from "@/components/admin/RequestCompletionStatus";
import { OverrideItemStatusButton } from "@/components/admin/OverrideItemStatusButton";
import { CompletionActions } from "@/components/admin/CompletionActions";
import { AdminPartnerConflictBanner } from "@/components/admin/AdminPartnerConflictBanner";
import { AdminQuoteStatusBadge } from "@/components/admin/AdminQuoteStatusBadge";
import { AdminItemQuoteStatusSelect } from "@/components/admin/AdminItemQuoteStatusSelect";
import { AdminQuotePriceEditor } from "@/components/admin/AdminQuotePriceEditor";
import { useItemVatRates } from "@/hooks/useItemVatRates";
import { AdminSendQuoteDialog } from "@/components/admin/AdminSendQuoteDialog";
import { AdminAddActivitySheet } from "@/components/admin/AdminAddActivitySheet";
import { AdminEditActivitySheet } from "@/components/admin/AdminEditActivitySheet";
import { syncInvoiceSpecTotals, useProjectInvoiceSpec, useSyncInvoiceSpecTotal, type SpecRequestRow } from "@/hooks/useProjectInvoiceSpec";
import { scaleVatGroups, type SpecAccommodationInput } from "@/lib/projectInvoiceSpec";
import type { BureauInvoice } from "@/types/bureauInvoice";
import type { CompletionStatus } from "@/types/bureauInvoice";
import { ProjectCommunicationsCard } from "@/components/admin/ProjectCommunicationsCard";
import { PartnerNotificationsCard } from "@/components/admin/PartnerNotificationsCard";
import { SendProjectEmailSheet } from "@/components/admin/SendProjectEmailSheet";

import { PurchaseInvoicesCard } from "@/components/admin/PurchaseInvoicesCard";
import { ProjectProfitSummary } from "@/components/admin/ProjectProfitSummary";
import { usePurchaseInvoicesByRequest } from "@/hooks/usePurchaseInvoices";
import { getItemLineTotal as centralGetItemLineTotal, getDisplayLineTotal, hasOpenAdminPriceChange, isPerPersonItem, isPerDayItem, getEffectivePeople, getNumberOfDays } from "@/lib/portalPricing";
import { deriveItemDisplayStatus } from "@/lib/itemStatus";
import { ItemDisplayStatusBadge } from "@/components/shared/ItemDisplayStatusBadge";
import { MicroPill } from "@/components/shared/MicroPill";
import { ItemEmailLogPopover } from "@/components/admin/ItemEmailLogPopover";
// Bureau-managed item-check via gedeelde helper (provider_id ∈ BUREAU_PROVIDER_IDS).
// Eén bron van waarheid samen met supabase/functions/_shared/bureau-item.ts.
import { isBureauItem } from "@/lib/bureauItem";
import {
  isCancelledItem,
  sortByEffectiveTime,
  pendingChangeKind,
  pendingChangeChipLabel,
} from "@/lib/pendingItemChanges";

import { itemWasSentToPartner } from "@/lib/partnerWasApproached";

import { ApplyTemplateDialog } from "@/components/admin/ApplyTemplateDialog";
import { SaveAsTemplateDialog } from "@/components/admin/SaveAsTemplateDialog";
import { AdminAiProgramDialog } from "@/components/admin/AdminAiProgramDialog";
import { CopyFromProgramDialog } from "@/components/admin/CopyFromProgramDialog";
import { SyncBuildingBlocksDialog } from "@/components/admin/SyncBuildingBlocksDialog";
import { AdminAddCostSheet } from "@/components/admin/AdminAddCostSheet";
import { ProformaWorksheetCard } from "@/components/admin/proforma/ProformaWorksheetCard";
import { useProforma } from "@/hooks/useProforma";
import { proformaToStoredLines, totalsFromProformaLines } from "@/lib/proforma";
import { AdminAddCustomItemSheet } from "@/components/admin/AdminAddCustomItemSheet";
import { AdminCreateAccommodationSheet } from "@/components/admin/AdminCreateAccommodationSheet";
import { EditProjectDetailsDialog } from "@/components/admin/EditProjectDetailsDialog";
import { NotifyDateChangeDialog } from "@/components/admin/NotifyDateChangeDialog";
import { NotifyHeadcountChangeDialog } from "@/components/admin/NotifyHeadcountChangeDialog";
import { downloadAllEvents } from "@/lib/calendarExport";
import { useQuoteExtras } from "@/hooks/useQuoteExtras";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Copy, RefreshCw, CalendarIcon, AlertTriangle, Info, Eye, BellRing, MessageSquare, MessageCircle, Undo2, RotateCcw, Heart } from "lucide-react";
import { WeddingReferralDialog } from "@/components/admin/WeddingReferralDialog";
import { ReopenRequestDialog } from "@/components/admin/ReopenRequestDialog";
import { SendWhatsAppDialog } from "@/components/admin/SendWhatsAppDialog";
import { SendParticipantsBroadcastDialog } from "@/components/admin/SendParticipantsBroadcastDialog";
import { ProjectChatSheet } from "@/components/admin/ProjectChatSheet";

const LegendPill = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <span className={cn("inline-flex items-center whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-medium leading-tight", className)}>
    {children}
  </span>
);
import { Calendar as CalendarPicker } from "@/components/ui/calendar";
import { TicketBookingInline } from "@/components/admin/tickets/TicketBookingInline";
import { BureauExecutionInline } from "@/components/admin/bureau-execution/BureauExecutionInline";
import { isTicketItem } from "@/lib/ticketItems";
import { isBureauExecutionItem } from "@/lib/bureauExecutionItems";

import { PublishChangesDialog } from "@/components/admin/PublishChangesDialog";


interface ProgramRequest {
  id: string;
  reference_number: string | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  customer_company: string | null;
  number_of_people: number;
  selected_dates: string[];
  general_notes: string | null;
  group_situation?: "vanaf_wal" | "op_vlieland" | null;
  crossing_choice?: "doeksen" | "watertaxi" | "regina" | "eigen" | null;
  bike_choice?: "standaard" | "ebike" | "eigen" | "geen" | null;
  start_location?: string | null;
  arrival_time?: string | null;
  departure_time?: string | null;
  status: string;
  completion_status: CompletionStatus | null;
  terms_accepted_at: string | null;
  created_at: string;
  updated_at: string;
  expires_at: string;
  customer_token: string;
  cancelled_at: string | null;
  cancellation_reason: string | null;
  linked_accommodation_id: string | null;
  // Quote mode fields
  origin?: string | null;
  quote_status: QuoteStatus | null;
  quote_valid_until: string | null;
  quote_sent_at: string | null;
  quote_personal_message: string | null;
  // Program description
  program_description: string | null;
  // Invoicing mode
  invoicing_mode: 'bureau_central';
  // Publish flow
  program_published_at: string | null;
  // Billing fields
  billing_company_name: string | null;
  // Aftersales
  aftersales_sent_at: string | null;
  // Snooze
  snoozed_until: string | null;
  snoozed_reason: string | null;
  snoozed_at: string | null;
  // Catering-only fields (origin = catering_only)
  catering_location_text?: string | null;
  catering_start_time?: string | null;
  has_horeca_on_site?: boolean | null;
}

interface LinkedAccommodation {
  id: string;
  customer_name: string;
  status: string;
  arrival_date: string;
  departure_date: string;
  number_of_guests: number;
}

interface ProgramRequestItem {
  id: string;
  block_id: string | null;
  block_name: string;
  block_category: string;
  block_type: string;
  provider_name: string;
  provider_id: string;
  provider_email: string | null;
  day_index: number;
  preferred_time: string | null;
  customer_notes: string | null;
  status: ItemStatus;
  status_note: string | null;
  quoted_price: number | null;
  invoiced_amount: number | null;
  invoiced_number: string | null;
  commission_status: string | null;
  // Quote mode fields
  item_quote_status: ItemQuoteStatus | null;
  admin_price_override: number | null;
  admin_price_notes: string | null;
  // Price type
  price_type: string | null;
  // Partner notification flag
  skip_partner_notification: boolean | null;
  // Customer approval
  customer_approved_at: string | null;
  customer_accepted_at: string | null;
  // Per-item participant override
  override_people: number | null;
  // Calendar export fields
  confirmed_time: string | null;
  proposed_time: string | null;
  duration: string | null;
  // Location (optional, used by edit sheet)
  location_lat?: number | null;
  location_lng?: number | null;
  location_address?: string | null;
  // Ticket booking (ferries / bike rental)
  booking_reference?: string | null;
  booking_document_path?: string | null;
  booking_group_id?: string | null;
  // Pending changes (admin-edits die nog niet gepubliceerd zijn)
  pending_preferred_time?: string | null;
  pending_day_index?: number | null;
  pending_customer_notes?: string | null;
  pending_override_people?: number | null;
  pending_marked_for_removal?: boolean | null;
  pending_added?: boolean | null;
  pending_changed_at?: string | null;
  pending_block_name?: string | null;
  pending_admin_price_override?: number | null;
  pending_price_type?: string | null;
  pending_admin_price_notes?: string | null;
  pending_location_lat?: number | null;
  pending_location_lng?: number | null;
  pending_location_address?: string | null;
  pending_provider_id?: string | null;
  pending_provider_name?: string | null;
  pending_provider_email?: string | null;
  pending_block_type?: string | null;
  partner_instructions?: string | null;
  pending_partner_instructions?: string | null;
  bureau_guide_name?: string | null;
  bureau_guide_contact?: string | null;
  bureau_arranged_at?: string | null;
  bureau_arranged_notes?: string | null;
  is_custom_quote?: boolean | null;
  custom_briefing?: string | null;
  partner_dismissed_at?: string | null;
  partner_dismissed_reason?: string | null;
  partner_handling?: string | null;
  billing_route?: string | null;
}


interface HistoryEntry {
  id: string;
  action: string;
  actor: string;
  actor_name: string | null;
  notes: string | null;
  old_value: Record<string, unknown> | null;
  new_value: Record<string, unknown> | null;
  created_at: string;
}

const statusIcons: Record<string, React.ReactNode> = {
  pending: <Clock className="h-4 w-4" />,
  confirmed: <CheckCircle2 className="h-4 w-4" />,
  unavailable: <XCircle className="h-4 w-4" />,
  alternative: <HelpCircle className="h-4 w-4" />,
  cancelled: <Ban className="h-4 w-4" />,
};

/** Vaste lege verwijzing, zodat de specificatie zonder klantregels niet elke render opnieuw rekent. */
const EMPTY_LINES_BY_ITEM: Record<string, never> = {};

const AdminRequestDetail = () => {
  const { id = "" } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [request, setRequest] = useState<ProgramRequest | null>(null);
  const [items, setItems] = useState<ProgramRequestItem[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [bureauInvoices, setBureauInvoices] = useState<BureauInvoice[]>([]);
  const [linkedAccommodation, setLinkedAccommodation] = useState<LinkedAccommodation | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [whatsappOpen, setWhatsappOpen] = useState(false);
  const [participantsBroadcastOpen, setParticipantsBroadcastOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [weddingReferralOpen, setWeddingReferralOpen] = useState(false);
  const [cancelNotifyOpen, setCancelNotifyOpen] = useState(false);
  const [cancelNotifyActivity, setCancelNotifyActivity] = useState<
    import("@/components/admin/PartnerCancellationNotifyDialog").ActivityPartner[]
  >([]);
  const [cancelNotifyAccommodation, setCancelNotifyAccommodation] = useState<
    import("@/components/admin/PartnerCancellationNotifyDialog").AccommodationPartner[]
  >([]);
  const [isLoadingRetroCancel, setIsLoadingRetroCancel] = useState(false);
  const [reopenDialogOpen, setReopenDialogOpen] = useState(false);

  const [invoiceDialogOpen, setInvoiceDialogOpen] = useState(false);
  
  const [addActivityOpen, setAddActivityOpen] = useState(false);
  const [addCustomItemOpen, setAddCustomItemOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ProgramRequestItem | null>(null);
  const [applyTemplateOpen, setApplyTemplateOpen] = useState(false);
  const [copyFromProgramOpen, setCopyFromProgramOpen] = useState(false);
  const [saveAsTemplateOpen, setSaveAsTemplateOpen] = useState(false);
  const [addCostOpen, setAddCostOpen] = useState(false);
  const [editingCost, setEditingCost] = useState<any | null>(null);
  const [syncBlocksOpen, setSyncBlocksOpen] = useState(false);
  const [createAccommodationOpen, setCreateAccommodationOpen] = useState(false);
  const [statusEmailOpen, setStatusEmailOpen] = useState(false);
  const [highlightStatusEmail, setHighlightStatusEmail] = useState(false);
  const [publishDialogOpen, setPublishDialogOpen] = useState(false);
  const [showCancelledItems, setShowCancelledItems] = useState(false);

  const [activeTab, setActiveTab] = useState<string>(() => searchParams.get("tab") || "activiteiten");

  // Keep activeTab in sync with ?tab=
  useEffect(() => {
    const t = searchParams.get("tab");
    if (t && t !== activeTab) setActiveTab(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const handleTabChange = (v: string) => {
    setActiveTab(v);
    const next = new URLSearchParams(searchParams);
    if (v === "activiteiten") next.delete("tab");
    else next.set("tab", v);
    setSearchParams(next, { replace: true });
  };


  const pendingItems = items.filter(
    (i) =>
      i.pending_changed_at != null ||
      i.pending_marked_for_removal === true ||
      i.pending_added === true ||
      i.pending_preferred_time != null ||
      i.pending_day_index != null ||
      i.pending_customer_notes != null ||
      i.pending_override_people != null ||
      i.pending_block_name != null ||
      i.pending_admin_price_override != null ||
      i.pending_price_type != null ||
      i.pending_admin_price_notes != null ||
      i.pending_location_lat != null ||
      i.pending_location_lng != null ||
      i.pending_location_address != null ||
      i.pending_provider_id != null ||
      i.pending_provider_name != null ||
      i.pending_provider_email != null ||
      i.pending_block_type != null,
  );

  const discardPendingChanges = async () => {
    if (!id) return;
    if (!confirm(`Alle ${pendingItems.length} ongepubliceerde wijziging(en) verwerpen?`)) return;
    // Hard-delete pending_added rows
    const addedIds = pendingItems.filter((i) => i.pending_added).map((i) => i.id);
    if (addedIds.length > 0) {
      await supabase.from("program_request_items").delete().in("id", addedIds);
    }
    const resetIds = pendingItems.filter((i) => !i.pending_added).map((i) => i.id);
    if (resetIds.length > 0) {
      await supabase
        .from("program_request_items")
        .update({
          pending_preferred_time: null,
          pending_day_index: null,
          pending_customer_notes: null,
          pending_override_people: null,
          pending_marked_for_removal: false,
          pending_changed_at: null,
          pending_block_name: null,
          pending_admin_price_override: null,
          pending_price_type: null,
          pending_admin_price_notes: null,
          pending_location_lat: null,
          pending_location_lng: null,
          pending_location_address: null,
          pending_provider_id: null,
          pending_provider_name: null,
          pending_provider_email: null,
          pending_block_type: null,
        })
        .in("id", resetIds);
    }
    toast.success("Wijzigingen verworpen");
    fetchRequestData({ silent: true });
  };


  // Auto-open status-mail sheet when navigated from a todo with ?action=status-email
  useEffect(() => {
    if (searchParams.get("action") === "status-email") {
      setActiveTab("communicatie");
      setStatusEmailOpen(true);
      setHighlightStatusEmail(true);

      // Clear the param so refresh doesn't reopen the sheet
      const next = new URLSearchParams(searchParams);
      next.delete("action");
      setSearchParams(next, { replace: true });
      // Stop highlighting after a few seconds
      const t = setTimeout(() => setHighlightStatusEmail(false), 4000);
      return () => clearTimeout(t);
    }
  }, [searchParams, setSearchParams]);

  const [isSendingAftersales, setIsSendingAftersales] = useState(false);

  const handleSendAftersales = async (force = false) => {
    if (!request) return;
    if (request.aftersales_sent_at && !force) {
      const ok = window.confirm(
        `De aftersales-mail is al verstuurd op ${new Date(request.aftersales_sent_at).toLocaleString("nl-NL")}. Nogmaals versturen?`,
      );
      if (!ok) return;
      force = true;
    } else if (!force) {
      const ok = window.confirm(
        `Aftersales-mail versturen naar ${request.customer_email} met de vraag om een review op Google en bureauvlieland.nl?`,
      );
      if (!ok) return;
    }
    setIsSendingAftersales(true);
    try {
      const { data, error } = await supabase.functions.invoke("send-customer-aftersales", {
        body: { request_id: request.id, force, origin: window.location.origin },
      });
      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);
      toast.success("Aftersales-mail verstuurd");
      fetchRequestData({ silent: true });
    } catch (e: any) {
      toast.error(e?.message || "Versturen mislukt");
    } finally {
      setIsSendingAftersales(false);
    }
  };

  // Auto-open aftersales action when navigated from a todo with ?action=aftersales
  useEffect(() => {
    if (searchParams.get("action") === "aftersales" && request) {
      const next = new URLSearchParams(searchParams);
      next.delete("action");
      setSearchParams(next, { replace: true });
      handleSendAftersales();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, request?.id]);

  const [aiProgramOpen, setAiProgramOpen] = useState(false);
  const [editDetailsOpen, setEditDetailsOpen] = useState(false);
  const [requestNotesOpen, setRequestNotesOpen] = useState(false);
  const [headcountNotifyState, setHeadcountNotifyState] = useState<
    { open: boolean; oldPeople: number; newPeople: number } | null
  >(null);
  const [dateChangeNotifyState, setDateChangeNotifyState] = useState<
    { open: boolean; oldDates: string[] } | null
  >(null);
  const [guestDialogOpen, setGuestDialogOpen] = useState(false);
  const [cancellationReason, setCancellationReason] = useState("");
  const [isCancelling, setIsCancelling] = useState(false);
  const [isSendingToPartners, setIsSendingToPartners] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [sendPreview, setSendPreview] = useState<{
    partners: { partnerId: string; partnerName: string; items: { id: string; block_name: string }[] }[];
    bureauItemsList: { id: string; block_name: string }[];
  } | null>(null);
  const [sendOverrideReason, setSendOverrideReason] = useState("");
  const [sendDialogOpen, setSendDialogOpen] = useState(false);

  // Purchase invoices for profit summary
  const { invoices: purchaseInvoices } = usePurchaseInvoicesByRequest(id || "");

  // VAT rates per item (from building_blocks)
  const { vatRateMap, getItemVatRate } = useItemVatRates(items);

  // Definitive billing lines per item (override quoted_price in financial overview)

  // Selected accommodation quote for this request
  const [selectedAccommodationQuote, setSelectedAccommodationQuote] = useState<{
    id: string;
    price_total: number;
    vat_rate: number;
    accommodation_name: string;
    customer_terms_accepted_at: string | null;
    customer_signature_name: string | null;
  } | null>(null);

  useEffect(() => {
    const accommodationId = request?.linked_accommodation_id;
    if (!accommodationId) {
      setSelectedAccommodationQuote(null);
      return;
    }
    (async () => {
      const { data } = await supabase
        .from("accommodation_quotes")
        .select("id, price_total, vat_rate, accommodation_name")
        .eq("request_id", accommodationId)
        .eq("status", "selected")
        .maybeSingle();
      if (!data) {
        setSelectedAccommodationQuote(null);
        return;
      }
      // Consent/signature fields are admin-only and fetched via SECURITY DEFINER RPC.
      const { data: terms } = await supabase.rpc("get_accommodation_quote_terms", { _quote_id: data.id });
      const t = Array.isArray(terms) ? terms[0] : terms;
      setSelectedAccommodationQuote({
        id: data.id,
        price_total: data.price_total,
        vat_rate: data.vat_rate ?? 9,
        accommodation_name: data.accommodation_name,
        customer_terms_accepted_at: (t as any)?.customer_terms_accepted_at ?? null,
        customer_signature_name: (t as any)?.customer_signature_name ?? null,
      });
    })();
  }, [request?.linked_accommodation_id]);

  // Logiespartners (offerte aangevraagd/ingediend/gekozen) — beschikbaar in de mail-dropdown
  const [accommodationMailPartners, setAccommodationMailPartners] = useState<
    { name: string; email: string; partnerId: string }[]
  >([]);

  useEffect(() => {
    const accommodationId = request?.linked_accommodation_id;
    if (!accommodationId) {
      setAccommodationMailPartners([]);
      return;
    }
    let cancelled = false;
    (async () => {
      const { data: quotes } = await supabase
        .from("accommodation_quotes")
        .select("partner_id, accommodation_name, status")
        .eq("request_id", accommodationId)
        .in("status", ["pending", "submitted", "selected", "expired", "declined", "rejected"]);

      const partnerIds = [...new Set((quotes || []).map((q: any) => q.partner_id).filter(Boolean))];
      if (partnerIds.length === 0) {
        if (!cancelled) setAccommodationMailPartners([]);
        return;
      }
      const { data: partnersData } = await supabase
        .from("partners")
        .select("id, name, email, contact_email")
        .in("id", partnerIds);

      const list = (partnersData || [])
        .map((p: any) => ({
          partnerId: p.id,
          name: `${p.name} (logies)`,
          email: (p.contact_email || p.email) as string | null,
        }))
        .filter((p): p is { partnerId: string; name: string; email: string } => Boolean(p.email));

      if (!cancelled) setAccommodationMailPartners(list);
    })();
    return () => {
      cancelled = true;
    };
  }, [request?.linked_accommodation_id]);

  const { data: accommodationExtras = [] } = useQuoteExtras(selectedAccommodationQuote?.id);

  // De ene berekening van het project: regels, btw-groepen, totaal en
  // openstaand (projectInvoiceSpec). Financieel overzicht, voltooiingsstatus,
  // marge en de registratiedialoog lezen allemaal hieruit.
  const specAccommodation = useMemo<SpecAccommodationInput | null>(
    () =>
      selectedAccommodationQuote
        ? {
            id: selectedAccommodationQuote.id,
            accommodation_name: selectedAccommodationQuote.accommodation_name,
            price_total: Number(selectedAccommodationQuote.price_total) || 0,
            vat_rate: selectedAccommodationQuote.vat_rate,
            extras: accommodationExtras,
          }
        : null,
    [selectedAccommodationQuote, accommodationExtras],
  );
  const { spec: invoiceSpec, isReady: specReady } = useProjectInvoiceSpec({
    request: (request as unknown as SpecRequestRow | null) ?? null,
    items,
    linesByItem: EMPTY_LINES_BY_ITEM,
    blockVatRates: vatRateMap,
    accommodation: specAccommodation,
    invoices: bureauInvoices,
  });
  // De proforma is het werkblad (docs/plan-proforma-factuur.md). Haar
  // offerteregels komen uit de specificatie zónder klantregels; doorbelasten
  // schrijft proformaregels. Bij akkoord ontstaat zij vanzelf (fase 4), met
  // de klantregels van het oude werkblad overgezet. Bestaat de proforma, dan
  // vervangt zij het overzicht en Overige kosten en levert zij het
  // projecttotaal voor de voltooiingsstatus.
  const { spec: quoteSpec, isReady: quoteSpecReady } = useProjectInvoiceSpec({
    request: (request as unknown as SpecRequestRow | null) ?? null,
    items,
    linesByItem: EMPTY_LINES_BY_ITEM,
    blockVatRates: vatRateMap,
    accommodation: specAccommodation,
    invoices: bureauInvoices,
  });
  const proformaState = useProforma({
    requestId: request?.id,
    quoteStatus: request?.quote_status,
    spec: quoteSpec,
    specReady: quoteSpecReady && !isLoading,
    autoCreate: true,
  });
  const hasProforma = !!proformaState.proforma;
  const proformaTotals = useMemo(() => totalsFromProformaLines(proformaState.lines), [proformaState.lines]);
  const proformaOutstanding = Math.round((proformaTotals.inclVat - (invoiceSpec?.totals.invoiced ?? 0)) * 100) / 100;
  useSyncInvoiceSpecTotal(
    request?.id,
    invoiceSpec,
    (request as unknown as SpecRequestRow | null)?.invoice_spec_total_incl_vat,
    specReady && !isLoading && !hasProforma,
  );
  useEffect(() => {
    if (!hasProforma || !request?.id || proformaState.loading) return;
    void syncInvoiceSpecTotals([
      {
        requestId: request.id,
        storedTotal: (request as unknown as SpecRequestRow).invoice_spec_total_incl_vat,
        computedTotal: proformaTotals.inclVat,
      },
    ]);
  }, [hasProforma, request, proformaState.loading, proformaTotals.inclVat]);
  const outstandingVatGroups = useMemo(() => {
    if (hasProforma) return scaleVatGroups(proformaTotals.vatGroups, Math.max(0, proformaOutstanding));
    return invoiceSpec ? scaleVatGroups(invoiceSpec.vatGroups, invoiceSpec.totals.outstanding) : [];
  }, [hasProforma, proformaTotals, proformaOutstanding, invoiceSpec]);

  // Calculate expected partner costs from items (for when no purchase invoices exist yet)
  const expectedPartnerCosts = (() => {
    if (!request) return 0;
    return items
      .filter((i) => i.status !== "cancelled" && !isBureauItem(i))
      .reduce((sum, item) => sum + (centralGetItemLineTotal(item as any, request.number_of_people) ?? 0), 0);
  })();

  const generateProgramStatusEmailBody = (): { subject: string; body: string } => {
    if (!request || !items) return { subject: "", body: "" };

    const ref = request.reference_number ? ` (${request.reference_number})` : "";
    const refShort = request.reference_number ? ` ${request.reference_number}` : "";
    const dates = (request.selected_dates as string[]) || [];
    const dateStr = dates.length > 0
      ? dates.map(d => format(new Date(d), "d MMMM yyyy", { locale: nl })).join(" t/m ")
      : "nog niet bepaald";
    const portalUrl = `https://bureauvlieland.nl/mijn-programma/${request.customer_token}`;

    // Determine phase
    const quoteStatus = request.quote_status || "concept";
    const anyCustomerApproved = items.some(i => i.customer_approved_at);
    const anySentToPartner = items.some(i =>
      i.block_type !== "self_arranged" &&
      (i.skip_partner_notification === false || i.skip_partner_notification === null)
    );

    let phase: "A_concept" | "B_waiting_customer" | "C_partners_contacted" | "D_definitive";
    if (quoteStatus === "definitief_bevestigd") {
      phase = "D_definitive";
    } else if (anyCustomerApproved && anySentToPartner) {
      phase = "C_partners_contacted";
    } else if (quoteStatus === "offerte_verstuurd") {
      phase = "B_waiting_customer";
    } else if (anyCustomerApproved || quoteStatus === "akkoord_ontvangen") {
      phase = "C_partners_contacted";
    } else {
      phase = "A_concept";
    }

    // Action items the customer still needs to complete
    const buildActionItems = (): string[] => {
      const out: string[] = [];
      if (phase === "B_waiting_customer" || quoteStatus === "offerte_verstuurd") {
        out.push(`Bekijk de offerte en geef uw akkoord via het klantportaal`);
      }
      if (!request.terms_accepted_at && ["offerte_verstuurd", "akkoord_ontvangen"].includes(quoteStatus)) {
        out.push("Accepteer de algemene voorwaarden");
      }
      if (!request.billing_company_name) {
        out.push("Vul uw facturatiegegevens aan");
      }
      if (linkedAccommodation && linkedAccommodation.status !== "accepted") {
        out.push("Beoordeel de logiesoffertes en maak een keuze");
      }
      return out;
    };

    let body = `Beste ${request.customer_name},\n\n`;
    let subject = `Status update programma${refShort} — Bureau Vlieland`;

    // ─── Phase A: Concept ─────────────────────────────────────────────
    if (phase === "A_concept") {
      subject = `Update programma${refShort} — Bureau Vlieland`;
      body += `Wij werken op dit moment aan de uitwerking van uw programma${ref}. Zodra de offerte gereed is ontvangt u deze van ons.\n\n`;
      body += `📋 Programma: ${dateStr} | ${request.number_of_people} personen\n\n`;
      const actions = buildActionItems();
      if (actions.length > 0) {
        body += `── Wat we alvast van u kunnen gebruiken ──\n`;
        for (const a of actions) body += `📌 ${a}\n`;
        body += `\n`;
      }
      body += `Heeft u tussentijds vragen? Neem gerust contact met ons op.\n`;
    }

    // ─── Phase B: Quote sent, waiting on customer ─────────────────────
    else if (phase === "B_waiting_customer") {
      subject = `Uw programmavoorstel staat klaar in het klantportaal${refShort}`;
      body += `Uw programmavoorstel staat voor u klaar in het klantportaal. U kunt het daar rustig doornemen en — wanneer het naar wens is — uw akkoord geven. Dit voorstel is nog vrijblijvend; pas na ondertekening van de algemene voorwaarden wordt uw boeking definitief.\n\n`;
      body += `📋 Programma: ${dateStr} | ${request.number_of_people} personen\n\n`;

      body += `── In het klantportaal kunt u ──\n`;
      body += `📌 Het volledige programma met indicatieve prijzen bekijken\n`;
      body += `📌 Per onderdeel of in één keer akkoord geven\n`;
      const extraActions = buildActionItems().filter(
        (a) => !a.toLowerCase().includes("bekijk de offerte"),
      );
      for (const a of extraActions) body += `📌 ${a}\n`;
      body += `\n`;

      body += `👉 Open uw klantportaal:\n${portalUrl}\n\n`;
      body += `Zodra u akkoord geeft, vragen wij voor u beschikbaarheid op bij de aanbieders en houden wij u per onderdeel op de hoogte. Heeft u vragen of wensen voor aanpassing? Laat het ons gerust weten — we denken graag mee.\n`;
    }

    // ─── Phase C: Partners contacted ──────────────────────────────────
    else if (phase === "C_partners_contacted") {
      subject = `Status update programma${refShort} — Bureau Vlieland`;

      const sentItems = items.filter(i =>
        i.block_type !== "self_arranged" &&
        (i.skip_partner_notification === false || i.skip_partner_notification === null)
      );
      const confirmed = sentItems.filter(i => i.status === "confirmed");
      const unavailable = sentItems.filter(i => i.status === "unavailable");
      const alternative = sentItems.filter(i => i.status === "alternative");
      const pending = sentItems.filter(i => i.status === "pending");

      body += `Hierbij een update over de stand van zaken van uw programma${ref}.\n\n`;
      body += `📋 Programma: ${dateStr} | ${request.number_of_people} personen\n\n`;
      body += `Samenvatting:\n`;
      body += `✅ ${confirmed.length} bevestigd\n`;
      if (alternative.length > 0) body += `🔄 ${alternative.length} alternatief voorgesteld\n`;
      if (unavailable.length > 0) body += `❌ ${unavailable.length} niet beschikbaar\n`;
      if (pending.length > 0) body += `⏳ ${pending.length} in afwachting bij partner\n`;
      body += `\n`;

      const categories = [...new Set(sentItems.map(i => i.block_category))];
      for (const cat of categories) {
        const catItems = sentItems.filter(i => i.block_category === cat);
        body += `── ${cat} ──\n`;
        for (const item of catItems) {
          const statusLabel = item.status === "confirmed" ? "✅ Bevestigd"
            : item.status === "unavailable" ? "❌ Niet beschikbaar"
            : item.status === "alternative" ? "🔄 Alternatief"
            : "⏳ In afwachting";
          body += `• ${item.block_name} (${item.provider_name}) — ${statusLabel}\n`;
        }
        body += `\n`;
      }

      const actions = buildActionItems();
      if (actions.length > 0) {
        body += `── Wat we nog van u nodig hebben ──\n`;
        for (const a of actions) body += `📌 ${a}\n`;
        body += `\n`;
      }

      body += `Bekijk uw volledige programma via:\n${portalUrl}\n\n`;
      body += `Heeft u vragen? Neem gerust contact met ons op.\n`;
    }

    // ─── Phase D: Definitive ──────────────────────────────────────────
    else {
      subject = `Programma definitief bevestigd${refShort} — Bureau Vlieland`;
      body += `Uw programma${ref} is volledig bevestigd. Alle onderdelen zijn vastgelegd bij onze partners en u kunt zich verheugen op uw verblijf op Vlieland.\n\n`;
      body += `📋 Programma: ${dateStr} | ${request.number_of_people} personen\n\n`;
      body += `Bekijk uw definitieve programma via:\n${portalUrl}\n\n`;
      body += `Mocht u nog vragen hebben, neem gerust contact met ons op.\n`;
    }

    return { subject, body };
  };

  useEffect(() => {
    if (!id) return;
    
    fetchRequestData();
    logAdminActivity({
      action: AdminActions.REQUEST_VIEWED,
      entityType: EntityTypes.REQUEST,
      entityId: id,
    });
    
    // Subscribe to realtime changes for live updates
    const channel = supabase
      .channel(`admin-request-${id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'program_request_items',
          filter: `request_id=eq.${id}`,
        },
        () => fetchRequestData({ silent: true })
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'program_requests',
          filter: `id=eq.${id}`,
        },
        () => fetchRequestData({ silent: true })
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [id]);

  const fetchRequestData = async (options?: { silent?: boolean }) => {
    if (!options?.silent) setIsLoading(true);
    try {
      // Fetch request
      const { data: requestData, error: requestError } = await supabase
        .from("program_requests")
        .select("*")
        .eq("id", id)
        .maybeSingle();

      if (requestError) throw requestError;
      if (!requestData) {
        toast.error("Aanvraag niet gevonden");
        navigate("/admin/aanvragen");
        return;
      }

      setRequest(requestData as ProgramRequest);

      // Fetch items
      const { data: itemsData, error: itemsError } = await supabase
        .from("program_request_items")
        .select("*")
        .eq("request_id", id)
        .order("day_index", { ascending: true })
        .order("preferred_time", { ascending: true, nullsFirst: false });

      if (itemsError) throw itemsError;
      setItems(itemsData as ProgramRequestItem[]);

      // Fetch history
      const { data: historyData, error: historyError } = await supabase
        .from("program_request_history")
        .select("*")
        .eq("request_id", id)
        .order("created_at", { ascending: false });

      if (historyError) throw historyError;
      setHistory(historyData as HistoryEntry[]);

      // Fetch bureau invoices
      const { data: invoicesData, error: invoicesError } = await supabase
        .from("bureau_invoices")
        .select("*")
        .eq("request_id", id)
        .order("invoice_date", { ascending: false });

      if (invoicesError) throw invoicesError;
      setBureauInvoices(invoicesData as BureauInvoice[]);

      // Fetch linked accommodation if exists
      if (requestData.linked_accommodation_id) {
        const { data: accData, error: accError } = await supabase
          .from("accommodation_requests")
          .select("id, customer_name, status, arrival_date, departure_date, number_of_guests")
          .eq("id", requestData.linked_accommodation_id)
          .maybeSingle();

        if (!accError && accData) {
          setLinkedAccommodation(accData as LinkedAccommodation);
        }
      } else {
        setLinkedAccommodation(null);
      }

      // Sync the "send items to partners" auto-todo with current state
      if (id) ensureSendItemsTodo(id);
    } catch (error) {
      console.error("Error fetching request:", error);
      toast.error("Fout bij ophalen aanvraag");
    } finally {
      if (!options?.silent) setIsLoading(false);
    }
  };

  const openRetroCancellationNotify = async () => {
    if (!request) return;
    setIsLoadingRetroCancel(true);
    try {
      // 1) Activiteitenpartners — uit cancelled items, exclusief bureau/self_arranged
      // en alleen partners die daadwerkelijk benaderd zijn.
      const { data: items } = await supabase
        .from("program_request_items")
        .select(
          "id, provider_id, provider_name, provider_email, block_name, block_type, status, skip_partner_notification, quoted_at, partner_price_change_acknowledged_at",
        )
        .eq("request_id", request.id);

      const partnerItems = (items || []).filter(
        (i: any) =>
          i.provider_id &&
          !isBureauItem(i) &&
          i.block_type !== "self_arranged" &&
          itemWasSentToPartner(i),
      );


      // Enrich emails from partners table
      const missingIds = [
        ...new Set(partnerItems.filter((i: any) => !i.provider_email).map((i: any) => i.provider_id)),
      ];
      let partnerMap = new Map<string, any>();
      if (missingIds.length > 0) {
        const { data: partners } = await supabase
          .from("partners")
          .select("id, email, contact_email, name")
          .in("id", missingIds);
        partnerMap = new Map((partners || []).map((p: any) => [p.id, p]));
      }

      const groups = new Map<
        string,
        { name: string; email: string | null; item_names: string[]; responded: boolean }
      >();
      for (const it of partnerItems) {
        const partner = partnerMap.get(it.provider_id);
        const email = it.provider_email || partner?.contact_email || partner?.email || null;
        const name = it.provider_name || partner?.name || it.provider_id;
        if (!groups.has(it.provider_id)) {
          groups.set(it.provider_id, { name, email, item_names: [], responded: false });
        }
        const group = groups.get(it.provider_id)!;
        group.item_names.push(it.block_name);
        if (it.quoted_at || it.partner_price_change_acknowledged_at) group.responded = true;
      }
      const activityPartners = Array.from(groups.entries()).map(([partner_id, g]) => ({
        partner_id,
        name: g.name,
        email: g.email,
        item_names: g.item_names,
        approach_status: (g.responded ? "responded" : "sent") as "responded" | "sent",
      }));


      // 2) Logiespartners — quotes op gekoppelde logies-aanvraag
      let accommodationPartners: import("@/components/admin/PartnerCancellationNotifyDialog").AccommodationPartner[] = [];
      if (request.linked_accommodation_id) {
        const { data: quotes } = await supabase
          .from("accommodation_quotes")
          .select("id, partner_id, accommodation_name, status")
          .eq("request_id", request.linked_accommodation_id)
          .in("status", ["pending", "submitted", "expired", "declined", "rejected", "selected", "accepted"]);

        const accPartnerIds = [...new Set((quotes || []).map((q: any) => q.partner_id).filter(Boolean))];
        let accPartnerMap = new Map<string, any>();
        if (accPartnerIds.length > 0) {
          const { data: accPartners } = await supabase
            .from("partners")
            .select("id, name, email, contact_email")
            .in("id", accPartnerIds);
          accPartnerMap = new Map((accPartners || []).map((p: any) => [p.id, p]));
        }
        accommodationPartners = (quotes || []).map((q: any) => {
          const p = accPartnerMap.get(q.partner_id);
          return {
            partner_id: q.partner_id,
            name: p?.name || q.accommodation_name || q.partner_id,
            email: p?.contact_email || p?.email || null,
            accommodation_name: q.accommodation_name || "",
            quote_status: q.status,
          };
        });
      }

      if (activityPartners.length + accommodationPartners.length === 0) {
        toast.info(
          "Geen partners zijn benaderd voor dit project — er hoeft niemand geïnformeerd te worden.",
        );
        return;
      }


      setCancelNotifyActivity(activityPartners);
      setCancelNotifyAccommodation(accommodationPartners);
      setCancelNotifyOpen(true);
    } catch (err) {
      console.error("openRetroCancellationNotify failed", err);
      toast.error("Kon partners niet ophalen");
    } finally {
      setIsLoadingRetroCancel(false);
    }
  };

  const handleCancelRequest = async () => {
    if (!request) return;
    setIsCancelling(true);

    try {
      const response = await supabase.functions.invoke("cancel-program-request", {
        body: {
          token: request.customer_token,
          reason: cancellationReason || undefined,
          cancelAccommodation: true,
          origin: window.location.origin,
          // Admin kiest zelf wie bericht krijgt in het bevestigingsvenster.
          notify_partners: false,
        },
      });


      if (response.error) throw response.error;

      const { error } = await supabase
        .from("program_requests")
        .update({
          status: "cancelled",
          cancelled_at: new Date().toISOString(),
          cancellation_reason: cancellationReason || null,
        })
        .eq("id", request.id);

      if (error) throw error;

      await logAdminActivity({
        action: AdminActions.REQUEST_CANCELLED,
        entityType: EntityTypes.REQUEST,
        entityId: request.id,
        details: { reason: cancellationReason },
      });

      const activityPartners = (response.data as any)?.affected_activity_partners ?? [];
      const accommodationPartners = (response.data as any)?.affected_accommodation_partners ?? [];
      const partnerCount = activityPartners.length + accommodationPartners.length;

      setCancelDialogOpen(false);
      if (partnerCount > 0) {
        setCancelNotifyActivity(activityPartners);
        setCancelNotifyAccommodation(accommodationPartners);
        setCancelNotifyOpen(true);
        toast.success(
          `Aanvraag geannuleerd — kies welke ${partnerCount} partner(s) een annuleringsmail krijgen`,
        );
      } else {
        toast.success(
          "Aanvraag geannuleerd — er zijn geen benaderde partners, dus er gaat geen annuleringsmail uit",
        );
      }

      fetchRequestData();

    } catch (error) {
      console.error("Error cancelling request:", error);
      toast.error("Fout bij annuleren aanvraag");
    } finally {
      setIsCancelling(false);
    }
  };

  const handleDuplicateItem = async (item: ProgramRequestItem) => {
    try {
      // Fetch the full row so we copy all columns (incl. fields not in our local interface)
      const { data: fullItem, error: fetchError } = await supabase
        .from("program_request_items")
        .select("*")
        .eq("id", item.id)
        .single();

      if (fetchError) throw fetchError;
      if (!fullItem) throw new Error("Item niet gevonden");

      // Strip fields that should not be copied (identity, status, billing/quote state, timestamps)
      const {
        id: _id,
        created_at: _created,
        updated_at: _updated,
        status_updated_at: _statusUpdated,
        status_updated_by: _statusUpdatedBy,
        version: _version,
        // Workflow & quote state - reset to a fresh "pending" item
        status: _status,
        status_note: _statusNote,
        item_quote_status: _itemQuoteStatus,
        quoted_price: _quotedPrice,
        quoted_at: _quotedAt,
        quoted_notes: _quotedNotes,
        confirmed_time: _confirmedTime,
        proposed_date: _proposedDate,
        proposed_time: _proposedTime,
        customer_accepted_at: _custAccepted,
        customer_approved_at: _custApproved,
        customer_counter_at: _custCounterAt,
        customer_counter_time: _custCounterTime,
        customer_counter_note: _custCounterNote,
        executed_at: _executedAt,
        // Invoicing / commission state
        invoiced_amount: _invAmount,
        invoiced_date: _invDate,
        invoiced_number: _invNumber,
        invoiced_file_path: _invFile,
        actual_invoiced_excl_vat: _invExcl,
        commission_amount: _commAmount,
        commission_invoiced_at: _commInvAt,
        commission_status: _commStatus,
        proforma_amount_excl_vat: _proAmount,
        proforma_commission: _proComm,
        proforma_deadline: _proDeadline,
        proforma_sent_at: _proSent,
        deviation_reason: _devReason,
        ...rest
      } = fullItem as Record<string, unknown>;

      const insertPayload = {
        ...rest,
        status: "pending",
        skip_partner_notification: true, // copy is a draft until admin sends it
        pending_added: true,
        pending_changed_at: new Date().toISOString(),
      };


      const { error: insertError } = await supabase
        .from("program_request_items")
        .insert(insertPayload as never);

      if (insertError) throw insertError;

      toast.success("Onderdeel gedupliceerd");
      await fetchRequestData({ silent: true });
    } catch (error) {
      console.error("Error duplicating item:", error);
      toast.error("Fout bij dupliceren");
    }
  };

  const getStatusSummary = () => {
    const summary = {
      pending: 0,
      confirmed: 0,
      unavailable: 0,
      alternative: 0,
      cancelled: 0,
    };
    items.forEach((item) => {
      if (summary[item.status as keyof typeof summary] !== undefined) {
        summary[item.status as keyof typeof summary]++;
      }
    });
    return summary;
  };

  // Openstaand volgens dezelfde berekening als het Financieel Overzicht.
  const calculateOutstandingAmount = () => (hasProforma ? Math.max(0, proformaOutstanding) : invoiceSpec?.totals.outstanding ?? 0);

  if (isLoading) {
    return (
      <>
        <Helmet>
          <title>Aanvraag laden... | Admin | Bureau Vlieland</title>
          <meta name="robots" content="noindex, nofollow" />
        </Helmet>
        <AdminLayout>
          <div className="p-6 space-y-6">
            <Skeleton className="h-8 w-64" />
            <div className="grid md:grid-cols-3 gap-6">
              <Skeleton className="h-48" />
              <Skeleton className="h-48" />
              <Skeleton className="h-48" />
            </div>
            <Skeleton className="h-64" />
          </div>
        </AdminLayout>
      </>
    );
  }

  if (!request) {
    return null;
  }

  const statusSummary = getStatusSummary();
  const customerPortalUrl = `/mijn-programma/${request.customer_token}`;
  const isQuoteMode = true; // All projects now use the unified quote pipeline


  const handleQuoteStatusChange = async (newStatus: QuoteStatus) => {
    try {
      if (newStatus === "akkoord_ontvangen") {
        // Trigger the full accept flow including partner notifications
        const { error } = await supabase.functions.invoke("accept-quote-proposal", {
          body: {
            request_id: request.id,
            admin_override: true,
            origin: window.location.origin,
          },
        });
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("program_requests")
          .update({ quote_status: newStatus })
          .eq("id", request.id);
        if (error) throw error;
      }

      await logAdminActivity({
        action: "quote_status_changed",
        entityType: EntityTypes.REQUEST,
        entityId: request.id,
        details: { old_status: request.quote_status, new_status: newStatus },
      });

      toast.success(
        newStatus === "akkoord_ontvangen"
          ? "Akkoord verwerkt — partners zijn op de hoogte gebracht"
          : "Offerte-status bijgewerkt"
      );
      fetchRequestData();
    } catch (error) {
      console.error("Error updating quote status:", error);
      toast.error("Fout bij bijwerken status");
    }
  };

  const itemCounts = getItemSendCounts(items, request);
  const readyToSendCount = itemCounts.readyForPartner;
  const waitingForCustomerCount = itemCounts.waitingForCustomer;

  const handlePreviewSendToPartners = async () => {
    if (!request) return;
    try {
      const { data, error } = await supabase.functions.invoke("send-items-to-partners", {
        body: { request_id: request.id, origin: window.location.origin, dry_run: true },
      });
      if (error) throw error;
      setSendPreview(data);
      setSendDialogOpen(true);
    } catch (error) {
      console.error("Error previewing send:", error);
      toast.error("Fout bij ophalen verzendoverzicht");
    }
  };

  const handleConfirmSendToPartners = async () => {
    if (!request) return;
    if (!request.terms_accepted_at && sendOverrideReason.trim().length < 5) {
      toast.error("Geef een reden op om te versturen zonder ondertekende voorwaarden");
      return;
    }
    setIsSendingToPartners(true);
    try {
      const { data, error } = await supabase.functions.invoke("send-items-to-partners", {
        body: {
          request_id: request.id,
          origin: window.location.origin,
          ...(!request.terms_accepted_at ? { override_reason: sendOverrideReason.trim() } : {}),
        },
      });
      if (error) throw error;

      setSendDialogOpen(false);
      setSendPreview(null);
      setSendOverrideReason("");
      toast.success(data?.message || "Items naar partners verstuurd");
      fetchRequestData();
    } catch (error) {
      console.error("Error sending to partners:", error);
      toast.error("Fout bij versturen naar partners");
    } finally {
      setIsSendingToPartners(false);
    }
  };

  const handleSendSingleItemToPartner = async (item: any) => {
    if (!request) return;
    const phase = getItemSendPhase(item, request);
    // Force-mode wanneer klant nog niet formeel akkoord is, óf wanneer het
    // item al eerder is verzonden (dan is dit een herinnering / herversturen).
    const needsForce = phase !== "klaar_voor_partner";
    const isReminder = phase === "verstuurd";
    // Zonder getekende voorwaarden mag het wel, maar niet zonder reden (fase 4,
    // besluit 3): de reden komt in de geschiedenis van het project.
    let overrideReason: string | null = null;
    if (!request.terms_accepted_at && !isReminder) {
      const reason = window.prompt(
        `De klant heeft de voorwaarden nog niet ondertekend. Waarom "${item.block_name}" toch naar de partner sturen? (verplicht, komt in de geschiedenis)`,
      );
      if (!reason || reason.trim().length < 5) {
        if (reason !== null) toast.error("Geef een reden van minstens vijf tekens op");
        return;
      }
      overrideReason = reason.trim();
    } else if (phase === "wacht_op_klant") {
      const ok = window.confirm(
        `De klant heeft het programma nog niet formeel akkoord. Toch "${item.block_name}" naar de partner sturen?`,
      );
      if (!ok) return;
    } else if (isReminder) {
      const partnerLabel = item.provider_name ? ` naar ${item.provider_name}` : " naar de partner";
      const ok = window.confirm(
        `Herinnering${partnerLabel} sturen over "${item.block_name}"? De partner krijgt de openstaande aanvraag opnieuw gemaild.`,
      );
      if (!ok) return;
    }
    try {
      const { data, error } = await supabase.functions.invoke("send-items-to-partners", {
        body: {
          request_id: request.id,
          origin: window.location.origin,
          item_ids: [item.id],
          ...(needsForce ? { mode: "force" as const } : {}),
          ...(overrideReason ? { override_reason: overrideReason } : {}),
        },
      });
      if (error) throw error;
      toast.success(
        isReminder
          ? `Herinnering voor "${item.block_name}" verstuurd${item.provider_name ? ` naar ${item.provider_name}` : ""}`
          : data?.message || `"${item.block_name}" verstuurd naar partner`,
      );
      fetchRequestData();
    } catch (err) {
      console.error("Error sending single item:", err);
      toast.error(isReminder ? "Fout bij versturen van herinnering" : "Fout bij versturen naar partner");
    }
  };

  const handlePublishProgram = async () => {
    if (!request) return;
    setIsPublishing(true);
    try {
      const { error } = await supabase
        .from("program_requests")
        .update({ program_published_at: new Date().toISOString() })
        .eq("id", request.id);
      if (error) throw error;

      await logAdminActivity({
        action: "program_published",
        entityType: EntityTypes.REQUEST,
        entityId: request.id,
        details: { items_count: items.length },
      });

      toast.success("Programma gepubliceerd naar de klant");
      fetchRequestData();
    } catch (error) {
      console.error("Error publishing program:", error);
      toast.error("Fout bij publiceren programma");
    } finally {
      setIsPublishing(false);
    }
  };

  const handleItemQuoteStatusChange = async (itemId: string, newStatus: ItemQuoteStatus) => {
    try {
      const { error } = await supabase
        .from("program_request_items")
        .update({ item_quote_status: newStatus })
        .eq("id", itemId);

      if (error) throw error;
      toast.success("Item status bijgewerkt");
      fetchRequestData();
    } catch (error) {
      console.error("Error updating item status:", error);
      toast.error("Fout bij bijwerken status");
    }
  };

  const handleItemPriceUpdate = async (itemId: string, price: number | null, notes: string, newPriceType?: "per_person" | "per_person_per_day" | "total") => {
    try {
      const currentItem = items.find((i) => i.id === itemId);
      const previousOverride = currentItem?.admin_price_override ?? null;
      const previousNotes = currentItem?.admin_price_notes ?? null;
      const previousPriceType = currentItem?.price_type ?? null;
      const hadPartnerQuote = currentItem?.quoted_price != null;
      const isPendingAdded = currentItem?.pending_added === true;

      const priceChanged = previousOverride !== price;
      const priceTypeChanged = !!newPriceType && previousPriceType !== newPriceType;
      const meaningfulChange = priceChanged || priceTypeChanged;

      // Voor reeds gepubliceerde items routen we de prijswijziging via de
      // pending-kolommen, zodat de admin via "Publiceer wijzigingen" bewust
      // kiest of klant en/of partner worden geïnformeerd.
      const updateData: Record<string, unknown> = {};

      if (isPendingAdded || !meaningfulChange) {
        // Concept item óf alleen toelichting bijgewerkt → direct naar live
        updateData.admin_price_override = price;
        updateData.admin_price_notes = notes || null;
        if (newPriceType) updateData.price_type = newPriceType;
        if (meaningfulChange) {
          updateData.admin_price_override_updated_at = new Date().toISOString();
          updateData.partner_price_change_acknowledged_at = null;
        }
      } else {
        // Live item met betekenisvolle prijswijziging → pending
        const samePrice = (previousOverride ?? null) === (price ?? null);
        updateData.pending_admin_price_override = samePrice ? null : price;
        // Toelichting hoort bij de wijziging — schrijf ook als pending zodat
        // klant/partner straks dezelfde context zien.
        updateData.pending_admin_price_notes =
          (notes || null) === (previousNotes ?? null) ? null : (notes || null);
        if (newPriceType && newPriceType !== previousPriceType) {
          updateData.pending_price_type = newPriceType;
        }
        updateData.pending_changed_at = new Date().toISOString();
      }

      const { error } = await supabase
        .from("program_request_items")
        .update(updateData as never)
        .eq("id", itemId);

      if (error) throw error;

      // Resolve bureau_item_pricing todo if a price was set
      if (price !== null) {
        const { resolveAutoTodo } = await import("@/lib/autoTodoCreator");
        await resolveAutoTodo("bureau_item_pricing", itemId);
      }

      if (meaningfulChange) {
        // Log audit
        await supabase.from("program_request_history").insert({
          request_id: request!.id,
          item_id: itemId,
          action: isPendingAdded ? "admin_changed_price" : "admin_changed_price_pending",
          actor: "admin",
          actor_name: "Admin",
          old_value: { admin_price_override: previousOverride, admin_price_notes: previousNotes, price_type: previousPriceType },
          new_value: { admin_price_override: price, admin_price_notes: notes || null, price_type: newPriceType ?? previousPriceType },
          notes: isPendingAdded
            ? null
            : "Prijswijziging klaargezet — publiceer via 'Publiceer wijzigingen' om klant/partner te informeren.",
        });
      }

      toast.success(
        meaningfulChange && !isPendingAdded
          ? "Prijswijziging klaargezet — open 'Publiceer wijzigingen' om klant/partner te informeren"
          : "Prijs bijgewerkt"
      );
      fetchRequestData();
    } catch (error) {
      console.error("Error updating item price:", error);
      toast.error("Fout bij bijwerken prijs");
    }
  };

  return (
    <>
      <Helmet>
        <title>Aanvraag {request.customer_name} | Admin | Bureau Vlieland</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <AdminLayout>
        <div className="p-6 space-y-6">
          {pendingItems.length > 0 && (
            <div className="sticky top-0 z-30 -mx-6 -mt-6 mb-2 border-b border-amber-300 bg-amber-50 px-6 py-3 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-sm">
                  <span className="font-semibold text-amber-900">
                    {pendingItems.length} wijziging{pendingItems.length !== 1 ? "en" : ""} klaargezet — nog niet doorgevoerd
                  </span>
                  <span className="ml-2 text-amber-800">
                    Klant en partners zien dit pas na publiceren.
                  </span>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={discardPendingChanges}>
                    Wijzigingen ongedaan maken
                  </Button>

                  <Button size="sm" onClick={() => setPublishDialogOpen(true)}>
                    Publiceer & notificeer →
                  </Button>
                </div>
              </div>
            </div>
          )}

          {request.snoozed_until && new Date(request.snoozed_until).getTime() > Date.now() && (
            <div className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
              💤 Dit project is <strong>gesnoozed</strong> tot{" "}
              <strong>
                {new Date(request.snoozed_until).toLocaleDateString("nl-NL", {
                  weekday: "long", day: "numeric", month: "long", year: "numeric",
                })}
              </strong>
              {request.snoozed_reason ? ` — ${request.snoozed_reason}` : ""}.
              Tot die datum krijgt u geen automatische taken of herinneringen. Open en handmatige acties werken gewoon.
            </div>
          )}



          {/* === Sticky top-bar === */}
          {(() => {
            const datesArr = request.selected_dates as string[];
            const dateLabel = datesArr.length === 0
              ? ""
              : datesArr.length === 1
                ? format(new Date(datesArr[0]), "d MMM yyyy", { locale: nl })
                : `${format(new Date(datesArr[0]), "d MMM", { locale: nl })}–${format(new Date(datesArr[datesArr.length - 1]), "d MMM yyyy", { locale: nl })}`;
            const validUntil = request.quote_valid_until ? new Date(request.quote_valid_until + "T00:00:00") : null;
            const isQuoteExpired = isQuoteExpiredCheck(request.quote_valid_until);
            const validitySuggestion = suggestQuoteValidUntil({
              arrivalDate: firstProgramDate(datesArr),
            });
            const saveValidUntil = async (date: Date) => {
              const dateStr = format(date, "yyyy-MM-dd");
              const updates: Record<string, string> = { quote_valid_until: dateStr };
              if (!isQuoteExpiredCheck(dateStr) && request.quote_status === "verlopen") {
                updates.quote_status = "offerte_verstuurd";
              }
              const { error } = await supabase.from("program_requests").update(updates as never).eq("id", request.id);
              if (error) toast.error("Kon verloopdatum niet opslaan");
              else { toast.success("Verloopdatum bijgewerkt"); fetchRequestData(); }
            };

            const primaryAction = (!request.program_published_at && items.length > 0)
              ? { label: isPublishing ? "Publiceren..." : "Publiceer naar klant", onClick: handlePublishProgram, loading: isPublishing, icon: <Send className="h-4 w-4 mr-2" /> }
              : readyToSendCount > 0
                ? { label: "Bekijk & verstuur", onClick: handlePreviewSendToPartners, loading: isSendingToPartners, icon: <Send className="h-4 w-4 mr-2" /> }
                : (waitingForCustomerCount > 0 || request.quote_status === "offerte_verstuurd")
                  ? { label: "Stuur status-mail", onClick: () => { setActiveTab("communicatie"); setStatusEmailOpen(true); }, icon: <Mail className="h-4 w-4 mr-2" />, loading: false }
                  : null;
            const primaryDetail = (!request.program_published_at && items.length > 0)
              ? "De klant kan het programma al bekijken, maar kan nog geen akkoord geven. Publiceer als offerte."
              : readyToSendCount > 0
                ? `${readyToSendCount} ${readyToSendCount === 1 ? "onderdeel is" : "onderdelen zijn"} klaar om naar partners te sturen.`
                : waitingForCustomerCount > 0
                  ? `${waitingForCustomerCount} ${waitingForCustomerCount === 1 ? "onderdeel wacht" : "onderdelen wachten"} op klantakkoord.`
                  : null;

            return (
              <div className="sticky top-0 z-30 -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 bg-background/95 backdrop-blur border-b">
                <div className="flex flex-col lg:flex-row lg:items-start gap-3">
                  {/* Title block */}
                  <div className="flex items-start gap-2 min-w-0 flex-1">
                    <Button variant="ghost" size="icon" onClick={() => navigate("/admin/projecten")} className="shrink-0 h-9 w-9">
                      <ArrowLeft className="h-5 w-5" />
                    </Button>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h1 className="text-xl font-bold text-slate-900 truncate">{request.customer_name}</h1>
                        {request.reference_number && (
                          <code className="text-xs font-mono bg-slate-100 px-1.5 py-0.5 rounded">{request.reference_number}</code>
                        )}
                        {isQuoteMode && (
                          <Badge variant="outline" className="gap-1 border-primary/30 bg-primary/5 text-primary text-xs">
                            <Sparkles className="h-3 w-3" /> Maatwerk
                          </Badge>
                        )}
                        {isQuoteMode && request.quote_status && (
                          <AdminQuoteStatusBadge status={request.quote_status} />
                        )}
                        <CompletionActions
                          entityType="program"
                          entityId={request.id}
                          completionStatus={request.completion_status}
                          completedAt={(request as any).completed_at ?? null}
                          outstanding={calculateOutstandingAmount()}
                          variant="compact"
                        />
                        {(() => {
                          const realInvoices = bureauInvoices.filter((inv) => inv.invoice_type !== "credit");
                          if (realInvoices.length === 0) return null;
                          const hasFinal = realInvoices.some((inv) => inv.invoice_type === "final");
                          const latest = realInvoices[0];
                          return (
                            <Badge
                              variant="outline"
                              onClick={() => handleTabChange("financien")}
                              title={realInvoices.map((inv) => `${inv.invoice_number} · ${format(new Date(inv.invoice_date), "d MMM yyyy", { locale: nl })}`).join("\n")}
                              className={`gap-1 text-xs cursor-pointer ${hasFinal ? "border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100" : "border-amber-300 bg-amber-50 text-amber-700 hover:bg-amber-100"}`}
                            >
                              <Receipt className="h-3 w-3" />
                              {hasFinal ? "Gefactureerd" : "Deels gefactureerd"} · {format(new Date(latest.invoice_date), "d MMM yyyy", { locale: nl })}
                            </Badge>
                          );
                        })()}
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        Aangevraagd {format(new Date(request.created_at), "d MMM yyyy", { locale: nl })}
                        {" · "}{request.number_of_people} pers.
                        {dateLabel && <> · {dateLabel}</>}
                      </p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 shrink-0 flex-wrap">
                    {primaryAction && (
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button onClick={primaryAction.onClick} disabled={primaryAction.loading} size="sm">
                              {primaryAction.icon}
                              {primaryAction.loading ? "Bezig…" : primaryAction.label}
                            </Button>
                          </TooltipTrigger>
                          {primaryDetail && <TooltipContent className="max-w-xs">{primaryDetail}</TooltipContent>}
                        </Tooltip>
                      </TooltipProvider>
                    )}
                    {isQuoteMode && ["concept", "in_afstemming", "offerte_verstuurd"].includes(request.quote_status ?? "concept") && (
                      <AdminSendQuoteDialog
                        requestId={request.id}
                        customerName={request.customer_name}
                        customerEmail={request.customer_email}
                        customerCompany={request.customer_company}
                        numberOfPeople={request.number_of_people}
                        programDates={request.selected_dates as string[]}
                        currentValidUntil={request.quote_valid_until}
                        portalUrl={customerPortalUrl}
                        onSuccess={fetchRequestData}
                        trigger={
                          <Button>
                            <Send className="h-4 w-4 mr-2" />
                            {request.quote_status === "offerte_verstuurd" ? "Offerte opnieuw versturen" : "Offerte versturen"}
                          </Button>
                        }
                      />
                    )}


                    <SnoozeProjectButton
                      requestId={request.id}
                      snoozedUntil={request.snoozed_until}
                      snoozedReason={request.snoozed_reason}
                      variant="compact"
                    />
                    <Button variant="outline" size="sm" onClick={() => setChatOpen(true)}>
                      <MessageSquare className="h-4 w-4 mr-2" /> Chat
                    </Button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="outline" size="icon" className="h-9 w-9">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-60">
                        <DropdownMenuItem asChild>
                          <Link to={customerPortalUrl} target="_blank" className="flex items-center gap-2">
                            <ExternalLink className="h-4 w-4" /> Klantportaal
                          </Link>
                        </DropdownMenuItem>
                        {isQuoteMode && ["concept", "in_afstemming", "offerte_verstuurd"].includes(request.quote_status ?? "concept") && (
                          <DropdownMenuItem asChild>
                            <Link to={`/admin/projecten/${request.id}/offerte-preview`} className="flex items-center gap-2">
                              <FileText className="h-4 w-4" /> Preview offerte (PDF)
                            </Link>
                          </DropdownMenuItem>
                        )}


                        <DropdownMenuItem onClick={async () => {
                          try {
                            const { data, error } = await supabase.functions.invoke("generate-program-docx", { body: { request_id: request.id } });
                            if (error) throw error;
                            const blob = data instanceof Blob ? data : new Blob([data as ArrayBuffer], { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
                            const baseName = request.reference_number ? `Programma-${request.reference_number}` : `Programma-${request.customer_company || request.customer_name}`;
                            const fileName = `${baseName}.docx`.replace(/\s+/g, "-");
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement("a");
                            a.href = url; a.download = fileName;
                            document.body.appendChild(a); a.click(); document.body.removeChild(a);
                            URL.revokeObjectURL(url);
                          } catch (e: any) { toast.error(e?.message ?? "Word-document genereren mislukt"); }
                        }}>
                          <FileText className="h-4 w-4 mr-2" /> Word-document
                        </DropdownMenuItem>
                        {request.customer_phone && (
                          <DropdownMenuItem onClick={() => setWhatsappOpen(true)}>
                            <MessageCircle className="h-4 w-4 mr-2 text-emerald-600" /> Stuur WhatsApp
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem onClick={() => setParticipantsBroadcastOpen(true)}>
                          <Users className="h-4 w-4 mr-2 text-emerald-600" /> Bericht naar deelnemers
                        </DropdownMenuItem>
                        {request.status !== "cancelled" && (
                          <DropdownMenuItem
                            onClick={() => handleSendAftersales(false)}
                            disabled={isSendingAftersales}
                          >
                            <Send className="h-4 w-4 mr-2 text-pink-600" />
                            {request.aftersales_sent_at ? "Aftersales opnieuw" : "Aftersales-mail"}
                          </DropdownMenuItem>
                        )}
                        {request.status !== "cancelled" && (
                          <DropdownMenuItem onClick={() => setWeddingReferralOpen(true)}>
                            <Heart className="h-4 w-4 mr-2 text-pink-600" /> Doorverwijzen naar partner…
                          </DropdownMenuItem>
                        )}
                        {request.status !== "cancelled" && (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => setCancelDialogOpen(true)}>
                              <Ban className="h-4 w-4 mr-2" /> Aanvraag annuleren
                            </DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>

                {/* Maatwerk-strip: status + geldig tot */}
                {isQuoteMode && (
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs border-t pt-2">
                    <div className="flex items-center gap-1.5">
                      <span className="text-muted-foreground">Offerte-status:</span>
                      <Select
                        value={request.quote_status || "concept"}
                        onValueChange={(v) => handleQuoteStatusChange(v as QuoteStatus)}
                      >
                        <SelectTrigger className="h-7 w-[170px] text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="concept">Concept</SelectItem>
                          <SelectItem value="in_afstemming">In afstemming</SelectItem>
                          <SelectItem value="offerte_verstuurd">Offerte verstuurd</SelectItem>
                          <SelectItem value="akkoord_ontvangen">Akkoord ontvangen</SelectItem>
                          <SelectItem value="definitief_bevestigd">Definitief bevestigd</SelectItem>
                          <SelectItem value="verlopen">Verlopen</SelectItem>
                          <SelectItem value="geannuleerd">Geannuleerd</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-muted-foreground">Geldig tot:</span>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button variant="ghost" size="sm" className={cn("h-7 px-2 text-xs font-medium", isQuoteExpired && "text-destructive")}>
                            <CalendarIcon className="mr-1 h-3.5 w-3.5" />
                            {validUntil ? format(validUntil, "d MMM yyyy", { locale: nl }) : "Stel in"}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <CalendarPicker
                            mode="single"
                            selected={validUntil || undefined}
                            onSelect={async (date) => {
                              if (!date) return;
                              await saveValidUntil(date);
                            }}
                            disabled={(date) =>
                              isQuoteValidUntilDateDisabled(date, {
                                arrivalDate: validitySuggestion.arrival,
                              })
                            }
                            className="p-3 pointer-events-auto"
                          />
                          <div className="border-t p-2 text-xs text-muted-foreground max-w-[260px]">
                            {describeQuoteValidity(validitySuggestion)}
                          </div>
                        </PopoverContent>
                      </Popover>
                      {(!validUntil || validUntil.getTime() !== validitySuggestion.date.getTime()) && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-[11px]"
                          onClick={() => saveValidUntil(validitySuggestion.date)}
                        >
                          Standaard
                        </Button>
                      )}
                      {isQuoteExpired && request.quote_status !== "verlopen" && request.quote_status !== "geannuleerd" && (
                        <Badge variant="destructive" className="text-[10px] h-4 px-1.5">Verlopen</Badge>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {/* Cancelled alert */}
          {request.status === "cancelled" && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Aanvraag geannuleerd</AlertTitle>
              <AlertDescription>
                <div>
                  {request.cancelled_at && <>Op {format(new Date(request.cancelled_at), "EEE d MMMM yyyy 'om' HH:mm", { locale: nl })}</>}
                  {request.cancellation_reason && <> · {request.cancellation_reason}</>}
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={openRetroCancellationNotify}
                    disabled={isLoadingRetroCancel}
                  >
                    <Mail className="h-3.5 w-3.5 mr-1.5" />
                    {isLoadingRetroCancel ? "Partners ophalen..." : "Partners (alsnog) informeren over annulering"}
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setReopenDialogOpen(true)}>
                    <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
                    Aanvraag heropenen
                  </Button>
                </div>
              </AlertDescription>
            </Alert>
          )}

          <ReopenRequestDialog
            open={reopenDialogOpen}
            onOpenChange={setReopenDialogOpen}
            requestId={request.id}
            referenceNumber={request.reference_number}
            quoteValidUntil={(request as any).quote_valid_until ?? null}
            onReopened={fetchRequestData}
          />


          {/* Catering-only meta card */}
          {request.origin === "catering_only" && (
            <div className="rounded-lg border-2 border-amber-200 bg-amber-50/60 p-4">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2">
                  <Badge className="bg-amber-600 hover:bg-amber-600 text-white">Cateringaanvraag</Badge>
                  <span className="text-sm text-amber-900">
                    Standalone catering — geen meerdaags programma, één blok met datum en locatie.
                  </span>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
                <div>
                  <p className="text-[10px] uppercase tracking-wide text-amber-800/70 font-medium">Datum</p>
                  <p className="font-medium text-slate-900">
                    {(request.selected_dates as string[])[0]
                      ? format(new Date((request.selected_dates as string[])[0]), "EEE d MMM yyyy", { locale: nl })
                      : "—"}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wide text-amber-800/70 font-medium">Starttijd</p>
                  <p className="font-medium text-slate-900">{request.catering_start_time || "—"}</p>
                </div>
                <div className="col-span-2 lg:col-span-1">
                  <p className="text-[10px] uppercase tracking-wide text-amber-800/70 font-medium">Locatie</p>
                  <p className="font-medium text-slate-900">{request.catering_location_text || "—"}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wide text-amber-800/70 font-medium">Horeca op locatie</p>
                  <p className="font-medium text-slate-900">
                    {request.has_horeca_on_site == null ? "—" : request.has_horeca_on_site ? "Ja" : "Nee"}
                  </p>
                </div>
              </div>
            </div>
          )}


          {/* === Snel-overzicht: 4 compacte kaarten met popovers === */}
          {(() => {
            const datesArr = request.selected_dates as string[];
            const dateLabelShort = datesArr.length === 0 ? "—" : datesArr.length === 1
              ? format(new Date(datesArr[0]), "d MMM", { locale: nl })
              : `${format(new Date(datesArr[0]), "d MMM", { locale: nl })}–${format(new Date(datesArr[datesArr.length - 1]), "d MMM", { locale: nl })}`;
            const hasCatering = items.some((i: any) => i.status !== "cancelled" && (i.block_category === "catering" || i.category === "catering"));
            return (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {/* Klant */}
                <Popover>
                  <PopoverTrigger asChild>
                    <button className="text-left rounded-lg border bg-card hover:bg-accent/30 transition-colors p-3 flex items-start gap-2.5 min-w-0">
                      <User className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] uppercase tracking-wide text-slate-500 font-medium">Klant</p>
                        <p className="text-sm font-medium truncate">{request.customer_name}</p>
                        {request.customer_company && (
                          <p className="text-xs text-slate-500 truncate">{request.customer_company}</p>
                        )}
                      </div>
                      <ChevronRight className="h-3.5 w-3.5 text-slate-300 mt-1" />
                    </button>
                  </PopoverTrigger>
                  <PopoverContent align="start" className="w-72 space-y-2">
                    <div className="flex items-center gap-2 text-sm">
                      <User className="h-4 w-4 text-slate-400" /> <span>{request.customer_name}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm min-w-0">
                      <Mail className="h-4 w-4 text-slate-400 shrink-0" />
                      <a href={`mailto:${request.customer_email}`} className="text-primary hover:underline truncate">{request.customer_email}</a>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <Phone className="h-4 w-4 text-slate-400" />
                      <a href={`tel:${request.customer_phone}`} className="hover:underline">{request.customer_phone}</a>
                    </div>
                    {request.customer_company && (
                      <div className="flex items-center gap-2 text-sm">
                        <Building2 className="h-4 w-4 text-slate-400" /> <span>{request.customer_company}</span>
                      </div>
                    )}
                  </PopoverContent>
                </Popover>

                {/* Programma */}
                <Popover>
                  <PopoverTrigger asChild>
                    <button className="text-left rounded-lg border bg-card hover:bg-accent/30 transition-colors p-3 flex items-start gap-2.5 min-w-0">
                      <Calendar className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] uppercase tracking-wide text-slate-500 font-medium">Programma</p>
                        <p className="text-sm font-medium truncate">
                          {datesArr.length === 1 ? "1 dag" : `${datesArr.length} dagen`} · {request.number_of_people} pers.
                        </p>
                        <p className="text-xs text-slate-500 truncate">{dateLabelShort}</p>
                      </div>
                      <ChevronRight className="h-3.5 w-3.5 text-slate-300 mt-1" />
                    </button>
                  </PopoverTrigger>
                  <PopoverContent align="start" className="w-80 space-y-2">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-semibold">Programma-details</h4>
                      <Button variant="ghost" size="sm" className="h-7 px-2" onClick={() => setEditDetailsOpen(true)}>
                        <Pencil className="h-3.5 w-3.5 mr-1" /> Bewerken
                      </Button>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 w-full text-xs"
                      onClick={() => setDateChangeNotifyState({ open: true, oldDates: [] })}
                    >
                      <Calendar className="h-3.5 w-3.5 mr-1" /> Datumwijziging melden…
                    </Button>
                    <div className="flex items-center gap-2 text-sm">
                      <Users className="h-4 w-4 text-slate-400" /> {request.number_of_people} personen
                    </div>
                    <div className="space-y-0.5 text-sm pl-6">
                      {datesArr.map((d, idx) => (
                        <div key={idx} className="text-slate-700">
                          Dag {idx + 1}: {format(new Date(d), "EEE d MMM yyyy", { locale: nl })}
                        </div>
                      ))}
                    </div>
                    {(() => {
                      const sit = describeGroupSituation(request);
                      if (!sit) return null;
                      return (
                        <div className="border-t pt-2">
                          <p className="text-[10px] uppercase tracking-wide text-slate-500">Situatie uit de wizard</p>
                          <div className="text-sm text-slate-700 space-y-0.5">
                            <p>{sit.situation}{sit.startLocation ? ` · start bij ${sit.startLocation}` : ""}</p>
                            {sit.crossing && <p>Overtocht: {sit.crossing}</p>}
                            {sit.bikes && <p>Fietsen: {sit.bikes}</p>}
                            {sit.window && <p>Op het eiland: {sit.window}</p>}
                          </div>
                        </div>
                      );
                    })()}
                    {(request.general_notes || request.program_description) && (
                      <div className="border-t pt-2 space-y-2">
                        {request.general_notes && (
                          <div>
                            <p className="text-[10px] uppercase tracking-wide text-slate-500">Notities</p>
                            <p className="text-sm text-slate-700 whitespace-pre-line line-clamp-4">{request.general_notes}</p>
                          </div>
                        )}
                        {request.program_description && (
                          <div>
                            <p className="text-[10px] uppercase tracking-wide text-slate-500">Omschrijving</p>
                            <p className="text-sm text-slate-700 italic whitespace-pre-line line-clamp-3">"{request.program_description}"</p>
                          </div>
                        )}
                        <Button variant="secondary" size="sm" className="h-7 w-full text-xs" onClick={() => setRequestNotesOpen(true)}>
                          <FileText className="h-3.5 w-3.5 mr-1" /> Volledige aanvraag lezen
                        </Button>
                      </div>
                    )}
                    {(hasCatering || (request as any).guest_names || (request as any).dietary_notes) && (
                      <div className="border-t pt-2">
                        <Button variant="outline" size="sm" className="w-full" onClick={() => setGuestDialogOpen(true)}>
                          <Users className="h-4 w-4 mr-2" /> Groep & wensen bewerken
                        </Button>
                      </div>
                    )}
                  </PopoverContent>
                </Popover>

                <Dialog open={requestNotesOpen} onOpenChange={setRequestNotesOpen}>
                  <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col">
                    <DialogHeader>
                      <DialogTitle>Aanvraag van de klant</DialogTitle>
                      <DialogDescription>
                        {request.customer_name}{request.customer_company ? ` · ${request.customer_company}` : ""} · {request.number_of_people} personen
                      </DialogDescription>
                    </DialogHeader>
                    <div className="flex-1 min-h-0 overflow-y-auto -mx-6 px-6 space-y-5">
                      {request.general_notes && (
                        <section>
                          <p className="text-[10px] uppercase tracking-wide text-slate-500 font-medium mb-1.5">Notities</p>
                          <div className="rounded-md border bg-slate-50 p-4 text-[15px] leading-relaxed text-slate-800 whitespace-pre-wrap break-words">
                            {request.general_notes}
                          </div>
                        </section>
                      )}
                      {request.program_description && (
                        <section>
                          <p className="text-[10px] uppercase tracking-wide text-slate-500 font-medium mb-1.5">Omschrijving</p>
                          <div className="rounded-md border bg-slate-50 p-4 text-[15px] leading-relaxed text-slate-800 whitespace-pre-wrap break-words">
                            {request.program_description}
                          </div>
                        </section>
                      )}
                    </div>
                    <DialogFooter className="gap-2 sm:gap-0">
                      <Button variant="outline" onClick={() => { setRequestNotesOpen(false); setEditDetailsOpen(true); }}>
                        <Pencil className="h-4 w-4 mr-2" /> Bewerken
                      </Button>
                      <Button onClick={() => setRequestNotesOpen(false)}>Sluiten</Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>

                {/* Logies */}
                <Popover>
                  <PopoverTrigger asChild>
                    <button className="text-left rounded-lg border bg-card hover:bg-accent/30 transition-colors p-3 flex items-start gap-2.5 min-w-0">
                      <Hotel className={cn("h-4 w-4 mt-0.5 shrink-0", linkedAccommodation ? "text-indigo-600" : "text-slate-400")} />
                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] uppercase tracking-wide text-slate-500 font-medium">Logies</p>
                        {linkedAccommodation ? (
                          <>
                            <p className="text-sm font-medium truncate">
                              {linkedAccommodation.status === "submitted" ? "Nieuw" :
                               linkedAccommodation.status === "processing" ? "In behandeling" :
                               linkedAccommodation.status === "quoted" ? "Offertes verstuurd" :
                               linkedAccommodation.status === "accepted" ? "Geaccepteerd" :
                               linkedAccommodation.status}
                            </p>
                            <p className="text-xs text-slate-500 truncate">{linkedAccommodation.number_of_guests} gasten</p>
                          </>
                        ) : datesArr.length > 1 ? (
                          <>
                            <p className="text-sm font-medium text-primary">Nog regelen</p>
                            <p className="text-xs text-slate-500">Meerdaags programma</p>
                          </>
                        ) : (
                          <>
                            <p className="text-sm font-medium text-slate-500">Niet nodig</p>
                            <p className="text-xs text-slate-500">1-daags programma</p>
                          </>
                        )}
                      </div>
                      <ChevronRight className="h-3.5 w-3.5 text-slate-300 mt-1" />
                    </button>
                  </PopoverTrigger>
                  <PopoverContent align="start" className="w-80 space-y-2">
                    {linkedAccommodation ? (
                      <>
                        <div className="flex items-center gap-2 text-sm">
                          <Calendar className="h-4 w-4 text-slate-400" />
                          {format(new Date(linkedAccommodation.arrival_date), "d MMM", { locale: nl })} – {format(new Date(linkedAccommodation.departure_date), "d MMM yyyy", { locale: nl })}
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                          <Users className="h-4 w-4 text-slate-400" /> {linkedAccommodation.number_of_guests} gasten
                        </div>
                        {selectedAccommodationQuote?.customer_terms_accepted_at && (
                          <div className="rounded-md border border-emerald-200 bg-emerald-50 p-2 text-xs text-emerald-900">
                            <div className="flex items-center gap-1.5 font-medium">
                              <ShieldCheck className="h-3.5 w-3.5" /> Deel-akkoord vastgelegd
                            </div>
                            <div className="mt-0.5 text-emerald-800">
                              {format(new Date(selectedAccommodationQuote.customer_terms_accepted_at), "d MMM yyyy 'om' HH:mm", { locale: nl })}
                              {selectedAccommodationQuote.customer_signature_name && (
                                <> · door <span className="font-medium">{selectedAccommodationQuote.customer_signature_name}</span></>
                              )}
                            </div>
                          </div>
                        )}
                        {selectedAccommodationQuote && !selectedAccommodationQuote.customer_terms_accepted_at && (
                          <div className="rounded-md border border-amber-200 bg-amber-50 p-2 text-xs text-amber-900">
                            <div className="flex items-center gap-1.5 font-medium">
                              <AlertTriangle className="h-3.5 w-3.5" /> Geen deel-akkoord (legacy)
                            </div>
                            <div className="mt-0.5 text-amber-800">
                              Bevestig de voorwaarden bij het eindakkoord of vraag de klant opnieuw.
                            </div>
                          </div>
                        )}
                        <Button variant="outline" size="sm" className="w-full" asChild>
                          <Link to={`/admin/logies/${linkedAccommodation.id}`}>Logiespagina openen</Link>
                        </Button>
                      </>
                    ) : datesArr.length > 1 ? (
                      <>
                        <p className="text-sm text-muted-foreground">Meerdaags programma — wil je logies regelen?</p>
                        <Button size="sm" className="w-full" onClick={() => setCreateAccommodationOpen(true)}>
                          <Plus className="h-4 w-4 mr-2" /> Logiesaanvraag maken
                        </Button>
                      </>
                    ) : (
                      <p className="text-sm text-muted-foreground">Programma is 1-daags, geen logies nodig.</p>
                    )}
                  </PopoverContent>
                </Popover>

                {/* Activiteiten-status */}
                <Popover>
                  <PopoverTrigger asChild>
                    <button className="text-left rounded-lg border bg-card hover:bg-accent/30 transition-colors p-3 flex items-start gap-2.5 min-w-0">
                      <FileText className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] uppercase tracking-wide text-slate-500 font-medium">Activiteiten</p>
                        <p className="text-sm font-medium">{items.length} totaal</p>
                        <p className="text-xs text-slate-500 flex gap-2 mt-0.5">
                          <span className="text-green-700">✓ {statusSummary.confirmed}</span>
                          <span className="text-amber-700">⏳ {statusSummary.pending}</span>
                          {statusSummary.unavailable > 0 && <span className="text-red-700">✕ {statusSummary.unavailable}</span>}
                        </p>
                      </div>
                      <ChevronRight className="h-3.5 w-3.5 text-slate-300 mt-1" />
                    </button>
                  </PopoverTrigger>
                  <PopoverContent align="start" className="w-64 space-y-1.5">
                    <h4 className="text-sm font-semibold mb-1">Activiteiten status</h4>
                    <div className="flex items-center justify-between text-sm"><span className="text-slate-600">In afwachting</span><Badge variant="outline">{statusSummary.pending}</Badge></div>
                    <div className="flex items-center justify-between text-sm"><span className="text-slate-600">Bevestigd</span><Badge className="bg-green-100 text-green-800">{statusSummary.confirmed}</Badge></div>
                    <div className="flex items-center justify-between text-sm"><span className="text-slate-600">Niet beschikbaar</span><Badge className="bg-red-100 text-red-800">{statusSummary.unavailable}</Badge></div>
                    <div className="flex items-center justify-between text-sm"><span className="text-slate-600">Alternatief</span><Badge className="bg-amber-100 text-amber-800">{statusSummary.alternative}</Badge></div>
                    <div className="flex items-center justify-between text-sm"><span className="text-slate-600">Geannuleerd</span><Badge className="bg-slate-100 text-slate-800">{statusSummary.cancelled}</Badge></div>
                    <Separator className="my-1.5" />
                    <div className="flex items-center justify-between text-sm font-semibold"><span>Totaal</span><span>{items.length}</span></div>
                  </PopoverContent>
                </Popover>
              </div>
            );
          })()}

          {/* Partner Conflict Detection */}
          <AdminPartnerConflictBanner
            items={items.map(item => ({
              id: item.id,
              block_name: item.block_name,
              provider_id: item.provider_id,
              provider_name: item.provider_name,
              day_index: item.day_index,
            }))}
            selectedDates={request.selected_dates as string[]}
          />

          <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-4">
            <TabsList>
              <TabsTrigger value="activiteiten">Activiteiten</TabsTrigger>
              <TabsTrigger value="financien">Financiën</TabsTrigger>
              <TabsTrigger value="communicatie">Communicatie</TabsTrigger>
              <TabsTrigger value="documenten">Documenten</TabsTrigger>
              <TabsTrigger value="notificaties">Notificaties</TabsTrigger>
              <TabsTrigger value="geschiedenis">Geschiedenis</TabsTrigger>
            </TabsList>


            {/* Tab: Activiteiten */}
            <TabsContent value="activiteiten">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0">
                  <div>
                    <CardTitle>Activiteiten</CardTitle>
                    <CardDescription>
                      {isQuoteMode 
                        ? "Beheer de activiteiten en prijzen in deze offerte"
                        : "Alle activiteiten in dit programma"
                      }
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <Button variant="outline" onClick={() => setAiProgramOpen(true)}>
                      <Sparkles className="h-4 w-4 mr-2" />
                      AI Programma
                    </Button>
                    <Button variant="outline" onClick={() => setApplyTemplateOpen(true)}>
                      <Layers className="h-4 w-4 mr-2" />
                      Template toepassen
                    </Button>
                    <Button variant="outline" onClick={() => setCopyFromProgramOpen(true)}>
                      <Copy className="h-4 w-4 mr-2" />
                      Kopieer programma
                    </Button>
                    {items.length > 0 && (
                      <>
                        <Button variant="outline" onClick={() => setSyncBlocksOpen(true)}>
                          <RefreshCw className="h-4 w-4 mr-2" />
                          Synchroniseer bouwstenen
                        </Button>
                        <Button variant="outline" onClick={() => setSaveAsTemplateOpen(true)}>
                          <Save className="h-4 w-4 mr-2" />
                          Opslaan als template
                        </Button>
                      </>
                    )}
                    <Button variant="outline" onClick={() => setAddCostOpen(true)}>
                      <Euro className="h-4 w-4 mr-2" />
                      Kosten toevoegen
                    </Button>
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() => {
                              const activeItems = items.filter(i => i.day_index >= 0);
                              downloadAllEvents(
                                activeItems.map(i => ({
                                  id: i.id,
                                  block_name: i.block_name,
                                  provider_name: i.provider_name,
                                  day_index: i.day_index,
                                  confirmed_time: i.confirmed_time,
                                  proposed_time: i.proposed_time,
                                  preferred_time: i.preferred_time,
                                  duration: i.duration,
                                })),
                                request.selected_dates as string[],
                                request.number_of_people,
                                request.customer_name || "programma"
                              );
                            }}
                          >
                            <CalendarPlus className="h-4 w-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Exporteer naar agenda</TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                    {items.filter(i => i.day_index >= 0).length > 0 && (
                      <Button
                        variant="outline"
                        className="text-destructive hover:text-destructive"
                        onClick={async () => {
                          const activeItems = items.filter(i => i.day_index >= 0);
                          const { error } = await supabase
                            .from("program_request_items")
                            .delete()
                            .in("id", activeItems.map(i => i.id));
                          if (!error) {
                            toast.success(`${activeItems.length} activiteiten verwijderd`);
                            fetchRequestData();
                          } else {
                            toast.error("Fout bij leegmaken");
                          }
                        }}
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Alles verwijderen
                      </Button>
                    )}
                    <Button variant="outline" onClick={() => setAddCustomItemOpen(true)}>
                      <Plus className="h-4 w-4 mr-2" />
                      Maatwerk-item
                    </Button>
                    <Button onClick={() => setAddActivityOpen(true)}>
                      <Plus className="h-4 w-4 mr-2" />
                      Activiteit toevoegen
                    </Button>
                  </div>
                </CardHeader>
                 <CardContent className="p-0">
                 <details className="group border-b bg-muted/20 px-4 py-2 text-xs text-muted-foreground [&_summary::-webkit-details-marker]:hidden">
                   <summary className="flex cursor-pointer items-center gap-2 select-none">
                     <Info className="h-3.5 w-3.5" />
                     <span className="font-medium">Wat betekenen de statussen?</span>
                     <span className="ml-auto text-[11px] opacity-70 group-open:hidden">tonen</span>
                     <span className="ml-auto text-[11px] opacity-70 hidden group-open:inline">verbergen</span>
                   </summary>
                   <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] leading-tight">
                     <LegendPill className="bg-blue-50 text-blue-700 border-blue-200/70">Wacht op aanbieder</LegendPill>
                     <span>aanbieder moet nog reageren</span>
                     <LegendPill className="bg-amber-50 text-amber-700 border-amber-200/70">Wacht op klant-akkoord</LegendPill>
                     <span>klant moet nog akkoord geven</span>
                     <LegendPill className="bg-amber-50 text-amber-700 border-amber-200/70">Wacht op klant (nieuwe prijs)</LegendPill>
                     <span>prijs aangepast — wacht op klant</span>
                     <LegendPill className="bg-emerald-50 text-emerald-700 border-emerald-200/70">Klant akkoord</LegendPill>
                     <span>bevestigd door klant</span>
                     <LegendPill className="bg-slate-50 text-slate-500 border-slate-200">Geannuleerd</LegendPill>
                     <span className="w-full border-t pt-2 mt-1 text-muted-foreground">
                       <span className="inline-flex items-center gap-1 mr-2 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-slate-600">
                         <Send className="h-2.5 w-2.5" /> Nog naar partner
                       </span>
                       chip = onderdeel is nog niet naar de aanbieder gestuurd.
                     </span>
                   </div>
                 </details>
                 <div className="overflow-x-auto">
                     <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Activiteit</TableHead>
                          <TableHead>Partner</TableHead>
                          <TableHead>Tijd</TableHead>
                          {isQuoteMode ? (
                            <>
                              <TableHead>Status</TableHead>
                              <TableHead>Deelnemers</TableHead>
                              <TableHead>Prijs (aanpasbaar)</TableHead>
                              <TableHead className="w-[80px]"></TableHead>
                            </>
                          ) : (
                            <>
                              <TableHead>Status</TableHead>
                              <TableHead>Prijs</TableHead>
                              <TableHead>Factuur</TableHead>
                              <TableHead className="w-[80px]">Acties</TableHead>
                            </>
                          )}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {(() => {
                          const programItems = items.filter(item => item.day_index >= 0 && !isCancelledItem(item));
                          const dayGroups = programItems.reduce<Record<number, typeof programItems>>((acc, item) => {
                            if (!acc[item.day_index]) acc[item.day_index] = [];
                            acc[item.day_index].push(item);
                            return acc;
                          }, {});
                          const sortedDays = Object.keys(dayGroups).map(Number).sort((a, b) => a - b);
                          const dates = (request.selected_dates as string[]) || [];
                          const totalColumns = isQuoteMode ? 7 : 7;

                          return sortedDays.flatMap((dayIdx) => {
                            const dayDate = dates[dayIdx] ? format(new Date(dates[dayIdx]), "EEE d MMM", { locale: nl }) : null;
                            const dayLabel = `Dag ${dayIdx + 1}${dayDate ? ` — ${dayDate}` : ""}`;
                            const dayItems = sortByEffectiveTime(dayGroups[dayIdx] as any[]) as typeof dayGroups[number];

                            return [
                              <TableRow key={`day-header-${dayIdx}`} className="bg-muted/40 hover:bg-muted/40">
                                <TableCell colSpan={totalColumns} className="py-2 px-4">
                                  <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                    {dayLabel}
                                  </span>
                                </TableCell>
                              </TableRow>,
                              ...dayItems.map((item) => {
                                const statusInfo = itemStatusConfig[item.status];
                                const hasCustomerApproval = !!(item.customer_accepted_at || item.customer_approved_at);
                                const showWaitingForCustomer = (item.status === "confirmed" || item.status === "alternative") && !item.skip_partner_notification && !hasCustomerApproval;
                                const numDaysForItem = getNumberOfDays(request?.selected_dates);
                                const priceChangeWaitingCustomer =
                                  !item.customer_accepted_at &&
                                  (item.status === "confirmed" || item.status === "alternative") &&
                                  hasOpenAdminPriceChange(item as any, item.override_people ?? request.number_of_people, numDaysForItem);
                                const changeKind = pendingChangeKind(item as any);
                                const changeChip = pendingChangeChipLabel(item as any);
                                return (
                                  <TableRow
                                    key={item.id}
                                    className={cn(
                                      "group",
                                      changeKind === "removed" && "opacity-60 line-through decoration-amber-600/70 bg-amber-50/40",
                                      changeKind === "added" && "bg-emerald-50/40",
                                      changeKind === "changed" && "bg-amber-50/40",
                                      changeKind && "border-l-4",
                                      changeKind === "added" ? "border-l-emerald-500" : changeKind ? "border-l-amber-500" : undefined,
                                    )}
                                  >

                                    <TableCell>
                                      <div>
                                        <div className="font-medium flex items-center gap-1.5">
                                          {item.block_name}
                                          {item.is_custom_quote && (
                                            <span className="text-[10px] uppercase tracking-wide px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-200">
                                              Maatwerk
                                            </span>
                                          )}
                                          {partnerHandlingOf(item) !== "quote" && (
                                            <span
                                              className="text-[10px] uppercase tracking-wide px-1.5 py-0.5 rounded bg-sky-100 text-sky-800 border border-sky-200"
                                              title={PARTNER_HANDLING_LABELS[partnerHandlingOf(item)].help}
                                            >
                                              {PARTNER_HANDLING_LABELS[partnerHandlingOf(item)].admin}
                                            </span>
                                          )}
                                          {billingRouteOf(item) !== "bureau" && (
                                            <span
                                              className="text-[10px] uppercase tracking-wide px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200"
                                              title={BILLING_ROUTE_LABELS[billingRouteOf(item)].help}
                                            >
                                              {BILLING_ROUTE_LABELS[billingRouteOf(item)].admin}
                                            </span>
                                          )}
                                        </div>
                                        {changeChip && (
                                          <button
                                            type="button"
                                            onClick={() => setPublishDialogOpen(true)}
                                            className={cn(
                                              "mt-1 inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-medium no-underline",
                                              changeKind === "added"
                                                ? "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                                                : "border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100",
                                            )}
                                            title="Nog niet doorgevoerd — klik om te publiceren"
                                          >
                                            <Send className="h-2.5 w-2.5" />
                                            {changeChip}
                                          </button>
                                        )}
                                        <div className="text-xs text-slate-500">{item.block_category}</div>

                                        {item.is_custom_quote && item.custom_briefing && (
                                          <div className="text-xs text-amber-800/80 italic mt-1 line-clamp-2" title={item.custom_briefing}>
                                            Briefing: {item.custom_briefing}
                                          </div>
                                        )}
                                        {item.partner_dismissed_at && (
                                          <div className="mt-1 text-xs rounded border border-slate-300 bg-slate-50 px-2 py-1 flex items-start gap-2">
                                            <span className="font-medium text-slate-700 shrink-0">Partner: geen factuur</span>
                                            <span className="text-slate-600 flex-1 min-w-0">{item.partner_dismissed_reason || "Geen reden opgegeven"}</span>
                                            <button
                                              type="button"
                                              className="text-[11px] underline text-slate-600 hover:text-slate-900"
                                              onClick={async () => {
                                                await supabase
                                                  .from("program_request_items")
                                                  .update({ partner_dismissed_at: null, partner_dismissed_reason: null })
                                                  .eq("id", item.id);
                                                fetchRequestData();
                                              }}
                                            >
                                              Heropen
                                            </button>
                                          </div>
                                        )}
                                        {item.admin_price_notes && (
                                          <div className="text-xs text-muted-foreground italic mt-1">{item.admin_price_notes}</div>
                                        )}
                                        {isTicketItem(item) && (
                                          <TicketBookingInline
                                            item={{
                                              id: item.id,
                                              block_id: item.block_id,
                                              block_name: item.block_name,
                                              day_index: item.day_index,
                                              booking_reference: item.booking_reference ?? null,
                                              booking_document_path: item.booking_document_path ?? null,
                                              booking_group_id: item.booking_group_id ?? null,
                                            }}
                                            siblings={items
                                              .filter((s) => isTicketItem(s))
                                              .map((s) => ({
                                                id: s.id,
                                                block_id: s.block_id,
                                                block_name: s.block_name,
                                                day_index: s.day_index,
                                                booking_reference: s.booking_reference ?? null,
                                                booking_document_path: s.booking_document_path ?? null,
                                                booking_group_id: s.booking_group_id ?? null,
                                              }))}
                                            requestId={request.id}
                                            onChanged={() => fetchRequestData({ silent: true })}
                                          />
                                        )}
                                        {isBureauExecutionItem(item) && (
                                          <BureauExecutionInline
                                            item={{
                                              id: item.id,
                                              block_name: item.block_name,
                                              bureau_guide_name: item.bureau_guide_name ?? null,
                                              bureau_guide_contact: item.bureau_guide_contact ?? null,
                                              bureau_arranged_at: item.bureau_arranged_at ?? null,
                                              bureau_arranged_notes: item.bureau_arranged_notes ?? null,
                                            }}
                                            onChanged={() => fetchRequestData({ silent: true })}
                                          />
                                        )}
                                      </div>

                                    </TableCell>
                                    <TableCell>
                                      <Link 
                                        to={`/admin/partners/${item.provider_id}`}
                                        className="text-primary hover:underline"
                                      >
                                        {item.provider_name}
                                      </Link>
                                    </TableCell>
                                    <TableCell>
                                      {(() => {
                                        const activeTime = item.confirmed_time || item.proposed_time || item.preferred_time;
                                        const isConfirmed = !!item.confirmed_time;
                                        const isProposal = !item.confirmed_time && !!item.proposed_time;
                                        const hasPendingTime = item.pending_preferred_time != null;
                                        const displayTime = hasPendingTime ? item.pending_preferred_time : activeTime;
                                        // Toon "was: X" alleen bij een echt klant-tegenvoorstel.
                                        // Niet meer bij admin-sync-verschillen (Fase 4b).
                                        const showOriginal = isProposal && item.preferred_time && item.preferred_time !== item.proposed_time;

                                        const handleSaveTime = async (time: string | null) => {
                                          // Pending-change flow: schrijf naar pending_preferred_time,
                                          // niet direct naar live kolommen. Wordt pas gepubliceerd
                                          // (en gecommuniceerd) na klik op "Publiceer & notificeer".
                                          // Vergelijken met de ACTIEF getoonde tijd (confirmed/voorstel/
                                          // preferred): zo blijft een admin-correctie die teruggaat naar
                                          // de oorspronkelijke wenstijd bewaard en overruled hij het
                                          // openstaande voorstel.
                                          const clearPending = time === activeTime || (time === null && !activeTime);

                                          const updatePayload: Record<string, unknown> = clearPending
                                            ? {
                                                pending_preferred_time: null,
                                                pending_changed_at: null,
                                              }
                                            : {
                                                pending_preferred_time: time,
                                                pending_changed_at: new Date().toISOString(),
                                              };
                                          const { error } = await supabase
                                            .from("program_request_items")
                                            .update(updatePayload as never)
                                            .eq("id", item.id);
                                          if (error) {
                                            console.error("Fout bij opslaan tijd:", error);
                                            toast.error(`Fout bij opslaan tijd: ${error.message}`);
                                          } else {
                                            toast.success(
                                              clearPending
                                                ? "Wijziging teruggedraaid"
                                                : `Tijd ${time} klaargezet (nog niet gepubliceerd)`,
                                            );
                                            fetchRequestData({ silent: true });
                                          }
                                        };

                                        return (
                                          <div className="space-y-0.5">
                                            <div className="flex items-center gap-1">
                                              <Input
                                                type="time"
                                                defaultValue={displayTime || ""}
                                                key={`${item.id}-${displayTime || "empty"}`}
                                                className={cn(
                                                  "h-8 w-[110px] tabular-nums text-sm",
                                                  isConfirmed && !hasPendingTime && "border-green-500/50 text-green-700 font-medium",
                                                  isProposal && !hasPendingTime && "border-orange-400/60 text-orange-700",
                                                  hasPendingTime && "border-amber-500 bg-amber-50 text-amber-900 font-medium",
                                                  !displayTime && "border-dashed border-muted-foreground/30 text-muted-foreground",
                                                )}
                                                onBlur={(e) => {
                                                  const val = e.target.value;
                                                  if (val === (displayTime || "")) return;
                                                  handleSaveTime(val || null);
                                                }}
                                                onKeyDown={(e) => {
                                                  if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                                                  if (e.key === "Escape") {
                                                    (e.target as HTMLInputElement).value = displayTime || "";
                                                    (e.target as HTMLInputElement).blur();
                                                  }
                                                }}
                                              />
                                              {hasPendingTime && (
                                                <span className="text-[10px] text-amber-700" title={`Live: ${activeTime || "—"}`}>
                                                  ongepubliceerd
                                                </span>
                                              )}
                                              {isProposal && (
                                                <TooltipProvider>
                                                  <Tooltip>
                                                    <TooltipTrigger asChild>
                                                      <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-7 w-7 text-green-600 hover:text-green-700 hover:bg-green-50"
                                                        onClick={() => handleSaveTime(item.proposed_time!)}
                                                      >
                                                        <Check className="h-3.5 w-3.5" />
                                                      </Button>
                                                    </TooltipTrigger>
                                                    <TooltipContent>Accepteer voorstel {item.proposed_time}</TooltipContent>
                                                  </Tooltip>
                                                </TooltipProvider>
                                              )}
                                            </div>
                                            {isProposal && (
                                              <div className="text-[10px] text-orange-600 leading-tight">voorstel klant</div>
                                            )}
                                            {(item as any).customer_counter_time && (item as any).customer_counter_time !== activeTime && (
                                              <MicroPill tone="purple" className="mt-0.5">
                                                Klant stelt voor: {(item as any).customer_counter_time}
                                              </MicroPill>
                                            )}
                                            {showOriginal && (
                                              <div className="text-[10px] text-muted-foreground line-through leading-tight">
                                                was: {item.preferred_time}
                                              </div>
                                            )}
                                          </div>
                                        );
                                      })()}
                                    </TableCell>
                                    
                                    {isQuoteMode ? (
                                      <>
                                        <TableCell>
                                          <div className="flex flex-col gap-1 items-start">
                                            <ItemDisplayStatusBadge
                                              audience="admin"
                                              status={deriveItemDisplayStatus(item as any, {
                                                programPeople: request.number_of_people,
                                                numberOfDays: numDaysForItem,
                                                quoteStatus: request.quote_status ?? null,
                                                audience: "admin",
                                              })}
                                            />
                                            {(() => {
                                              if (isBureauItem(item)) return null;
                                              if (item.status === "cancelled") return null;
                                              const sendPhase = getItemSendPhase(item, request);
                                              if (sendPhase === "klaar_voor_partner" || sendPhase === "wacht_op_klant") {
                                                return (
                                                  <span className="inline-flex items-center self-start gap-1 whitespace-nowrap rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium leading-tight text-slate-600 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-400">
                                                    <Send className="h-2.5 w-2.5" />
                                                    Nog naar partner
                                                  </span>
                                                );
                                              }
                                              if (sendPhase === "verstuurd" && item.status === "pending") {
                                                // Hoofdbadge zegt al "Wacht op aanbieder" — alleen de override-knop
                                                // tonen zodat admin handmatig kan ingrijpen als de partner niet reageert.
                                                return (
                                                  <OverrideItemStatusButton
                                                    itemId={item.id}
                                                    blockName={item.block_name}
                                                    providerName={item.provider_name}
                                                    onDone={() => fetchRequestData({ silent: true })}
                                                  />
                                                );
                                              }
                                              return null;
                                            })()}
                                          </div>
                                        </TableCell>

                                        <TableCell>
                                          <input
                                            type="number"
                                            min={1}
                                            className={cn(
                                              "w-16 h-8 text-sm text-center rounded border bg-background px-1",
                                              item.override_people != null && item.override_people !== request.number_of_people
                                                ? "border-orange-400 text-orange-700 font-medium"
                                                : "border-input"
                                            )}
                                            placeholder={String(request.number_of_people)}
                                            defaultValue={item.pending_override_people ?? item.override_people ?? ""}
                                            onBlur={async (e) => {
                                              const val = e.target.value ? parseInt(e.target.value, 10) : null;
                                              const current = item.pending_override_people ?? item.override_people;
                                              if (val === current) return;
                                              // Pending-change flow: live waarde blijft; portal toont nog niets,
                                              // pas zichtbaar na klik op "Publiceer & notificeer".
                                              const patch =
                                                val === item.override_people
                                                  ? { pending_override_people: null, pending_changed_at: null }
                                                  : {
                                                      pending_override_people: val,
                                                      pending_changed_at: new Date().toISOString(),
                                                    };
                                              const { error } = await supabase
                                                .from("program_request_items")
                                                .update(patch)
                                                .eq("id", item.id);
                                              if (error) {
                                                toast.error("Fout bij opslaan deelnemers");
                                              } else {
                                                toast.success("Wijziging klaargezet — publiceer om door te voeren");
                                                fetchRequestData({ silent: true });
                                              }
                                            }}

                                          />
                                        </TableCell>
                                        <TableCell>
                                          <div className="flex flex-col gap-1 items-start">
                                            <AdminQuotePriceEditor
                                              originalPrice={item.quoted_price}
                                              overridePrice={item.admin_price_override}
                                              priceNotes={item.admin_price_notes}
                                              numberOfPeople={item.override_people ?? request.number_of_people}
                                              numberOfDays={getNumberOfDays(request?.selected_dates)}
                                              priceType={item.price_type === "total" ? "total" : item.price_type === "per_person_per_day" ? "per_person_per_day" : "per_person"}
                                              hasOpenAdminPriceChange={hasOpenAdminPriceChange(item as any, item.override_people ?? request.number_of_people, getNumberOfDays(request?.selected_dates))}
                                              partnerConfirmed={item.status === "confirmed" || item.status === "accepted"}
                                              onSave={(price, notes, pt) => handleItemPriceUpdate(item.id, price, notes, pt)}
                                              onSyncTotalToOverride={async (newTotal) => {
                                                try {
                                                  const { data, error } = await supabase.functions.invoke("notify-partner-headcount-change", {
                                                    body: { item_id: item.id, origin: window.location.origin },
                                                  });
                                                  if (error) throw error;
                                                  const formatted = `€${newTotal.toLocaleString("nl-NL", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
                                                  if ((data as any)?.email_skipped === "not_customer_approved") {
                                                    toast.success(`Totaal aangepast naar ${formatted} — geen mail, klant heeft dit onderdeel nog niet goedgekeurd`);
                                                  } else {
                                                    toast.success(`Totaal aangepast naar ${formatted} en partner geïnformeerd`);
                                                  }
                                                  fetchRequestData({ silent: true });
                                                } catch (err) {
                                                  console.error(err);
                                                  toast.error("Aanpassen mislukt — probeer opnieuw");
                                                }
                                              }}
                                            />
                                          </div>
                                        </TableCell>
                                        <TableCell>
                                          <div className="flex items-center gap-1">
                                            {(() => {
                                              if (item.status === "cancelled") return null;
                                              if (isBureauItem(item)) return null;
                                              const phase = getItemSendPhase(item, request);
                                              const displayStatus = deriveItemDisplayStatus(item as any, {
                                                programPeople: request.number_of_people,
                                                numberOfDays: numDaysForItem,
                                                quoteStatus: request.quote_status ?? null,
                                                audience: "admin",
                                              });

                                              type ActionDef = {
                                                icon: React.ComponentType<{ className?: string }>;
                                                title: string;
                                                onClick: () => void;
                                                className: string;
                                              };
                                              let action: ActionDef | null = null;

                                              if (displayStatus === "niet_beschikbaar") {
                                                action = {
                                                  icon: RefreshCw,
                                                  title: "Vraag opnieuw — stuur deze aanvraag opnieuw naar de partner",
                                                  onClick: () => handleSendSingleItemToPartner(item),
                                                  className: "border-amber-300 bg-amber-50 text-amber-700 hover:bg-amber-100",
                                                };
                                              } else if (phase === "klaar_voor_partner") {
                                                action = {
                                                  icon: Send,
                                                  title: "Verstuur — stuur dit onderdeel naar de partner",
                                                  onClick: () => handleSendSingleItemToPartner(item),
                                                  className: "border-primary/40 bg-primary/5 text-primary hover:bg-primary/10",
                                                };
                                              } else if (phase === "wacht_op_klant") {
                                                action = {
                                                  icon: Send,
                                                  title: "Verstuur (forceer) — naar partner sturen vóór formeel klantakkoord",
                                                  onClick: () => handleSendSingleItemToPartner(item),
                                                  className: "border-amber-300 bg-amber-50 text-amber-700 hover:bg-amber-100",
                                                };
                                              } else if (
                                                phase === "verstuurd" &&
                                                (displayStatus === "wacht_op_klant" ||
                                                  displayStatus === "wacht_op_partner" ||
                                                  displayStatus === "klant_akkoord_wacht_partner" ||
                                                  displayStatus === "tegenvoorstel_klant")
                                              ) {
                                                // De aanvraag is al naar de partner gestuurd, maar die heeft nog
                                                // niet bevestigd (ook ná klantakkoord of bij een tegenvoorstel).
                                                // Een herinnering verstuurt dezelfde aanvraag opnieuw met
                                                // "Herinnering:" in het onderwerp.
                                                action = {
                                                  icon: BellRing,
                                                  title: "Herinner partner — de aanvraag is verstuurd maar nog niet bevestigd",
                                                  onClick: () => handleSendSingleItemToPartner(item),
                                                  className: "border-blue-300 bg-blue-50 text-blue-700 hover:bg-blue-100",
                                                };
                                              } else if (
                                                displayStatus === "geaccepteerd" ||
                                                displayStatus === "uitgevoerd" ||
                                                displayStatus === "prijs_gewijzigd"
                                              ) {
                                                action = {
                                                  icon: Eye,
                                                  title: "Bekijk onderdeel-details",
                                                  onClick: () => setEditingItem(item),
                                                  className: "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100",
                                                };
                                              }

                                              if (!action) return null;
                                              const ActionIcon = action.icon;
                                              return (
                                                <TooltipProvider>
                                                  <Tooltip>
                                                    <TooltipTrigger asChild>
                                                      <button
                                                        type="button"
                                                        onClick={action.onClick}
                                                        aria-label={action.title}
                                                        className={cn(
                                                          "inline-flex h-7 w-7 items-center justify-center rounded-md border transition-colors",
                                                          action.className,
                                                        )}
                                                      >
                                                        <ActionIcon className="h-3.5 w-3.5" />
                                                      </button>
                                                    </TooltipTrigger>
                                                    <TooltipContent>{action.title}</TooltipContent>
                                                  </Tooltip>
                                                </TooltipProvider>
                                              );
                                            })()}
                                            <Button
                                              variant="ghost"
                                              size="icon"
                                              onClick={() => setEditingItem(item)}
                                              className="h-8 w-8"
                                            >
                                              <Pencil className="h-4 w-4" />
                                            </Button>
                                            <Button
                                              variant="ghost"
                                              size="icon"
                                              onClick={() => handleDuplicateItem(item)}
                                              className="h-8 w-8"
                                              title="Dupliceer onderdeel"
                                            >
                                              <Copy className="h-4 w-4" />
                                            </Button>
                                            <ItemEmailLogPopover itemId={item.id} itemName={item.block_name || undefined} requestId={request.id} />
                                            <Button
                                              variant="ghost"
                                              size="icon"
                                              className={cn(
                                                "h-8 w-8",
                                                item.pending_marked_for_removal
                                                  ? "text-amber-600 hover:text-amber-700"
                                                  : "text-destructive hover:text-destructive",
                                              )}
                                              title={
                                                item.pending_marked_for_removal
                                                  ? "Markering verwijderen ongedaan maken"
                                                  : "Markeer voor verwijdering — er wordt nu geen mail verstuurd. Bij 'Publiceer wijzigingen' kies je of de partner geïnformeerd wordt."
                                              }
                                              onClick={async () => {
                                                const next = !item.pending_marked_for_removal;
                                                const { error } = await supabase
                                                  .from("program_request_items")
                                                  .update({ pending_marked_for_removal: next })
                                                  .eq("id", item.id);
                                                if (error) {
                                                  toast.error("Kon markering niet bijwerken");
                                                  return;
                                                }
                                                toast.success(
                                                  next
                                                    ? "Gemarkeerd voor verwijdering — geen mail verstuurd. Kies bij 'Publiceer wijzigingen' of de partner geïnformeerd wordt."
                                                    : "Markering ongedaan gemaakt",
                                                );
                                                fetchRequestData();
                                              }}
                                            >
                                              {item.pending_marked_for_removal ? (
                                                <Undo2 className="h-4 w-4" />
                                              ) : (
                                                <Trash2 className="h-4 w-4" />
                                              )}
                                            </Button>

                                          </div>
                                        </TableCell>
                                      </>
                                    ) : (
                                      <>
                                        <TableCell>
                                          <div className="flex flex-col gap-1 items-start">
                                            <ItemDisplayStatusBadge
                                              audience="admin"
                                              status={deriveItemDisplayStatus(item as any, {
                                                programPeople: request.number_of_people,
                                                numberOfDays: numDaysForItem,
                                                quoteStatus: request.quote_status ?? null,
                                                audience: "admin",
                                              })}
                                            />
                                          </div>
                                        </TableCell>
                                        <TableCell>
                                          {item.quoted_price != null ? (
                                            <span className="font-medium">
                                              €{item.quoted_price.toLocaleString("nl-NL", { minimumFractionDigits: 2 })}
                                            </span>
                                          ) : item.admin_price_override != null ? (
                                            <div>
                                              <span className="font-medium">
                                                €{item.admin_price_override.toLocaleString("nl-NL", { minimumFractionDigits: 2 })}
                                              </span>
                                              <span className="text-xs text-muted-foreground ml-1">(standaard)</span>
                                            </div>
                                          ) : (
                                            <span className="text-slate-400">-</span>
                                          )}
                                        </TableCell>
                                        <TableCell>
                                          {item.invoiced_number ? (
                                            <div className="text-sm">
                                              <div className="font-medium">{item.invoiced_number}</div>
                                              <div className="text-slate-500">
                                                €{item.invoiced_amount?.toLocaleString("nl-NL", { minimumFractionDigits: 2 })}
                                              </div>
                                            </div>
                                          ) : (
                                            <span className="text-slate-400">-</span>
                                          )}
                                        </TableCell>
                                        <TableCell>
                                          <div className="flex items-center gap-1">
                                            {(() => {
                                              const phase = getItemSendPhase(item, request);
                                              if (phase !== "klaar_voor_partner" && phase !== "wacht_op_klant") return null;
                                              if (isBureauItem(item)) return null;
                                              const isWaiting = phase === "wacht_op_klant";
                                              return (
                                                <TooltipProvider>
                                                  <Tooltip>
                                                    <TooltipTrigger asChild>
                                                      <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        onClick={() => handleSendSingleItemToPartner(item)}
                                                        className={`h-8 w-8 ${isWaiting ? "text-amber-600 hover:text-amber-700" : "text-primary hover:text-primary"}`}
                                                      >
                                                        <Send className="h-4 w-4" />
                                                      </Button>
                                                    </TooltipTrigger>
                                                    <TooltipContent>
                                                      {isWaiting
                                                        ? "Stuur naar partner (klant nog niet formeel akkoord)"
                                                        : "Stuur dit onderdeel naar de partner"}
                                                    </TooltipContent>
                                                  </Tooltip>
                                                </TooltipProvider>
                                              );
                                            })()}
                                            {(() => {
                                              // Toggle "Wacht op klantgoedkeuring" voor partner-items die nog niet uit zijn.
                                              if (isBureauItem(item)) return null;
                                              if (!item.skip_partner_notification) return null;
                                              const isWaitingForCustomer = !!(item as any).awaiting_customer_for_partner_send;
                                              return (
                                                <TooltipProvider>
                                                  <Tooltip>
                                                    <TooltipTrigger asChild>
                                                      <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        onClick={async () => {
                                                          const next = !isWaitingForCustomer;
                                                          const { error } = await supabase
                                                            .from("program_request_items")
                                                            .update({ awaiting_customer_for_partner_send: next })
                                                            .eq("id", item.id);
                                                          if (error) {
                                                            toast.error("Kon vlag niet bijwerken");
                                                          } else {
                                                            toast.success(
                                                              next
                                                                ? "Partner-aanvraag wacht op klantgoedkeuring"
                                                                : "Partner-aanvraag mag nu uitgaan",
                                                            );
                                                            fetchRequestData({ silent: true });
                                                          }
                                                        }}
                                                        className={`h-8 w-8 ${isWaitingForCustomer ? "text-amber-700 bg-amber-50 hover:bg-amber-100" : "text-slate-500 hover:text-slate-700"}`}
                                                      >
                                                        <Clock className="h-4 w-4" />
                                                      </Button>
                                                    </TooltipTrigger>
                                                    <TooltipContent>
                                                      {isWaitingForCustomer
                                                        ? "Wacht op klantgoedkeuring — klik om vlag te verwijderen"
                                                        : "Markeer: wacht met partner-aanvraag tot klant heeft goedgekeurd"}
                                                    </TooltipContent>
                                                  </Tooltip>
                                                </TooltipProvider>
                                              );
                                            })()}
                                            <Button
                                              variant="ghost"
                                              size="icon"
                                              onClick={() => setEditingItem(item)}
                                              className="h-8 w-8"
                                            >
                                              <Pencil className="h-4 w-4" />
                                            </Button>
                                            <Button
                                              variant="ghost"
                                              size="icon"
                                              onClick={() => handleDuplicateItem(item)}
                                              className="h-8 w-8"
                                              title="Dupliceer onderdeel"
                                            >
                                              <Copy className="h-4 w-4" />
                                            </Button>
                                            <ItemEmailLogPopover itemId={item.id} itemName={item.block_name || undefined} requestId={request.id} />
                                            <Button
                                              variant="ghost"
                                              size="icon"
                                              className="h-8 w-8 text-destructive hover:text-destructive"
                                              title="Markeer voor verwijdering — er wordt nu geen mail verstuurd. Bij 'Publiceer wijzigingen' kies je of de partner geïnformeerd wordt."
                                              onClick={async () => {
                                                // pending_added items zijn nooit gepubliceerd → hard delete
                                                if (item.pending_added) {
                                                  const { error } = await supabase
                                                    .from("program_request_items")
                                                    .delete()
                                                    .eq("id", item.id);
                                                  if (error) toast.error("Fout bij verwijderen");
                                                  else {
                                                    toast.success("Niet-gepubliceerd onderdeel verwijderd");
                                                    fetchRequestData({ silent: true });
                                                  }
                                                  return;
                                                }
                                                // Live item → mark for removal, publish-flow verstuurt mail (opt-in)
                                                const markRemove = !item.pending_marked_for_removal;
                                                const { error } = await supabase
                                                  .from("program_request_items")
                                                  .update({
                                                    pending_marked_for_removal: markRemove,
                                                    pending_changed_at: markRemove ? new Date().toISOString() : null,
                                                  })
                                                  .eq("id", item.id);
                                                if (error) {
                                                  toast.error("Fout bij annuleren");
                                                } else {
                                                  toast.success(
                                                    markRemove
                                                      ? "Annulering klaargezet — geen mail verstuurd. Kies bij 'Publiceer wijzigingen' of de partner geïnformeerd wordt."
                                                      : "Annulering ongedaan gemaakt",
                                                  );
                                                  fetchRequestData({ silent: true });
                                                }
                                              }}
                                            >
                                              <Trash2 className="h-4 w-4" />
                                            </Button>

                                          </div>
                                        </TableCell>
                                      </>
                                    )}
                                  </TableRow>
                                );
                              }),
                            ];
                          });
                        })()}
                        {(() => {
                          const cancelled = items.filter((it) => it.day_index >= 0 && isCancelledItem(it));
                          if (cancelled.length === 0) return null;
                          const dates = (request.selected_dates as string[]) || [];
                          const totalColumns = 7;
                          return [
                            <TableRow key="cancelled-toggle" className="hover:bg-transparent">
                              <TableCell colSpan={totalColumns} className="py-2 px-4">
                                <button
                                  type="button"
                                  onClick={() => setShowCancelledItems((v) => !v)}
                                  className="text-xs text-muted-foreground underline hover:text-foreground"
                                >
                                  {showCancelledItems
                                    ? `${cancelled.length} geannuleerde onderdelen verbergen`
                                    : `${cancelled.length} geannuleerde onderdeel${cancelled.length !== 1 ? "en" : ""} tonen`}
                                </button>
                              </TableCell>
                            </TableRow>,
                            ...(showCancelledItems
                              ? cancelled.map((it) => (
                                  <TableRow key={`cancelled-${it.id}`} className="bg-muted/20 text-muted-foreground">
                                    <TableCell colSpan={totalColumns} className="py-1.5 px-4 text-xs">
                                      <span className="uppercase tracking-wide mr-2">
                                        Dag {it.day_index + 1}
                                        {dates[it.day_index]
                                          ? ` — ${format(new Date(dates[it.day_index]), "EEE d MMM", { locale: nl })}`
                                          : ""}
                                      </span>
                                      <span className="line-through">{it.block_name}</span>
                                      {it.provider_name && <span className="ml-2">· {it.provider_name}</span>}
                                      <span className="ml-2 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] text-slate-500">
                                        Geannuleerd
                                      </span>
                                    </TableCell>
                                  </TableRow>
                                ))
                              : []),
                          ];
                        })()}
                      </TableBody>

                    </Table>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Tab: Financiën */}
            <TabsContent value="financien" className="space-y-6">
              {/* Prijscontrole — items met openstaande admin-prijswijziging of inconsistentie */}
              {(() => {
                const programPeople = request?.number_of_people || 0;
                const numberOfDays = getNumberOfDays(request?.selected_dates);
                const flagged = items
                  .filter((it: any) => it.status !== "cancelled" && it.day_index !== -1)
                  .map((it: any) => {
                    const computed = getDisplayLineTotal(it as any, programPeople, numberOfDays);
                    const quoted = it.quoted_price != null ? Number(it.quoted_price) : null;
                    const delta = computed != null && quoted != null ? Math.abs(quoted - computed) : 0;
                    const openChange = hasOpenAdminPriceChange(it as any, it.override_people ?? programPeople, numberOfDays);
                    const inconsistent = quoted != null && computed != null && delta > 0.01 && it.admin_price_override != null;
                    // Verberg items waar de klant al akkoord heeft gegeven NA de laatste admin-prijswijziging
                    // — die zijn feitelijk afgehandeld; quoted_price wordt automatisch bijgewerkt door
                    // approve-quote-item / accept-quote-proposal.
                    const customerSettled = !!it.customer_accepted_at
                      && it.admin_price_override_updated_at
                      && new Date(it.customer_accepted_at).getTime() >=
                         new Date(it.admin_price_override_updated_at).getTime();
                    return { it, computed, quoted, delta, openChange, inconsistent, customerSettled };
                  })
                  .filter((row) => (row.openChange || row.inconsistent) && !row.customerSettled);

                if (flagged.length === 0) return null;

                const handleSync = async (itemId: string, computed: number | null) => {
                  if (computed == null) return;
                  try {
                    const { error } = await supabase
                      .from("program_request_items")
                      .update({
                        quoted_price: computed,
                        admin_price_override_updated_at: new Date().toISOString(),
                      })
                      .eq("id", itemId);
                    if (error) throw error;
                    toast.success("quoted_price gesynchroniseerd met admin-prijs");
                    fetchRequestData();
                  } catch (err) {
                    console.error("sync price failed", err);
                    toast.error("Kon prijs niet synchroniseren");
                  }
                };

                return (
                  <Card className="border-amber-300 dark:border-amber-800">
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center gap-2 text-amber-800 dark:text-amber-300">
                        <AlertTriangle className="h-5 w-5" />
                        Prijscontrole
                      </CardTitle>
                      <CardDescription>
                        Onderdelen met een openstaande prijswijziging of een verschil tussen
                        de berekende en de gequoteerde prijs. Gebruik 'Synchroniseer' om
                        <code className="mx-1">quoted_price</code> gelijk te zetten aan de
                        berekende waarde.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {flagged.map(({ it, computed, quoted, delta, openChange, inconsistent }) => (
                        <div key={it.id} className="flex items-center justify-between gap-3 p-3 rounded-md border bg-amber-50/50 dark:bg-amber-950/20">
                          <div className="min-w-0">
                            <p className="font-medium truncate">{it.block_name}</p>
                            <p className="text-xs text-muted-foreground">
                              {openChange && <span className="mr-2">Wacht op nieuwe bevestiging</span>}
                              {inconsistent && (
                                <span>
                                  Berekend: €{(computed ?? 0).toFixed(2)} · Gequoteerd: €{(quoted ?? 0).toFixed(2)} · Δ €{delta.toFixed(2)}
                                </span>
                              )}
                            </p>
                          </div>
                          {inconsistent && (
                            <Button size="sm" variant="outline" onClick={() => handleSync(it.id, computed)}>
                              <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
                              Synchroniseer
                            </Button>
                          )}
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                );
              })()}

              <ProformaWorksheetCard
                requestId={request.id}
                proforma={proformaState.proforma}
                lines={proformaState.lines}
                loading={proformaState.loading}
                busy={proformaState.busy}
                isAccepted={proformaState.isAccepted}
                canCreate={proformaState.canCreate}
                onCreate={() => void proformaState.create()}
                onChanged={() => {
                  void proformaState.reload();
                  fetchRequestData({ silent: true });
                }}
                items={items}
                numberOfPeople={request.number_of_people}
                selectedDates={(request.selected_dates as string[]) || []}
                bureauInvoices={bureauInvoices}
                onRegisterInvoice={() => setInvoiceDialogOpen(true)}
                isRegistered={proformaState.isRegistered}
                onForwardInvoice={(inv) =>
                  navigate(`/admin/projecten/${request.id}/factuur?action=forward&invoiceId=${inv.id}`)
                }
              />

              {/* Overige kosten (offertefase): op een project met proforma staan losse kosten op de proforma */}
              {!hasProforma && (() => {
                const extraCosts = items.filter((item) => item.day_index === -1);
                return (
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 py-3">
                      <div>
                        <CardTitle className="text-base flex items-center gap-2">
                          <Euro className="h-4 w-4" />
                          Overige kosten
                        </CardTitle>
                        <CardDescription className="text-xs">
                          Losse facturabele kosten buiten het programma
                        </CardDescription>
                      </div>
                      <Button variant="outline" size="sm" onClick={() => setAddCostOpen(true)}>
                        <Plus className="h-4 w-4 mr-2" />
                        Kosten toevoegen
                      </Button>
                    </CardHeader>
                    <CardContent className="p-0">
                      {extraCosts.length === 0 ? (
                        <div className="px-6 py-6 text-center text-sm text-muted-foreground">
                          Nog geen losse kosten geregistreerd.
                        </div>
                      ) : (
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Omschrijving</TableHead>
                              <TableHead>Toelichting</TableHead>
                              <TableHead>Bedrag</TableHead>
                              <TableHead className="w-[60px]"></TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {extraCosts.map((item) => (
                              <TableRow
                                key={item.id}
                                className="cursor-pointer hover:bg-muted/50"
                                onClick={() => setEditingCost(item)}
                              >
                                <TableCell className="font-medium">{item.block_name}</TableCell>
                                <TableCell className="text-muted-foreground text-sm">
                                  {item.admin_price_notes || "-"}
                                </TableCell>
                                <TableCell className="font-medium">
                                  €{(item.admin_price_override ?? 0).toLocaleString("nl-NL", { minimumFractionDigits: 2 })}
                                </TableCell>
                                <TableCell onClick={(e) => e.stopPropagation()}>
                                  <div className="flex items-center gap-1">
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="h-8 w-8"
                                      onClick={() => setEditingCost(item)}
                                    >
                                      <Pencil className="h-4 w-4" />
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="h-8 w-8 text-destructive hover:text-destructive"
                                      onClick={async () => {
                                        if (!confirm("Weet je zeker dat je deze kostenpost wilt verwijderen?")) return;
                                        const { error } = await supabase
                                          .from("program_request_items")
                                          .delete()
                                          .eq("id", item.id);
                                        if (error) {
                                          toast.error("Fout bij verwijderen");
                                        } else {
                                          toast.success("Kosten verwijderd");
                                          fetchRequestData();
                                        }
                                      }}
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </Button>

                                  </div>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      )}
                    </CardContent>
                  </Card>
                );
              })()}


              <div className="grid md:grid-cols-3 gap-6">
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 mb-1">
                      <Building2 className="h-4 w-4 text-muted-foreground" />
                      <h4 className="font-medium text-sm">Facturatiemodel</h4>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Bureau Vlieland factureert de klant. Partners factureren Bureau Vlieland (inkoop).
                    </p>
                  </CardContent>
                </Card>
                <div className="md:col-span-2">
                  <PurchaseInvoicesCard requestId={request.id} />
                </div>
              </div>
              <div className="grid md:grid-cols-2 gap-6">
                <RequestCompletionStatus
                  requestId={request.id}
                  status={request.status}
                  completionStatus={request.completion_status}
                  termsAcceptedAt={request.terms_accepted_at}
                  customerEmail={request.customer_email}
                  items={items}
                  outstandingAmount={calculateOutstandingAmount()}
                  quoteStatus={request.quote_status}
                  onRefresh={() => fetchRequestData({ silent: true })}
                />

                {invoiceSpec && !hasProforma && (
                <FinancialOverviewCard
                  requestId={request.id}
                  spec={invoiceSpec}
                  invoices={bureauInvoices}
                  blockVatRates={vatRateMap}
                  onRegisterInvoice={() => setInvoiceDialogOpen(true)}
                  onForwardInvoice={(inv) =>
                    navigate(
                      `/admin/projecten/${request.id}/factuur?action=forward&invoiceId=${inv.id}`
                    )
                  }
                  isQuoteMode={isQuoteMode}
                  excludedFees={(request as any).excluded_fees ?? []}
                  onToggleFee={async (key, nextExcluded) => {
                    const current: string[] = ((request as any).excluded_fees ?? []) as string[];
                    const next = nextExcluded
                      ? Array.from(new Set([...current, key]))
                      : current.filter((k) => k !== key);
                    const { error } = await supabase
                      .from("program_requests")
                      .update({ excluded_fees: next })
                      .eq("id", request.id);
                    if (error) {
                      toast.error("Kon kostenpost niet bijwerken");
                    } else {
                      toast.success(nextExcluded ? "Verwijderd van factuur" : "Teruggezet op factuur");
                      fetchRequestData({ silent: true });
                    }
                  }}
                />
                )}
              </div>
              {/* Partner-nacalculatie */}
              <AdminPostChargesSection
                requestId={request.id}
                accommodationRequestId={request.linked_accommodation_id || undefined}
                onChanged={fetchRequestData}
              />
              {/* Margin overview */}
              <ProjectProfitSummary
                purchaseInvoices={purchaseInvoices || []}
                projectedRevenueInclVat={hasProforma ? proformaTotals.inclVat : invoiceSpec?.totals.inclVat ?? 0}
                invoicedRevenueInclVat={invoiceSpec?.totals.invoiced ?? 0}
                coordinationFee={invoiceSpec?.totals.coordinationFee ?? 0}
                expectedPartnerCosts={expectedPartnerCosts}
              />
            </TabsContent>

            {/* Tab: Communicatie */}
            <TabsContent value="communicatie">
              <ProjectCommunicationsCard
                requestId={request.id}
                accommodationId={request.linked_accommodation_id || undefined}
                customerName={request.customer_name}
                customerEmail={request.customer_email}
                onOpenStatusEmail={() => setStatusEmailOpen(true)}
                highlightStatusEmail={highlightStatusEmail}
                partnerRecipients={
                  Array.from(
                    new Map([
                      ...items
                        .filter((i) => i.provider_email && i.provider_id)
                        .map((i) => [i.provider_id, { name: i.provider_name, email: i.provider_email!, partnerId: i.provider_id }] as const),
                      ...accommodationMailPartners.map((p) => [p.partnerId, p] as const),
                    ]).values()
                  )
                }
              />
            </TabsContent>

            {/* Tab: Documenten */}
            <TabsContent value="documenten">
              <Card>
                <CardContent className="pt-6">
                  <ProjectDocumentsPanel
                    programRequestId={request.id}
                    viewer="admin"
                    canUpload={true}
                    showVisibilityToggles={true}
                    title="Projectdocumenten"
                    emptyHint="Geen documenten. Upload hier bijvoorbeeld een gastenlijst, kamerindeling, plattegrond of extra briefing. Documenten zijn standaard zichtbaar voor betrokken partners en de klant — je kunt dit per document uitzetten."
                  />
                </CardContent>
              </Card>
            </TabsContent>


            {/* Tab: Notificaties */}
            <TabsContent value="notificaties">
              <PartnerNotificationsCard
                requestId={request.id}
                accommodationId={request.linked_accommodation_id || undefined}
              />
            </TabsContent>


            <TabsContent value="geschiedenis">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <History className="h-5 w-5" />
                    Geschiedenis
                  </CardTitle>
                  <CardDescription>
                    Alle wijzigingen en updates
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {history.length === 0 ? (
                    <p className="text-slate-500 text-center py-6">
                      Nog geen geschiedenis beschikbaar
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {history.map((entry, idx) => (
                        <div key={entry.id} className="flex gap-4">
                          <div className="flex flex-col items-center">
                            <div className="w-2 h-2 rounded-full bg-primary" />
                            {idx < history.length - 1 && (
                              <div className="flex-1 w-px bg-slate-200" />
                            )}
                          </div>
                          <div className="flex-1 pb-4">
                            <div className="flex items-center gap-2 text-sm">
                              <span className="font-medium">{entry.actor_name || entry.actor}</span>
                              <span className="text-slate-500">
                                {format(new Date(entry.created_at), "d MMM yyyy 'om' HH:mm", { locale: nl })}
                              </span>
                            </div>
                            <p className="text-sm text-slate-600 mt-1">{entry.action}</p>
                            {entry.notes && (
                              <p className="text-sm text-slate-500 mt-1">{entry.notes}</p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </AdminLayout>

      <ProjectChatSheet
        open={chatOpen}
        onOpenChange={setChatOpen}
        requestId={request.id}
        customerName={request.customer_name}
        customerEmail={request.customer_email}
      />

      <SendWhatsAppDialog
        open={whatsappOpen}
        onOpenChange={setWhatsappOpen}
        defaultPhone={request.customer_phone}
        requestId={request.id}
        contextLabel={request.customer_name}
      />

      <SendParticipantsBroadcastDialog
        open={participantsBroadcastOpen}
        onOpenChange={setParticipantsBroadcastOpen}
        requestId={request.id}
        contextLabel={request.customer_name}
      />


      <PublishChangesDialog
        open={publishDialogOpen}
        onOpenChange={setPublishDialogOpen}
        requestId={request.id}
        customerEmail={request.customer_email}
        customerName={request.customer_name}
        quoteStatus={request.quote_status ?? null}
        pendingItems={pendingItems.map((i) => ({
          id: i.id,
          block_name: i.block_name,
          provider_id: i.provider_id,
          provider_name: i.provider_name,
          block_type: i.block_type,
          customer_approved_at: i.customer_approved_at ?? null,
          customer_accepted_at: i.customer_accepted_at ?? null,
          preferred_time: i.preferred_time,
          day_index: i.day_index,
          customer_notes: i.customer_notes,
          override_people: i.override_people,
          admin_price_override: i.admin_price_override ?? null,
          admin_price_notes: i.admin_price_notes ?? null,
          price_type: i.price_type ?? null,
          location_address: i.location_address ?? null,
          partner_instructions: i.partner_instructions ?? null,
          pending_partner_instructions: i.pending_partner_instructions ?? null,
          pending_preferred_time: i.pending_preferred_time ?? null,
          pending_day_index: i.pending_day_index ?? null,
          pending_customer_notes: i.pending_customer_notes ?? null,
          pending_override_people: i.pending_override_people ?? null,
          pending_marked_for_removal: i.pending_marked_for_removal ?? null,
          pending_added: i.pending_added ?? null,
          pending_block_name: i.pending_block_name ?? null,
          pending_admin_price_override: i.pending_admin_price_override ?? null,
          pending_price_type: i.pending_price_type ?? null,
          pending_admin_price_notes: i.pending_admin_price_notes ?? null,
          pending_location_lat: i.pending_location_lat ?? null,
          pending_location_lng: i.pending_location_lng ?? null,
          pending_location_address: i.pending_location_address ?? null,
          pending_provider_id: i.pending_provider_id ?? null,
          pending_provider_name: i.pending_provider_name ?? null,
          pending_provider_email: i.pending_provider_email ?? null,
          pending_block_type: i.pending_block_type ?? null,
        }))}
        partners={Array.from(
          new Map(
            items
              .flatMap((i) => [
                i.provider_id && !isBureauItem(i)
                  ? [i.provider_id, { id: i.provider_id, name: i.provider_name, contact_email: i.provider_email, email: i.provider_email }] as const
                  : null,
                i.pending_provider_id && !isBureauItem({ provider_id: i.pending_provider_id, block_type: i.pending_block_type })
                  ? [
                      i.pending_provider_id,
                      {
                        id: i.pending_provider_id,
                        name: i.pending_provider_name || i.pending_provider_id,
                        contact_email: i.pending_provider_email,
                        email: i.pending_provider_email,
                      },
                    ] as const
                  : null,
              ])
              .filter((x): x is readonly [string, { id: string; name: string; contact_email: string | null; email: string | null }] => x !== null),
          ).values(),
        )}
        onPublished={() => fetchRequestData({ silent: true })}
      />




      {/* Cancel dialog */}
      <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Aanvraag annuleren</DialogTitle>
            <DialogDescription>
              Weet je zeker dat je deze aanvraag wilt annuleren? De klant wordt hiervan op de hoogte gesteld.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Textarea
              placeholder="Reden voor annulering (optioneel)"
              value={cancellationReason}
              onChange={(e) => setCancellationReason(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelDialogOpen(false)}>
              Terug
            </Button>
            <Button variant="destructive" onClick={handleCancelRequest} disabled={isCancelling}>
              {isCancelling ? "Annuleren..." : "Aanvraag annuleren"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <PartnerCancellationNotifyDialog
        open={cancelNotifyOpen}
        onOpenChange={setCancelNotifyOpen}
        requestId={request?.id ?? ""}
        activityPartners={cancelNotifyActivity}
        accommodationPartners={cancelNotifyAccommodation}
        onSent={() => fetchRequestData()}
      />


      {/* Invoice registration dialog */}
      <RegisterBureauInvoiceDialog
        isOpen={invoiceDialogOpen}
        onClose={() => setInvoiceDialogOpen(false)}
        requestId={request?.id || ""}
        suggestedAmount={calculateOutstandingAmount()}
        suggestedVatGroups={outstandingVatGroups}
        outstandingAmount={calculateOutstandingAmount()}
        projectTotal={hasProforma ? proformaTotals.inclVat : invoiceSpec?.totals.inclVat}
        alreadyInvoiced={invoiceSpec?.totals.invoiced}
        spec={invoiceSpec}
        fullLines={hasProforma ? proformaToStoredLines(proformaState.lines) : null}
        proformaId={hasProforma ? proformaState.proforma?.id ?? null : null}
        onSuccess={fetchRequestData}
      />


      {/* Forward to accounting happens on the InvoicePreview page where the
          PDF can be generated and attached. We navigate there with
          ?action=forward&invoiceId=... — see AdminInvoicePreview. */}
      {/* Add activity sheet */}
      {request && (
        <AdminAddActivitySheet
          open={addActivityOpen}
          onOpenChange={setAddActivityOpen}
          requestId={request.id}
          selectedDates={request.selected_dates as string[]}
          existingBlockIds={items.map(item => item.block_id).filter((id): id is string => id !== null)}
          onSuccess={fetchRequestData}
          invoicingMode={request.invoicing_mode}
          numberOfPeople={request.number_of_people}
        />
      )}

      {request && (
        <AdminAddCustomItemSheet
          isOpen={addCustomItemOpen}
          onClose={() => setAddCustomItemOpen(false)}
          requestId={request.id}
          selectedDates={request.selected_dates as string[]}
          onCreated={fetchRequestData}
        />
      )}


      {/* Edit activity sheet */}
      {request && (
        <AdminEditActivitySheet
          key={editingItem?.id ?? "none"}
          open={editingItem !== null}
          onOpenChange={(open) => !open && setEditingItem(null)}
          item={editingItem}
          requestId={request.id}
          selectedDates={request.selected_dates as string[]}
          onSuccess={fetchRequestData}
          numberOfPeople={request.number_of_people}
        />
      )}

      {/* Apply template dialog */}
      {request && (
        <ApplyTemplateDialog
          open={applyTemplateOpen}
          onOpenChange={setApplyTemplateOpen}
          requestId={request.id}
          onSuccess={fetchRequestData}
          invoicingMode={request.invoicing_mode}
        />
      )}

      {/* Sync building blocks dialog */}
      {request && (
        <SyncBuildingBlocksDialog
          open={syncBlocksOpen}
          onOpenChange={setSyncBlocksOpen}
          requestId={request.id}
          onSuccess={fetchRequestData}
        />
      )}

      {/* Copy from program dialog */}
      {request && (
        <CopyFromProgramDialog
          open={copyFromProgramOpen}
          onOpenChange={setCopyFromProgramOpen}
          requestId={request.id}
          durationDays={(() => {
            const dates = request.selected_dates as string[];
            if (dates.length <= 1) return dates.length;
            const sorted = [...dates].sort();
            return Math.ceil((new Date(sorted[sorted.length - 1]).getTime() - new Date(sorted[0]).getTime()) / (1000 * 60 * 60 * 24)) + 1;
          })()}
          numberOfPeople={request.number_of_people}
          programType={request.origin ?? "self_service"}
          onSuccess={fetchRequestData}
        />
      )}

      {/* Save as template dialog */}
      {request && (
        <SaveAsTemplateDialog
          open={saveAsTemplateOpen}
          onOpenChange={setSaveAsTemplateOpen}
          items={items}
        />
      )}
      {/* Add cost sheet */}
      {request && (
        <AdminAddCostSheet
          open={addCostOpen || !!editingCost}
          onOpenChange={(open) => {
            if (!open) {
              setAddCostOpen(false);
              setEditingCost(null);
            } else if (!editingCost) {
              setAddCostOpen(true);
            }
          }}
          requestId={request.id}
          onSuccess={fetchRequestData}
          editingItem={editingCost}
        />
      )}
      {/* Create accommodation sheet */}
      {request && (
        <AdminCreateAccommodationSheet
          open={createAccommodationOpen}
          onOpenChange={setCreateAccommodationOpen}
          project={{
            id: request.id,
            customer_name: request.customer_name,
            customer_email: request.customer_email,
            customer_phone: request.customer_phone,
            customer_company: request.customer_company,
            number_of_people: request.number_of_people,
            selected_dates: request.selected_dates as string[],
          }}
          onCreated={fetchRequestData}
        />
      )}
      {/* Bruiloft of evenement doorverwijzen naar een partner (docs/plan-bruiloftsdoorverwijzingen.md, fase 2 en Evenementen) */}
      {request && (
        <WeddingReferralDialog
          open={weddingReferralOpen}
          onOpenChange={setWeddingReferralOpen}
          requestId={request.id}
          prefill={{
            coupleNames: request.customer_name,
            coupleEmail: request.customer_email,
            couplePhone: request.customer_phone,
            requestedAt: request.created_at.slice(0, 10),
            estimatedGuests: request.number_of_people,
            expectedWeddingDate: ((request.selected_dates as string[]) || [])[0] ?? null,
          }}
          onSent={() =>
            toast.info("Doorverwijzing aangemaakt", { description: "Gaat de aanvraag niet verder als project? Annuleer hem dan via het menu." })
          }
        />
      )}

      {/* Status update email sheet */}
      {request && (
        <SendProjectEmailSheet
          open={statusEmailOpen}
          onOpenChange={setStatusEmailOpen}
          requestId={request.id}
          recipients={[{
            label: `Klant: ${request.customer_name}`,
            email: request.customer_email,
            name: request.customer_name,
            type: "customer" as const,
          }]}
          defaultSubject={generateProgramStatusEmailBody().subject}
          defaultBody={generateProgramStatusEmailBody().body}
          onEmailSent={fetchRequestData}
        />
      )}
      {/* AI Program dialog */}
      {request && (
        <AdminAiProgramDialog
          open={aiProgramOpen}
          onOpenChange={setAiProgramOpen}
          requestId={request.id}
          numberOfPeople={request.number_of_people}
          selectedDates={request.selected_dates as string[]}
          customerDescription={request.general_notes}
          onSuccess={fetchRequestData}
          invoicingMode={request.invoicing_mode}
        />
      )}
      {/* Send to partners review dialog */}
      <Dialog open={sendDialogOpen} onOpenChange={setSendDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Verstuur naar partners</DialogTitle>
            <DialogDescription>
              Controleer welke partners een notificatie ontvangen.
            </DialogDescription>
          </DialogHeader>
          {request && !request.terms_accepted_at && (
            <Alert className="border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
              <AlertTitle>Voorwaarden nog niet ondertekend</AlertTitle>
              <AlertDescription className="space-y-2">
                <p>
                  De klant heeft nog niet getekend. Versturen kan alleen met een reden; die komt in de
                  geschiedenis van het project. Stuur de klant ook een ondertekenverzoek (bij Voltooiingsstatus).
                </p>
                <Textarea
                  value={sendOverrideReason}
                  onChange={(e) => setSendOverrideReason(e.target.value)}
                  placeholder="Reden, bijvoorbeeld: telefonisch akkoord op 26 oktober, handtekening volgt"
                  rows={2}
                  maxLength={500}
                />
              </AlertDescription>
            </Alert>
          )}
          {sendPreview && (
            <div className="space-y-4 max-h-[60vh] overflow-y-auto">
              {sendPreview.partners.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold mb-2 flex items-center gap-2">
                    <Send className="h-4 w-4" />
                    Partners die bericht krijgen ({sendPreview.partners.length})
                  </h4>
                  <div className="space-y-2">
                    {sendPreview.partners.map((partner) => (
                      <div key={partner.partnerId} className="border rounded-lg p-3">
                        <p className="font-medium text-sm">{partner.partnerName}</p>
                        <ul className="mt-1 space-y-0.5">
                          {partner.items.map((item) => (
                            <li key={item.id} className="text-xs text-muted-foreground">• {item.block_name}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {sendPreview.bureauItemsList?.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold mb-2 flex items-center gap-2">
                    <Building2 className="h-4 w-4" />
                    Bureau Vlieland items (geen e-mail, wel vrijgegeven)
                  </h4>
                  <ul className="space-y-0.5">
                    {sendPreview.bureauItemsList.map((item) => (
                      <li key={item.id} className="text-xs text-muted-foreground">• {item.block_name}</li>
                    ))}
                  </ul>
                </div>
              )}
              {sendPreview.partners.length === 0 && sendPreview.bureauItemsList?.length === 0 && (
                <div className="text-center py-4 text-muted-foreground text-sm">
                  Geen items om te versturen.
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setSendDialogOpen(false)}>Annuleren</Button>
            <Button
              onClick={handleConfirmSendToPartners}
              disabled={
                isSendingToPartners ||
                (!request?.terms_accepted_at && sendOverrideReason.trim().length < 5) ||
                ((sendPreview?.partners.length || 0) === 0 &&
                  (sendPreview?.bureauItemsList?.length || 0) === 0)
              }
            >
              <Send className="h-4 w-4 mr-2" />
              {isSendingToPartners
                ? "Versturen..."
                : (sendPreview?.partners.length || 0) > 0
                  ? `Verstuur naar ${sendPreview!.partners.length} partner(s)`
                  : `Geef ${sendPreview?.bureauItemsList?.length || 0} bureau-onderdeel(en) vrij`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {request && (
        <EditProjectDetailsDialog
          open={editDetailsOpen}
          onOpenChange={setEditDetailsOpen}
          requestId={request.id}
          selectedDates={request.selected_dates as string[]}
          numberOfPeople={request.number_of_people}
          generalNotes={request.general_notes}
          linkedAccommodationId={request.linked_accommodation_id}
          onSuccess={() => fetchRequestData()}
          onPeopleChanged={(oldP, newP) =>
            setHeadcountNotifyState({ open: true, oldPeople: oldP, newPeople: newP })
          }
          onDatesChanged={(oldDates) => setDateChangeNotifyState({ open: true, oldDates })}
        />
      )}

      {request && dateChangeNotifyState && (
        <NotifyDateChangeDialog
          open={dateChangeNotifyState.open}
          onOpenChange={(o) => setDateChangeNotifyState((s) => (s ? { ...s, open: o } : null))}
          requestId={request.id}
          linkedAccommodationId={request.linked_accommodation_id}
          customerName={request.customer_name}
          customerEmail={request.customer_email ?? null}
          newDates={request.selected_dates as string[]}
          oldDates={dateChangeNotifyState.oldDates}
          onSent={() => fetchRequestData()}
        />
      )}

      {request && headcountNotifyState && (
        <NotifyHeadcountChangeDialog
          open={headcountNotifyState.open}
          onOpenChange={(o) =>
            setHeadcountNotifyState((s) => (s ? { ...s, open: o } : null))
          }
          requestId={request.id}
          linkedAccommodationId={request.linked_accommodation_id}
          customerName={request.customer_name}
          customerEmail={(request as any).customer_email ?? null}
          oldPeople={headcountNotifyState.oldPeople}
          newPeople={headcountNotifyState.newPeople}
        />
      )}

      {request && (
        <AdminGuestDetailsDialog
          open={guestDialogOpen}
          onOpenChange={setGuestDialogOpen}
          scope="program_request"
          recordId={request.id}
          initialGuestNames={(request as any).guest_names}
          initialDietaryNotes={(request as any).dietary_notes}
          showDietary={items.some((i: any) => i.status !== "cancelled" && (i.block_category === "catering" || i.category === "catering"))}
          showRoomAssignment={false}
          onSaved={() => fetchRequestData({ silent: true })}
        />
      )}
    </>
  );
};

export default AdminRequestDetail;
