import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { Helmet } from "react-helmet";
import { format } from "date-fns";
import { nl } from "date-fns/locale";
import { supabase } from "@/integrations/supabase/client";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { MapOfferOverview } from "@/components/partner-portal/MapOfferOverview";
import { MapPaymentSelftestPanel } from "@/components/admin/MapPaymentSelftestPanel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { invalidIbans, parseIbanList } from "@/lib/ibanList";
import { useQuery } from "@tanstack/react-query";
import {
  parseRelatiecode,
  partnersSharingKvkWithoutRelatiecode,
  snelstartSupplierWarnings,
} from "@/lib/snelstartSupplier";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";
import { useAppSettings } from "@/hooks/useAppSettings";
import {
  ArrowLeft,
  Building2,
  Mail,
  Phone,
  MapPin,
  FileText,
  Percent,
  Save,
  UserPlus,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Calendar,
  Users,
  ExternalLink,
  BedDouble,
  // Copy icon removed: tijdelijke wachtwoorden worden niet meer getoond
  Key,
  MessageCircle,
} from "lucide-react";
import { SendWhatsAppDialog } from "@/components/admin/SendWhatsAppDialog";
import { logAdminActivity, AdminActions, EntityTypes } from "@/lib/adminLogger";
import { AdminPartnerUnavailability } from "@/components/admin/AdminPartnerUnavailability";
import { AdminPartnerRevenueChart } from "@/components/admin/AdminPartnerRevenueChart";
import { AdminPartnerTimeline } from "@/components/admin/AdminPartnerTimeline";
import { PartnerAgreementsCard } from "@/components/admin/PartnerAgreementsCard";
import { AgreedCommissionSummary } from "@/components/admin/AgreedCommissionSummary";
import { reportError } from "@/lib/errorReporting";

interface Partner {
  id: string;
  name: string;
  email: string;
  contact_email: string | null;
  phone: string | null;
  kvk_number: string | null;
  iban: string | null;
  bic: string | null;
  pays_by_direct_debit: boolean;
  extra_ibans: string[];
  snelstart_relatiecode: number | null;
  snelstart_iban: string | null;
  address_street: string | null;
  address_postal: string | null;
  address_city: string | null;
  commission_percentage: number | null;
  is_active: boolean;
  is_public: boolean;
  auth_user_id: string | null;
  password_set_at: string | null;
  // initial_password is intentionally removed: plaintext passwords are no longer stored.
  partner_token: string;
  created_at: string;
  partner_type: string | null;
  accommodation_commission_percentage: number | null;
  map_tenant_slug: string | null;
  map_return_origin: string | null;
  map_api_key: string | null;
  receives_wedding_referrals: boolean;
  wedding_referral_email: string | null;
  extras_commission_percentage?: number | null;
  standard_commission_percentage?: number | null;
  agreed_commission_terms?: unknown;
  agreed_commission_at?: string | null;
  agreed_commission_agreement_id?: string | null;
  agreements_deferred_until?: string | null;
}

interface RelatedRequest {
  id: string;
  customer_name: string;
  customer_company: string | null;
  number_of_people: number;
  selected_dates: string[];
  status: string;
  created_at: string;
  item_count: number;
}

interface RelatedAccommodationQuote {
  id: string;
  accommodation_name: string;
  status: string;
  created_at: string;
  accommodation_requests: {
    id: string;
    customer_name: string;
    customer_company: string | null;
    arrival_date: string;
    departure_date: string;
    number_of_guests: number;
    status: string;
  };
}

const ACCOMMODATION_QUOTE_STATUS: Record<string, { label: string; variant: "default" | "secondary" | "outline" | "destructive" }> = {
  pending: { label: "Te beantwoorden", variant: "default" },
  submitted: { label: "Offerte verstuurd", variant: "secondary" },
  selected: { label: "Gekozen", variant: "outline" },
  rejected: { label: "Niet gekozen", variant: "secondary" },
  expired: { label: "Verlopen", variant: "destructive" },
  declined: { label: "Afgewezen", variant: "destructive" },
  cancelled: { label: "Geannuleerd", variant: "outline" },
};

/** Normtarieven uit bijlage A (activiteiten, catering en vervoer). */
const STANDARD_COMMISSION_OPTIONS = [
  { value: "default", label: "Algemeen (percentage uit de afspraak, nu 20%)" },
  { value: "15", label: "Boottochten, catering en vervoer: 15%" },
  { value: "25", label: "Exclusiviteit voor een categorie: 25%" },
];

const PARTNER_TYPE_OPTIONS = [
  { value: "activity_provider", label: "Activiteiten partner" },
  { value: "accommodation", label: "Logies partner" },
  { value: "both", label: "Activiteiten én logies" },
];

const generatePartnerId = (name: string): string => {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .substring(0, 30);
};

const AdminPartnerDetail = () => {
  const { id = "" } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getDefaultCommissionRate } = useAppSettings();
  const isNew = id === "nieuw";

  const [partner, setPartner] = useState<Partner | null>(null);
  const [formData, setFormData] = useState({
    id: "",
    name: "",
    trade_name: "",
    email: "",
    contact_email: "",
    phone: "",
    kvk_number: "",
    iban: "",
    bic: "",
    pays_by_direct_debit: false,
    extra_ibans: "",
    snelstart_relatiecode: "",
    snelstart_iban: "",
    address_street: "",
    address_postal: "",
    address_city: "",
    commission_percentage: null as number | null,
    is_active: true,
    is_public: false,
    partner_type: "activity_provider",
    accommodation_commission_percentage: null as number | null,
    extras_commission_percentage: null as number | null,
    fb_commission_percentage: null as number | null,
    standard_commission_percentage: null as number | null,
    map_tenant_slug: "",
    map_return_origin: "",
    map_api_key: "",
    receives_wedding_referrals: false,
    wedding_referral_email: "",
    agreements_deferred_until: "",
  });
  const [isLoading, setIsLoading] = useState(!isNew);
  const [isSaving, setIsSaving] = useState(false);
  const [isInviting, setIsInviting] = useState(false);
  const [isResettingPassword, setIsResettingPassword] = useState(false);
  const [relatedRequests, setRelatedRequests] = useState<RelatedRequest[]>([]);
  const [isLoadingRequests, setIsLoadingRequests] = useState(false);
  const [accommodationQuotes, setAccommodationQuotes] = useState<RelatedAccommodationQuote[]>([]);
  const [isLoadingAccommodationQuotes, setIsLoadingAccommodationQuotes] = useState(false);
  const [whatsappOpen, setWhatsappOpen] = useState(false);

  const isAccommodationPartner = formData.partner_type === "accommodation" || formData.partner_type === "both";

  useEffect(() => {
    if (!isNew && id) {
      fetchPartner();
      fetchRelatedRequests();
      fetchAccommodationQuotes();
    }
  }, [id, isNew]);

  const fetchPartner = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from("partners")
        .select("*")
        .eq("id", id)
        .maybeSingle();

      if (error) throw error;
      if (!data) {
        toast.error("Partner niet gevonden");
        navigate("/admin/partners");
        return;
      }

      setPartner(data);
      setFormData({
        id: data.id,
        name: data.name,
        trade_name: data.trade_name || "",
        email: data.email,
        contact_email: (data as any).contact_email || "",
        phone: data.phone || "",
        kvk_number: data.kvk_number || "",
        iban: (data as any).iban || "",
        bic: (data as any).bic || "",
        pays_by_direct_debit: data.pays_by_direct_debit ?? false,
        extra_ibans: (data.extra_ibans ?? []).join("\n"),
        snelstart_relatiecode: data.snelstart_relatiecode ? String(data.snelstart_relatiecode) : "",
        snelstart_iban: data.snelstart_iban || "",
        address_street: data.address_street || "",
        address_postal: data.address_postal || "",
        address_city: data.address_city || "",
        commission_percentage: data.commission_percentage ?? null,
        is_active: data.is_active,
        is_public: (data as any).is_public ?? false,
        partner_type: data.partner_type || "activity_provider",
        accommodation_commission_percentage: data.accommodation_commission_percentage ?? null,
        extras_commission_percentage: (data as any).extras_commission_percentage ?? null,
        fb_commission_percentage: data.fb_commission_percentage ?? null,
        standard_commission_percentage: data.standard_commission_percentage ?? null,
        map_tenant_slug: (data as any).map_tenant_slug || "",
        map_return_origin: (data as any).map_return_origin || "",
        map_api_key: (data as any).map_api_key || "",
        receives_wedding_referrals: data.receives_wedding_referrals ?? false,
        wedding_referral_email: data.wedding_referral_email || "",
        agreements_deferred_until: data.agreements_deferred_until || "",
      });
    } catch (error) {
      reportError(error, { where: "AdminPartnerDetail: Error fetching partner" });
      toast.error("Fout bij ophalen partner");
    } finally {
      setIsLoading(false);
    }
  };

  const fetchRelatedRequests = async () => {
    if (!id) return;
    setIsLoadingRequests(true);
    try {
      // Get all items for this partner
      const { data: items, error: itemsError } = await supabase
        .from("program_request_items")
        .select("request_id")
        .eq("provider_id", id);

      if (itemsError) throw itemsError;

      if (!items || items.length === 0) {
        setRelatedRequests([]);
        return;
      }

      // Get unique request IDs and count items per request
      const requestCounts = items.reduce((acc, item) => {
        acc[item.request_id] = (acc[item.request_id] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      const requestIds = Object.keys(requestCounts);

      // Fetch the requests
      const { data: requests, error: requestsError } = await supabase
        .from("program_requests")
        .select("id, customer_name, customer_company, number_of_people, selected_dates, status, created_at")
        .in("id", requestIds)
        .order("created_at", { ascending: false })
        .limit(10);

      if (requestsError) throw requestsError;

      const mappedRequests: RelatedRequest[] = (requests || []).map((req) => ({
        id: req.id,
        customer_name: req.customer_name,
        customer_company: req.customer_company,
        number_of_people: req.number_of_people,
        selected_dates: Array.isArray(req.selected_dates) ? req.selected_dates.map(String) : [],
        status: req.status,
        created_at: req.created_at,
        item_count: requestCounts[req.id] || 0,
      }));

      setRelatedRequests(mappedRequests);
    } catch (error) {
      reportError(error, { where: "AdminPartnerDetail: Error fetching related requests" });
    } finally {
      setIsLoadingRequests(false);
    }
  };

  const fetchAccommodationQuotes = async () => {
    if (!id) return;
    setIsLoadingAccommodationQuotes(true);
    try {
      const { data, error } = await supabase
        .from("accommodation_quotes")
        .select(`
          id, accommodation_name, status, created_at,
          accommodation_requests!inner(id, customer_name, customer_company, arrival_date, departure_date, number_of_guests, status)
        `)
        .eq("partner_id", id)
        .order("created_at", { ascending: false })
        .limit(10);

      if (error) throw error;

      setAccommodationQuotes(
        (data || []).map((q: any) => ({
          id: q.id,
          accommodation_name: q.accommodation_name,
          status: q.status,
          created_at: q.created_at,
          accommodation_requests: q.accommodation_requests,
        }))
      );
    } catch (error) {
      reportError(error, { where: "AdminPartnerDetail: Error fetching accommodation quotes" });
    } finally {
      setIsLoadingAccommodationQuotes(false);
    }
  };

  // Andere partners met hetzelfde KvK-nummer: zonder vast leveranciersnummer
  // kan SnelStart op KvK de verkeerde kiezen (Stortemelk / De Bolder).
  const kvkForLookup = formData.kvk_number.replace(/\D/g, "");
  const { data: sameKvkPartners } = useQuery({
    queryKey: ["partners-same-kvk", kvkForLookup, formData.id],
    enabled: kvkForLookup.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("partners")
        .select("id, name, kvk_number, snelstart_relatiecode")
        .eq("kvk_number", formData.kvk_number.trim());
      if (error) throw error;
      return data ?? [];
    },
  });
  const snelstartWarnings = (() => {
    const self = {
      id: formData.id,
      name: formData.name,
      kvk_number: formData.kvk_number,
      iban: formData.iban,
      snelstart_relatiecode: parseRelatiecode(formData.snelstart_relatiecode),
      snelstart_iban: formData.snelstart_iban,
    };
    const others = (sameKvkPartners ?? []).filter((p) => p.id !== formData.id);
    const shared = partnersSharingKvkWithoutRelatiecode([self, ...others]);
    return snelstartSupplierWarnings(self, shared.get(formData.id) ?? []);
  })();

  const handleChange = (field: string, value: string | number | boolean | null) => {
    setFormData((prev) => {
      const newData = { ...prev, [field]: value };
      // Auto-generate ID from name for new partners
      if (isNew && field === "name" && typeof value === "string") {
        newData.id = generatePartnerId(value);
      }
      return newData;
    });
  };

  const handleSave = async () => {
    if (!formData.name.trim()) {
      toast.error("Naam is verplicht");
      return;
    }
    if (!formData.email.trim()) {
      toast.error("Email is verplicht");
      return;
    }
    if (!formData.id.trim()) {
      toast.error("ID is verplicht");
      return;
    }
    if (formData.snelstart_relatiecode.trim() && parseRelatiecode(formData.snelstart_relatiecode) === null) {
      toast.error("Het SnelStart-leveranciersnummer is een positief geheel getal (bijvoorbeeld 29)");
      return;
    }
    const badIbans = invalidIbans(parseIbanList(formData.extra_ibans));
    if (badIbans.length > 0) {
      toast.error(`Geen geldig IBAN bij overige IBAN's: ${badIbans.join(", ")}`);
      return;
    }

    setIsSaving(true);
    try {
      if (isNew) {
        // Check if ID already exists
        const { data: existing } = await supabase
          .from("partners")
          .select("id")
          .eq("id", formData.id)
          .maybeSingle();

        if (existing) {
          toast.error("Partner ID bestaat al");
          setIsSaving(false);
          return;
        }

        const { error } = await supabase.from("partners").insert({
          id: formData.id,
          name: formData.name,
          trade_name: formData.trade_name.trim() || null,
          email: formData.email,
          phone: formData.phone || null,
          kvk_number: formData.kvk_number || null,
          iban: formData.iban?.replace(/\s/g, "").toUpperCase() || null,
          bic: formData.bic?.replace(/\s/g, "").toUpperCase() || null,
          pays_by_direct_debit: formData.pays_by_direct_debit,
          extra_ibans: parseIbanList(formData.extra_ibans),
          snelstart_relatiecode: parseRelatiecode(formData.snelstart_relatiecode),
          snelstart_iban: formData.snelstart_iban?.replace(/\s/g, "").toUpperCase() || null,
          address_street: formData.address_street || null,
          address_postal: formData.address_postal || null,
          address_city: formData.address_city || null,
          commission_percentage: formData.commission_percentage,
          is_active: formData.is_active,
          is_public: formData.is_public,
          partner_type: formData.partner_type,
          accommodation_commission_percentage:
            formData.partner_type === "accommodation" || formData.partner_type === "both"
              ? formData.accommodation_commission_percentage
              : null,
          extras_commission_percentage:
            formData.partner_type === "accommodation" || formData.partner_type === "both"
              ? formData.extras_commission_percentage
              : null,
          fb_commission_percentage:
            formData.partner_type === "accommodation" || formData.partner_type === "both"
              ? formData.fb_commission_percentage
              : null,
           standard_commission_percentage: formData.standard_commission_percentage,
           map_tenant_slug: formData.map_tenant_slug || null,
           map_return_origin: formData.map_return_origin || null,
           map_api_key: formData.map_api_key || null,
           receives_wedding_referrals: formData.receives_wedding_referrals,
           wedding_referral_email: formData.wedding_referral_email.trim() || null,
        });

        if (error) throw error;

        await logAdminActivity({
          action: AdminActions.PARTNER_CREATED,
          entityType: EntityTypes.PARTNER,
          entityId: formData.id,
          details: { name: formData.name, email: formData.email },
        });

        toast.success("Partner aangemaakt");
        navigate(`/admin/partners/${formData.id}`);
      } else {
        // Check if email changed — sync via edge function
        const emailChanged = partner && formData.email !== partner.email;

        if (emailChanged) {
          const { data: emailResult, error: emailError } = await supabase.functions.invoke(
            "update-partner-email",
            { body: { partnerId: id, newEmail: formData.email } }
          );
          if (emailError || emailResult?.error) {
            throw new Error(emailResult?.error || "Fout bij synchroniseren e-mailadres");
          }
          if (emailResult?.authSynced) {
            toast.info("E-mailadres ook bijgewerkt in het login-account");
          }
        }

        // Update remaining fields (email already handled if changed)
        const { error } = await supabase
          .from("partners")
          .update({
            name: formData.name,
            trade_name: formData.trade_name.trim() || null,
            ...(emailChanged ? {} : { email: formData.email }),
            contact_email: formData.contact_email || null,
            phone: formData.phone || null,
            kvk_number: formData.kvk_number || null,
            iban: formData.iban?.replace(/\s/g, "").toUpperCase() || null,
            bic: formData.bic?.replace(/\s/g, "").toUpperCase() || null,
            pays_by_direct_debit: formData.pays_by_direct_debit,
            extra_ibans: parseIbanList(formData.extra_ibans),
            snelstart_relatiecode: parseRelatiecode(formData.snelstart_relatiecode),
            snelstart_iban: formData.snelstart_iban?.replace(/\s/g, "").toUpperCase() || null,
            address_street: formData.address_street || null,
            address_postal: formData.address_postal || null,
            address_city: formData.address_city || null,
            commission_percentage: formData.commission_percentage,
            is_active: formData.is_active,
            is_public: formData.is_public,
            partner_type: formData.partner_type,
            accommodation_commission_percentage:
              formData.partner_type === "accommodation" || formData.partner_type === "both"
                ? formData.accommodation_commission_percentage
                : null,
            extras_commission_percentage:
              formData.partner_type === "accommodation" || formData.partner_type === "both"
                ? formData.extras_commission_percentage
                : null,
            fb_commission_percentage:
              formData.partner_type === "accommodation" || formData.partner_type === "both"
                ? formData.fb_commission_percentage
                : null,
            standard_commission_percentage: formData.standard_commission_percentage,
            map_tenant_slug: formData.map_tenant_slug || null,
            map_return_origin: formData.map_return_origin || null,
            map_api_key: formData.map_api_key || null,
            receives_wedding_referrals: formData.receives_wedding_referrals,
            wedding_referral_email: formData.wedding_referral_email.trim() || null,
            agreements_deferred_until: formData.agreements_deferred_until || null,
          } as any)
          .eq("id", id);

        if (error) throw error;

        await logAdminActivity({
          action: AdminActions.PARTNER_UPDATED,
          entityType: EntityTypes.PARTNER,
          entityId: id,
          details: { name: formData.name },
        });

        toast.success("Partner opgeslagen");
        fetchPartner();
      }
    } catch (error) {
      reportError(error, { where: "AdminPartnerDetail: Error saving partner" });
      toast.error("Fout bij opslaan partner");
    } finally {
      setIsSaving(false);
    }
  };

  const handleInvitePartner = async () => {
    if (!partner) return;

    const isResend = !!partner.auth_user_id;
    const functionName = isResend ? "resend-partner-invitation" : "invite-partner";

    setIsInviting(true);
    try {
      const { data, error } = await supabase.functions.invoke(functionName, {
        body: { partnerId: partner.id },
      });

      if (error) throw error;

      if (data?.error) {
        throw new Error(data.error);
      }

      await logAdminActivity({
        action: isResend ? "partner_invitation_resent" : AdminActions.PARTNER_INVITED,
        entityType: EntityTypes.PARTNER,
        entityId: partner.id,
        details: { email: partner.email },
      });

      toast.success(isResend ? "Nieuwe uitnodiging verstuurd!" : "Uitnodiging verstuurd!", {
        description: `Er is een ${isResend ? "nieuwe " : ""}uitnodigingsmail verzonden naar ${partner.email}`,
      });
      fetchPartner();
    } catch (error) {
      reportError(error, { where: "AdminPartnerDetail: Error inviting partner" });
      const message = error instanceof Error ? error.message : "Fout bij versturen uitnodiging";
      toast.error("Uitnodiging mislukt", { description: message });
    } finally {
      setIsInviting(false);
    }
  };

  if (isLoading) {
    return (
      <>
        <Helmet>
          <title>Partner laden... | Admin | Bureau Vlieland</title>
          <meta name="robots" content="noindex, nofollow" />
        </Helmet>
        <AdminLayout>
          <div className="p-6 space-y-6">
            <Skeleton className="h-8 w-64" />
            <div className="grid md:grid-cols-2 gap-6">
              <Skeleton className="h-96" />
              <Skeleton className="h-96" />
            </div>
          </div>
        </AdminLayout>
      </>
    );
  }

  return (
    <>
      <Helmet>
        <title>
          {isNew ? "Nieuwe partner" : formData.name || "Partner"} | Admin | Bureau Vlieland
        </title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <AdminLayout>
        <div className="p-6 space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" onClick={() => navigate("/admin/partners")}>
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <div>
                <h1 className="text-2xl font-bold text-slate-900">
                  {isNew ? "Nieuwe partner" : formData.name}
                </h1>
                {!isNew && partner && (
                  <p className="text-slate-500">Partner ID: {partner.id}</p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {!isNew && partner && formData.phone && (
                <Button variant="outline" onClick={() => setWhatsappOpen(true)}>
                  <MessageCircle className="h-4 w-4 mr-2" />
                  Stuur WhatsApp
                </Button>
              )}
              {!isNew && partner && !partner.password_set_at && (
                <Button variant="outline" onClick={handleInvitePartner} disabled={isInviting}>
                  {partner.auth_user_id ? (
                    <RefreshCw className="h-4 w-4 mr-2" />
                  ) : (
                    <UserPlus className="h-4 w-4 mr-2" />
                  )}
                  {isInviting
                    ? "Uitnodigen..."
                    : partner.auth_user_id
                    ? "Opnieuw uitnodigen"
                    : "Partner uitnodigen"}
                </Button>
              )}
              <Button onClick={handleSave} disabled={isSaving}>
                <Save className="h-4 w-4 mr-2" />
                {isSaving ? "Opslaan..." : "Opslaan"}
              </Button>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {/* Basic info */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building2 className="h-5 w-5" />
                  Bedrijfsgegevens
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {isNew && (
                  <div className="space-y-2">
                    <Label htmlFor="id">Partner ID</Label>
                    <Input
                      id="id"
                      value={formData.id}
                      onChange={(e) => handleChange("id", e.target.value)}
                      placeholder="uniek-partner-id"
                    />
                    <p className="text-xs text-slate-500">
                      Wordt automatisch gegenereerd van de naam
                    </p>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="name">Bedrijfsnaam *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => handleChange("name", e.target.value)}
                    placeholder="Naam van het bedrijf"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Login e-mailadres *</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => handleChange("email", e.target.value)}
                      placeholder="email@bedrijf.nl"
                      className="pl-10"
                    />
                  </div>
                  <p className="text-xs text-slate-500">
                    Dit adres wordt gebruikt voor inloggen en wachtwoord-reset
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="contact_email">Contactadres (optioneel)</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                      id="contact_email"
                      type="email"
                      value={formData.contact_email}
                      onChange={(e) => handleChange("contact_email", e.target.value)}
                      placeholder="notificaties@bedrijf.nl"
                      className="pl-10"
                    />
                  </div>
                  <p className="text-xs text-slate-500">
                    Als ingevuld, worden notificaties naar dit adres gestuurd i.p.v. het loginadres
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone">Telefoon</Label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                      id="phone"
                      value={formData.phone}
                      onChange={(e) => handleChange("phone", e.target.value)}
                      placeholder="06 12345678"
                      className="pl-10"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="trade_name">Handelsnaam (publieksnaam)</Label>
                  <Input
                    id="trade_name"
                    value={formData.trade_name}
                    onChange={(e) => handleChange("trade_name", e.target.value)}
                    placeholder="Leeg = de naam hierboven"
                  />
                  <p className="text-xs text-muted-foreground">
                    Gasten en klanten zien deze naam op de website en in hun programma. De naam hierboven is de juridische naam (KvK) en staat op facturen en in het portaal.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="kvk">KvK-nummer</Label>
                  <div className="relative">
                    <FileText className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                      id="kvk"
                      value={formData.kvk_number}
                      onChange={(e) => handleChange("kvk_number", e.target.value)}
                      placeholder="12345678"
                      className="pl-10"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="iban">IBAN (voor SEPA-betaalbatches)</Label>
                    <Input
                      id="iban"
                      value={formData.iban}
                      onChange={(e) => handleChange("iban", e.target.value.toUpperCase())}
                      placeholder="NL00 BANK 0123 4567 89"
                    />
                    <p className="text-xs text-slate-500">
                      Wordt gebruikt om inkoopfacturen automatisch in een ING-betaalbatch op te nemen.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="bic">BIC (optioneel)</Label>
                    <Input
                      id="bic"
                      value={formData.bic}
                      onChange={(e) => handleChange("bic", e.target.value.toUpperCase())}
                      placeholder="INGBNL2A"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="extra_ibans">Overige IBAN's</Label>
                  <Textarea
                    id="extra_ibans"
                    value={formData.extra_ibans}
                    onChange={(e) => handleChange("extra_ibans", e.target.value)}
                    placeholder={"NL00 BANK 0123 4567 89\nNL00 BANK 9876 5432 10"}
                    rows={2}
                  />
                  <p className="text-xs text-slate-500">
                    Eén per regel. Andere rekeningen waarvan deze partner incasseert of betaalt; alleen om
                    bankregels te herkennen, nooit voor betalingen.
                  </p>
                </div>

                {/* SnelStart: vast leveranciersnummer, zodat een gedeeld KvK-nummer niet tot een verkeerde boeking leidt. */}
                <div className="space-y-3 rounded-md border border-slate-200 p-3" data-testid="snelstart-supplier">
                  <div>
                    <Label className="text-sm font-medium">Leverancier in SnelStart</Label>
                    <p className="text-xs text-slate-500">
                      Het vaste leveranciersnummer gaat mee in de doorstuurmail en gaat voor op herkenning
                      op KvK-nummer of naam. Vul ook het IBAN in zoals het op de leverancierskaart staat,
                      dan waarschuwen we bij een verschil.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="space-y-2">
                      <Label htmlFor="snelstart_relatiecode">Leveranciersnummer</Label>
                      <Input
                        id="snelstart_relatiecode"
                        inputMode="numeric"
                        value={formData.snelstart_relatiecode}
                        onChange={(e) => handleChange("snelstart_relatiecode", e.target.value.replace(/\D/g, ""))}
                        placeholder="29"
                      />
                    </div>
                    <div className="space-y-2 md:col-span-2">
                      <Label htmlFor="snelstart_iban">IBAN in SnelStart</Label>
                      <Input
                        id="snelstart_iban"
                        value={formData.snelstart_iban}
                        onChange={(e) => handleChange("snelstart_iban", e.target.value.toUpperCase())}
                        placeholder="NL00 BANK 0123 4567 89"
                      />
                    </div>
                  </div>
                  {snelstartWarnings.length > 0 && (
                    <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 space-y-1" role="alert">
                      {snelstartWarnings.map((w) => (
                        <div key={w}>{w}</div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Incasso: inkoopfacturen worden door de partner zelf geïncasseerd (bijv. Rederij Doeksen). */}
                <div className="flex items-center justify-between gap-4">
                  <div className="space-y-0.5">
                    <Label htmlFor="pays_by_direct_debit">Betaalt via automatische incasso</Label>
                    <p className="text-xs text-slate-500">
                      Inkoopfacturen van deze partner gaan nooit in een betaalbatch. Ze blijven
                      "Doorgestuurd" tot de incasso op het bankafschrift gematcht is.
                    </p>
                  </div>
                  <Switch
                    id="pays_by_direct_debit"
                    checked={formData.pays_by_direct_debit}
                    onCheckedChange={(checked) => handleChange("pays_by_direct_debit", checked)}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Address and settings */}
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MapPin className="h-5 w-5" />
                    Adres
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="street">Straat en huisnummer</Label>
                    <Input
                      id="street"
                      value={formData.address_street}
                      onChange={(e) => handleChange("address_street", e.target.value)}
                      placeholder="Dorpsstraat 1"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="postal">Postcode</Label>
                      <Input
                        id="postal"
                        value={formData.address_postal}
                        onChange={(e) => handleChange("address_postal", e.target.value)}
                        placeholder="1234 AB"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="city">Plaats</Label>
                      <Input
                        id="city"
                        value={formData.address_city}
                        onChange={(e) => handleChange("address_city", e.target.value)}
                        placeholder="Vlieland"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Percent className="h-5 w-5" />
                    Instellingen
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Partner type */}
                  <div className="space-y-2">
                    <Label htmlFor="partner_type">Partner type</Label>
                    <Select
                      value={formData.partner_type}
                      onValueChange={(value) => handleChange("partner_type", value)}
                    >
                      <SelectTrigger id="partner_type">
                        <SelectValue placeholder="Selecteer type" />
                      </SelectTrigger>
                      <SelectContent>
                        {PARTNER_TYPE_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-slate-500">
                      Bepaalt welke portaalfuncties zichtbaar zijn voor deze partner
                    </p>
                  </div>

                  <Separator />

                  {/* Activity commission */}
                  <div className="space-y-2">
                    <Label htmlFor="commission">Commissie activiteiten</Label>
                    <div className="flex items-center gap-2">
                      <Input
                        id="commission"
                        type="number"
                        min={0}
                        max={100}
                        step={0.5}
                        value={formData.commission_percentage ?? ""}
                        onChange={(e) =>
                          handleChange("commission_percentage", e.target.value === "" ? null : parseFloat(e.target.value) || 0)
                        }
                        placeholder={String(getDefaultCommissionRate("activity"))}
                        className="w-24"
                      />
                      <span className="text-slate-500">%</span>
                    </div>
                    <p className="text-xs text-slate-500">
                      Over de grondslag exclusief btw van gefactureerde activiteiten. Leeg = standaard
                      ({getDefaultCommissionRate("activity")}% vandaag, per boekingsdatum uit de instellingen).
                    </p>
                  </div>

                  {/* Normtarief bijlage A: docs/plan-partnerafspraken-commissie.md, 22 december 2026 */}
                  {(formData.partner_type === "activity_provider" || formData.partner_type === "both") && (
                    <div className="space-y-2">
                      <Label htmlFor="standard_commission">Normtarief volgens bijlage A</Label>
                      <Select
                        value={formData.standard_commission_percentage == null ? "default" : String(formData.standard_commission_percentage)}
                        onValueChange={(value) => handleChange("standard_commission_percentage", value === "default" ? null : Number(value))}
                      >
                        <SelectTrigger id="standard_commission" className="w-80">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {STANDARD_COMMISSION_OPTIONS.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <p className="text-xs text-slate-500">
                        Wat deze partner volgens de bijlage normaal zou betalen. Rekent niet mee; het portaal toont "normaal betaalt u X%, met u is Y%
                        afgesproken" naast het percentage hierboven.
                      </p>
                    </div>
                  )}

                  {/* Accommodation commission - conditional */}
                  {(formData.partner_type === "accommodation" || formData.partner_type === "both") && (
                    <div className="space-y-2">
                      <Label htmlFor="accommodation_commission">Commissie logies</Label>
                      <div className="flex items-center gap-2">
                        <Input
                          id="accommodation_commission"
                          type="number"
                          min={0}
                          max={100}
                          step={0.5}
                          value={formData.accommodation_commission_percentage ?? ""}
                          onChange={(e) =>
                            handleChange("accommodation_commission_percentage", e.target.value === "" ? null : parseFloat(e.target.value) || 0)
                          }
                          placeholder={String(getDefaultCommissionRate("lodging"))}
                          className="w-24"
                        />
                        <span className="text-slate-500">%</span>
                      </div>
                      <p className="text-xs text-slate-500">
                        Dit percentage over geaccepteerde logiesboekingen
                      </p>
                    </div>
                  )}

                  {/* Extras commission (F&B / faciliteiten / transport) - conditional */}
                  {(formData.partner_type === "accommodation" || formData.partner_type === "both") && (
                    <div className="space-y-2">
                      <Label htmlFor="extras_commission">Commissie hotel-extras (F&B / faciliteiten / transport)</Label>
                      <div className="flex items-center gap-2">
                        <Input
                          id="extras_commission"
                          type="number"
                          min={0}
                          max={100}
                          step={0.5}
                          value={formData.extras_commission_percentage ?? ""}
                          onChange={(e) =>
                            handleChange(
                              "extras_commission_percentage",
                              e.target.value === "" ? null : parseFloat(e.target.value) || 0,
                            )
                          }
                          placeholder={String(formData.accommodation_commission_percentage ?? getDefaultCommissionRate("lodging"))}
                          className="w-24"
                        />
                        <span className="text-slate-500">%</span>
                      </div>
                      <p className="text-xs text-slate-500">
                        Commissie over extras die het hotel apart factureert (faciliteiten, transport, overig). Leeg = zelfde als logies-commissie.
                      </p>
                    </div>
                  )}

                  {/* F&b commission - conditional */}
                  {(formData.partner_type === "accommodation" || formData.partner_type === "both") && (
                    <div className="space-y-2">
                      <Label htmlFor="fb_commission">Commissie eten en drinken (f&b)</Label>
                      <div className="flex items-center gap-2">
                        <Input
                          id="fb_commission"
                          type="number"
                          min={0}
                          max={100}
                          step={0.5}
                          value={formData.fb_commission_percentage ?? ""}
                          onChange={(e) =>
                            handleChange(
                              "fb_commission_percentage",
                              e.target.value === "" ? null : parseFloat(e.target.value) || 0,
                            )
                          }
                          placeholder={String(formData.extras_commission_percentage ?? formData.accommodation_commission_percentage ?? getDefaultCommissionRate("fb"))}
                          className="w-24"
                        />
                        <span className="text-slate-500">%</span>
                      </div>
                      <p className="text-xs text-slate-500">
                        Over eten en drinken uit de definitieve rekening van de partner. Leeg = het extras-percentage, anders logies, anders de standaard
                        ({getDefaultCommissionRate("fb")}% vandaag).
                      </p>
                    </div>
                  )}

                  {partner && <AgreedCommissionSummary partner={partner} />}

                  {/* Akkoord verplicht: docs/plan-partnerafspraken-commissie.md, Akkoord verplicht */}
                  {!isNew && (
                    <div className="space-y-2">
                      <Label htmlFor="agreements_deferred_until">Akkoord op afspraken uitgesteld tot en met</Label>
                      <Input
                        id="agreements_deferred_until"
                        type="date"
                        value={formData.agreements_deferred_until}
                        onChange={(e) => handleChange("agreements_deferred_until", e.target.value)}
                        className="w-48"
                      />
                      <p className="text-xs text-slate-500">
                        Zolang een gepubliceerde afspraak op akkoord wacht, ziet de partner in het portaal alleen de pagina Afspraken. Vul hier een datum in
                        om de partner tot en met die dag toch door te laten, bijvoorbeeld tot na het gesprek over de voorwaarden. Leeg = akkoord verplicht.
                      </p>
                    </div>
                  )}

                  {/* MAP Koppeling */}
                  <div className="space-y-2">
                    <Label htmlFor="map_tenant_slug">MijnActiviteitenPlanner slug</Label>
                    <Input
                      id="map_tenant_slug"
                      value={formData.map_tenant_slug}
                      onChange={(e) => handleChange("map_tenant_slug", e.target.value)}
                      placeholder="bijv. activiteiten-vlieland"
                    />
                    <p className="text-xs text-muted-foreground">
                      De tenant-slug op MijnActiviteitenPlanner. Laat leeg als deze partner geen MAP-koppeling heeft.
                    </p>
                  </div>

                  {formData.map_tenant_slug && (
                    <div className="space-y-2">
                      <Label htmlFor="map_api_key">MAP API Key</Label>
                      <Input
                        id="map_api_key"
                        type="password"
                        value={formData.map_api_key}
                        onChange={(e) => handleChange("map_api_key", e.target.value)}
                        placeholder="API key voor deze tenant"
                      />
                      <p className="text-xs text-muted-foreground">
                        De API key voor deze tenant op MijnActiviteitenPlanner. Wordt veilig opgeslagen.
                      </p>
                    </div>
                  )}

                  {formData.map_tenant_slug && (
                    <div className="space-y-2">
                      <Label htmlFor="map_return_origin">MAP return-origin</Label>
                      <Input
                        id="map_return_origin"
                        value={formData.map_return_origin}
                        onChange={(e) => handleChange("map_return_origin", e.target.value)}
                        placeholder="bijv. https://visitvlieland.nl"
                      />
                      <p className="text-xs text-muted-foreground">
                        Alleen invullen als de klant na betalen op een ánder domein terug moet komen
                        dan bureauvlieland.nl. Deze host moet in MAP bij de API-sleutel onder
                        "Return-URLs" staan, anders weigert MAP de betaling.
                      </p>
                    </div>
                  )}

                  {formData.map_tenant_slug && (
                    <MapPaymentSelftestPanel
                      tenantSlug={formData.map_tenant_slug}
                      partnerName={formData.name}
                    />
                  )}

                  {formData.map_tenant_slug && id && (
                    <MapOfferOverview tenantSlug={formData.map_tenant_slug} partnerId={id} blockLinkBase="/admin/bouwstenen?edit=" />
                  )}




                  <Separator />

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Partner actief</Label>
                      <p className="text-xs text-slate-500">
                        Inactieve partners zijn niet zichtbaar in de configurator
                      </p>
                    </div>
                    <Switch
                      checked={formData.is_active}
                      onCheckedChange={(checked) => handleChange("is_active", checked)}
                    />
                  </div>

                  <Separator />

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Toon op publieke partners-pagina</Label>
                      <p className="text-xs text-slate-500">
                        Partner verschijnt in de openbare partner-directory (alleen niet-gevoelige velden)
                      </p>
                    </div>
                    <Switch
                      checked={formData.is_public}
                      onCheckedChange={(checked) => handleChange("is_public", checked)}
                      disabled={!formData.is_active}
                    />
                  </div>

                  <Separator />

                  {/* Doorverwijzingen (bruiloften en evenementen): docs/plan-bruiloftsdoorverwijzingen.md */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label htmlFor="receives_wedding_referrals">Ontvangt doorverwijzingen</Label>
                        <p className="text-xs text-slate-500">
                          Bruiloften en andere evenementen die het bureau doorzet. Alleen partners met deze instelling zijn te kiezen bij een
                          doorverwijzing onder Doorverwijzingen
                        </p>
                      </div>
                      <Switch
                        id="receives_wedding_referrals"
                        checked={formData.receives_wedding_referrals}
                        onCheckedChange={(checked) => handleChange("receives_wedding_referrals", checked)}
                      />
                    </div>
                    {formData.receives_wedding_referrals && (
                      <div className="space-y-2">
                        <Label htmlFor="wedding_referral_email">E-mailadres voor doorverwijzingen (optioneel)</Label>
                        <div className="relative">
                          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                          <Input
                            id="wedding_referral_email"
                            type="email"
                            value={formData.wedding_referral_email}
                            onChange={(e) => handleChange("wedding_referral_email", e.target.value)}
                            placeholder="doorverwijzingen@bedrijf.nl"
                            className="pl-10"
                          />
                        </div>
                        <p className="text-xs text-slate-500">
                          Leeg = {formData.contact_email ? `het contactadres (${formData.contact_email})` : "het contactadres, en anders het loginadres"}
                        </p>
                      </div>
                    )}
                  </div>

                  {!isNew && partner && (
                    <>
                      <Separator />
                      <div className="space-y-2">
                        <Label>Account status</Label>
                        <div className="flex items-center gap-2">
                          {partner.auth_user_id ? (
                            <>
                              <CheckCircle2 className="h-4 w-4 text-green-600" />
                              <span className="text-sm text-green-600">
                                Heeft login account
                              </span>
                            </>
                          ) : (
                            <>
                              <XCircle className="h-4 w-4 text-slate-400" />
                              <span className="text-sm text-slate-500">
                                Nog niet uitgenodigd
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Password management for partners with accounts */}
                      {partner.auth_user_id && (
                        <div className="space-y-3">
                          <Label className="flex items-center gap-2">
                            <Key className="h-4 w-4" />
                            Wachtwoord beheer
                          </Label>

                          {partner.password_set_at ? (
                            <p className="text-sm text-muted-foreground">
                              Partner heeft een eigen wachtwoord ingesteld op{" "}
                              {format(new Date(partner.password_set_at), "d MMM yyyy", { locale: nl })}.
                            </p>
                          ) : (
                            <p className="text-sm text-muted-foreground">
                              Partner heeft nog geen wachtwoord ingesteld. Stuur een nieuwe set-password link via de knop hieronder.
                            </p>
                          )}

                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={isResettingPassword}
                              onClick={async () => {
                                setIsResettingPassword(true);
                                try {
                                  const { data, error } = await supabase.functions.invoke(
                                    "admin-reset-partner-password",
                                    { body: { partnerId: partner.id } }
                                  );
                                  if (error) throw error;
                                  if (data?.error) throw new Error(data.error);

                                  toast.success("Set-password link verstuurd", {
                                    description: `Er is een nieuwe activatielink gemaild naar ${partner.contact_email || partner.email}.`,
                                  });
                                  fetchPartner();
                                } catch (err) {
                                  reportError(err, { where: "AdminPartnerDetail: Error sending set-password link" });
                                  toast.error("Versturen mislukt", {
                                    description: err instanceof Error ? err.message : "Onbekende fout",
                                  });
                                } finally {
                                  setIsResettingPassword(false);
                                }
                              }}
                            >
                              <Key className={`h-4 w-4 mr-2 ${isResettingPassword ? "animate-pulse" : ""}`} />
                              {isResettingPassword ? "Versturen..." : "Stuur set-password link"}
                            </Button>
                          </div>

                          <p className="text-xs text-muted-foreground">
                            Verstuurt een nieuwe persoonlijke link naar de partner waarmee deze eenmalig zelf een wachtwoord instelt. Het oude wachtwoord blijft tot dan toe geldig.
                          </p>
                        </div>
                      )}
                    </>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Revenue Chart and Unavailability */}
          {!isNew && id && (
            <div className="grid md:grid-cols-2 gap-6">
              <AdminPartnerRevenueChart partnerId={id} />
              <AdminPartnerUnavailability partnerId={id} />
            </div>
          )}

          {/* Afspraken met akkoord in het portaal */}
          {!isNew && id && <PartnerAgreementsCard partnerId={id} />}

          {/* Partner Activity Timeline */}
          {!isNew && id && (
            <AdminPartnerTimeline partnerId={id} />
          )}

          {/* Related Requests */}
          {!isNew && id && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Gerelateerde aanvragen
                </CardTitle>
                <CardDescription>
                  Programma aanvragen met activiteiten van deze partner
                </CardDescription>
              </CardHeader>
                  <CardContent className="p-0">
                    {isLoadingRequests ? (
                      <div className="p-6">
                        <Skeleton className="h-20 w-full" />
                      </div>
                    ) : relatedRequests.length === 0 ? (
                      <div className="p-6 text-center text-slate-500">
                        Geen gerelateerde aanvragen gevonden
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Klant</TableHead>
                              <TableHead>Datum(s)</TableHead>
                              <TableHead>Personen</TableHead>
                              <TableHead>Items</TableHead>
                              <TableHead>Status</TableHead>
                              <TableHead className="w-12"></TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {relatedRequests.map((req) => (
                              <TableRow key={req.id}>
                                <TableCell>
                                  <div>
                                    <p className="font-medium">{req.customer_name}</p>
                                    {req.customer_company && (
                                      <p className="text-sm text-slate-500">{req.customer_company}</p>
                                    )}
                                  </div>
                                </TableCell>
                                <TableCell>
                                  <div className="flex items-center gap-1">
                                    <Calendar className="h-4 w-4 text-slate-400" />
                                    <span className="text-sm">
                                      {req.selected_dates.length > 0
                                        ? format(new Date(req.selected_dates[0]), "EEE d MMM yyyy", { locale: nl })
                                        : "-"}
                                    </span>
                                  </div>
                                </TableCell>
                                <TableCell>
                                  <div className="flex items-center gap-1">
                                    <Users className="h-4 w-4 text-slate-400" />
                                    {req.number_of_people}
                                  </div>
                                </TableCell>
                                <TableCell>
                                  <Badge variant="secondary">
                                    {req.item_count} {req.item_count === 1 ? "item" : "items"}
                                  </Badge>
                                </TableCell>
                                <TableCell>
                                  <Badge
                                    variant={
                                      req.status === "active"
                                        ? "default"
                                        : req.status === "cancelled"
                                        ? "destructive"
                                        : "secondary"
                                    }
                                  >
                                    {req.status === "active"
                                      ? "Actief"
                                      : req.status === "cancelled"
                                      ? "Geannuleerd"
                                      : req.status}
                                  </Badge>
                                </TableCell>
                                <TableCell>
                                  <Button variant="ghost" size="icon" asChild>
                                    <Link to={`/admin/aanvragen/${req.id}`}>
                                      <ExternalLink className="h-4 w-4" />
                                    </Link>
                                  </Button>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    )}
                  </CardContent>
                </Card>
          )}

          {/* Related Accommodation Quotes */}
          {!isNew && id && isAccommodationPartner && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BedDouble className="h-5 w-5" />
                  Gerelateerde logiesaanvragen
                </CardTitle>
                <CardDescription>
                  Logies offertes van deze partner
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                {isLoadingAccommodationQuotes ? (
                  <div className="p-6">
                    <Skeleton className="h-20 w-full" />
                  </div>
                ) : accommodationQuotes.length === 0 ? (
                  <div className="p-6 text-center text-muted-foreground">
                    Geen logiesaanvragen gevonden
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Accommodatie</TableHead>
                          <TableHead>Klant</TableHead>
                          <TableHead>Periode</TableHead>
                          <TableHead className="text-center">Gasten</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead className="w-12"></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {accommodationQuotes.map((quote) => {
                          const req = quote.accommodation_requests;
                          const statusConfig = ACCOMMODATION_QUOTE_STATUS[quote.status] || ACCOMMODATION_QUOTE_STATUS.pending;
                          return (
                            <TableRow key={quote.id}>
                              <TableCell>
                                <p className="font-medium">{quote.accommodation_name || "Logies"}</p>
                              </TableCell>
                              <TableCell>
                                <div>
                                  <p className="font-medium">{req.customer_name}</p>
                                  {req.customer_company && (
                                    <p className="text-sm text-muted-foreground">{req.customer_company}</p>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center gap-1">
                                  <Calendar className="h-4 w-4 text-muted-foreground" />
                                  <span className="text-sm">
                                    {format(new Date(req.arrival_date), "EEE d MMM", { locale: nl })} - {format(new Date(req.departure_date), "EEE d MMM", { locale: nl })}
                                  </span>
                                </div>
                              </TableCell>
                              <TableCell className="text-center">
                                <div className="flex items-center justify-center gap-1">
                                  <Users className="h-4 w-4 text-muted-foreground" />
                                  {req.number_of_guests}
                                </div>
                              </TableCell>
                              <TableCell>
                                <Badge variant={statusConfig.variant}>
                                  {statusConfig.label}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                <Button variant="ghost" size="icon" asChild>
                                  <Link to={`/admin/logies/${req.id}`}>
                                    <ExternalLink className="h-4 w-4" />
                                  </Link>
                                </Button>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </AdminLayout>
      {!isNew && partner && (
        <SendWhatsAppDialog
          open={whatsappOpen}
          onOpenChange={setWhatsappOpen}
          defaultPhone={formData.phone}
          partnerId={partner.id}
          contextLabel={partner.name}
        />
      )}
    </>
  );
};

export default AdminPartnerDetail;
