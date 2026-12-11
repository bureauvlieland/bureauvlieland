import { useState, useRef, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { Helmet } from "react-helmet";
import { format, addDays, differenceInCalendarDays } from "date-fns";
import {
  describeQuoteValidity,
  firstProgramDate,
  isQuoteValidUntilDateDisabled,
  suggestQuoteValidUntil,
} from "@/lib/quoteValidity";
import { nl } from "date-fns/locale";
import { jsPDF } from "jspdf";
import html2canvas from "html2canvas";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import {
  ArrowLeft,
  Calendar as CalendarIcon,
  Download,
  Send,
  Loader2,
  FileText,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { getBlockImage } from "@/lib/buildingBlockUtils";
import type { BuildingBlock } from "@/types/buildingBlock";
import { getDisplayLineTotal, getNumberOfDays, isPerPersonItem, isPerDayItem } from "@/lib/portalPricing";
import { reportError } from "@/lib/errorReporting";


interface ProgramRequest {
  id: string;
  reference_number: string | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  customer_company: string | null;
  number_of_people: number;
  selected_dates: string[];
  quote_valid_until: string | null;
  quote_personal_message: string | null;
  linked_accommodation_id: string | null;
  invoicing_mode: string | null;
}

interface ProgramItem {
  id: string;
  block_id: string | null;
  block_name: string;
  block_category: string;
  block_type: string;
  provider_name: string;
  block_short_description?: string | null;
  block_description?: string | null;
  day_index: number;
  preferred_time: string | null;
  item_quote_status: string | null;
  admin_price_override: number | null;
  admin_price_notes: string | null;
  quoted_price: number | null;
  price_type: string | null;
  override_people: number | null;
  image_url: string | null;
  image_asset: string | null;
}

interface AccommodationQuoteData {
  id: string;
  accommodation_name: string;
  partner_name: string;
  price_total: number;
  price_per_person_per_night: number | null;
  price_includes_vat: boolean;
  vat_rate: number;
  arrival_date: string;
  departure_date: string;
  nights: number;
}

interface AccommodationExtraData {
  id: string;
  name: string;
  description: string | null;
  quantity: number;
  unit_price: number;
  pricing_type: string;
  price_includes_vat: boolean;
  vat_rate: number;
}

const AdminQuotePreview = () => {
  const { id = "" } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const pdfRef = useRef<HTMLDivElement>(null);
  const [templateLoading, setTemplateLoading] = useState(false);

  const [request, setRequest] = useState<ProgramRequest | null>(null);
  const [items, setItems] = useState<ProgramItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [vatRateMap, setVatRateMap] = useState<Record<string, number>>({});
  const [accommodationQuote, setAccommodationQuote] = useState<AccommodationQuoteData | null>(null);
  const [accommodationExtras, setAccommodationExtras] = useState<AccommodationExtraData[]>([]);
  const [accommodationRequest, setAccommodationRequest] = useState<{
    arrival_date: string;
    departure_date: string;
    number_of_guests: number;
    accommodation_type: string;
  } | null>(null);

  // Form state
  const defaultValidUntil = suggestQuoteValidUntil({}).date;
  const [validUntil, setValidUntil] = useState<Date>(defaultValidUntil);
  const [personalMessage, setPersonalMessage] = useState("");

  // Voorstel: één maand vóór aankomst; bij late aanvragen een korte-termijn-datum.
  const validitySuggestion = suggestQuoteValidUntil({
    arrivalDate: firstProgramDate(request?.selected_dates),
  });

  useEffect(() => {
    if (!id) return;
    let fetched = false;
    const doFetch = () => {
      if (!fetched) { fetched = true; fetchData(); }
    };
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session) doFetch();
      else if (event === 'SIGNED_OUT') navigate("/admin/projecten");
    });
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) doFetch();
    });
    return () => subscription.unsubscribe();
  }, [id]);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const { data: requestData, error: requestError } = await supabase
        .from("program_requests")
        .select("*")
        .eq("id", id)
        .maybeSingle();

      if (requestError) throw requestError;
      if (!requestData) {
        toast.error("Aanvraag niet gevonden");
        navigate("/admin/projecten");
        return;
      }
      setRequest(requestData as ProgramRequest);

      // Set existing values if present
      if (requestData.quote_valid_until) {
        setValidUntil(new Date(requestData.quote_valid_until));
      } else {
        // Standaard: één maand vóór aankomst (zie src/lib/quoteValidity.ts).
        const arrival = firstProgramDate(requestData.selected_dates as string[] | null);
        if (arrival) {
          setValidUntil(suggestQuoteValidUntil({ arrivalDate: arrival }).date);
        }
      }
      if (requestData.quote_personal_message) {
        setPersonalMessage(requestData.quote_personal_message);
      }

      const { data: itemsData, error: itemsError } = await supabase
        .from("program_request_items")
        .select("*")
        .eq("request_id", id)
        .neq("status", "cancelled")
        .order("day_index", { ascending: true });

      if (itemsError) throw itemsError;
      const fetchedItems = (itemsData as unknown as ProgramItem[]).map(item => ({
        ...item, image_url: item.image_url ?? null, image_asset: item.image_asset ?? null,
      }));
      setItems(fetchedItems);

      // Fetch VAT rates + images from building_blocks
      const blockIds = fetchedItems.map(i => i.block_id).filter(Boolean) as string[];
      if (blockIds.length > 0) {
        const { data: blocks } = await supabase
          .from("building_blocks")
          .select("id, vat_rate, image_url, image_asset, short_description, description")
          .in("id", blockIds);
        if (blocks) {
          const map: Record<string, number> = {};
          const enriched = fetchedItems.map(item => {
            const block = blocks.find(b => b.id === item.block_id);
            if (block) {
              map[block.id] = block.vat_rate ?? 21;
              return { ...item, image_url: block.image_url, image_asset: block.image_asset, block_short_description: block.short_description, block_description: block.description };
            }
            return item;
          });
          setVatRateMap(map);
          setItems(enriched);
        }
      }

      // Fetch linked accommodation request + quote + extras
      if (requestData.linked_accommodation_id) {
        const { data: accReq } = await supabase
          .from("accommodation_requests")
          .select("id, arrival_date, departure_date, number_of_guests, accommodation_type")
          .eq("id", requestData.linked_accommodation_id)
          .maybeSingle();

        // Zonder vastgelegde datums (kort formulier) blijft het logiesblok weg.
        if (accReq && accReq.arrival_date && accReq.departure_date) {
          const arrivalDate = accReq.arrival_date;
          const departureDate = accReq.departure_date;
          setAccommodationRequest({
            arrival_date: arrivalDate,
            departure_date: departureDate,
            number_of_guests: accReq.number_of_guests,
            accommodation_type: accReq.accommodation_type,
          });

          const { data: quoteData } = await supabase
            .from("accommodation_quotes")
            .select("*, partner:partners(name)")
            .eq("request_id", accReq.id)
            .in("status", ["selected", "submitted"])
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle();

          if (quoteData) {
            const nights = differenceInCalendarDays(
              new Date(departureDate),
              new Date(arrivalDate)
            );
            setAccommodationQuote({
              id: quoteData.id,
              accommodation_name: quoteData.accommodation_name,
              partner_name: (quoteData.partner as any)?.name || "Onbekend",
              price_total: quoteData.price_total,
              price_per_person_per_night: quoteData.price_per_person_per_night,
              price_includes_vat: quoteData.price_includes_vat ?? true,
              vat_rate: quoteData.vat_rate ?? 9,
              arrival_date: arrivalDate,
              departure_date: departureDate,
              nights,
            });

            // Fetch extras
            const { data: extrasData } = await supabase
              .from("accommodation_quote_extras")
              .select("*")
              .eq("quote_id", quoteData.id)
              .order("sort_order", { ascending: true });

            if (extrasData) {
              setAccommodationExtras(
                extrasData.map((e) => ({
                  id: e.id,
                  name: e.name,
                  description: e.description,
                  quantity: e.quantity,
                  unit_price: e.unit_price,
                  pricing_type: e.pricing_type,
                  price_includes_vat: e.price_includes_vat ?? true,
                  vat_rate: e.vat_rate ?? 9,
                }))
              );
            }
          }
        }
      }
    } catch (error) {
      reportError(error, { where: "AdminQuotePreview: Error fetching data" });
      toast.error("Fout bij laden offerte");
      navigate("/admin/projecten");
    } finally {
      setIsLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("nl-NL", {
      style: "currency",
      currency: "EUR",
    }).format(amount);
  };

  const getItemPrice = (item: ProgramItem) => {
    return item.admin_price_override ?? item.quoted_price ?? 0;
  };

  /** Group total: single source of truth via portalPricing.getDisplayLineTotal */
  const getItemTotal = (item: ProgramItem) => {
    const people = item.override_people ?? request?.number_of_people ?? 1;
    const days = getNumberOfDays(request?.selected_dates);
    return getDisplayLineTotal(item as any, people, days) ?? 0;
  };


  const getExtraTotal = (extra: AccommodationExtraData) => {
    if (extra.pricing_type === 'fixed') return extra.unit_price;
    return extra.unit_price * extra.quantity;
  };


  const generatePDF = async (): Promise<Blob | null> => {
    if (!pdfRef.current) return null;

    setIsGenerating(true);
    try {
      const canvas = await html2canvas(pdfRef.current, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: "#ffffff",
      });

      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      const imgWidth = 210; // A4 width in mm
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      // Add pages if content is taller than A4
      let heightLeft = imgHeight;
      let position = 0;
      const pageHeight = 297; // A4 height in mm

      pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft > 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      return pdf.output("blob");
    } catch (error) {
      reportError(error, { where: "AdminQuotePreview: Error generating PDF" });
      toast.error("Fout bij genereren PDF");
      return null;
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = async () => {
    const pdfBlob = await generatePDF();
    if (pdfBlob && request) {
      const url = URL.createObjectURL(pdfBlob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `Offerte-${request.reference_number || request.customer_name}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      toast.success("PDF gedownload");
    }
  };

  const handleSend = async () => {
    if (!request) return;

    setIsSending(true);
    try {
      // Generate PDF blob
      const pdfBlob = await generatePDF();
      if (!pdfBlob) {
        toast.error("Kon PDF niet genereren");
        setIsSending(false);
        return;
      }

      const pdfFilename = `Voorstel-${request.reference_number || request.customer_name}.pdf`;

      // Upload PDF directly to storage from the frontend
      const storagePath = `${request.id}/${Date.now()}.pdf`;
      const { error: uploadError } = await supabase.storage
        .from("quote-documents")
        .upload(storagePath, pdfBlob, { contentType: "application/pdf", upsert: true });

      if (uploadError) {
        reportError(uploadError, { where: "AdminQuotePreview: Error uploading PDF" });
        toast.error("Kon PDF niet uploaden");
        setIsSending(false);
        return;
      }

      const { error } = await supabase.functions.invoke("send-quote-offer", {
        body: {
          requestId: request.id,
          validUntil: format(validUntil, "yyyy-MM-dd"),
          personalMessage: personalMessage || undefined,
          origin: window.location.origin,
          pdfStoragePath: storagePath,
          pdfFilename,
        },
      });

      if (error) throw error;

      toast.success("Offerte met PDF verstuurd naar klant");
      navigate(`/admin/projecten/${request.id}`);
    } catch (error) {
      reportError(error, { where: "AdminQuotePreview: Error sending quote" });
      toast.error("Fout bij versturen offerte");
    } finally {
      setIsSending(false);
    }
  };

  if (isLoading) {
    return (
      <AdminLayout>
        <div className="p-6 space-y-6">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-[600px]" />
        </div>
      </AdminLayout>
    );
  }

  if (!request) return null;

  
  const groupedByDay = items.reduce((acc, item) => {
    const day = item.day_index;
    if (!acc[day]) acc[day] = [];
    acc[day].push(item);
    return acc;
  }, {} as Record<number, ProgramItem[]>);

  // Sort each day's items by preferred_time (items without time at the end)
  Object.values(groupedByDay).forEach(dayItems => {
    dayItems.sort((a, b) => {
      if (!a.preferred_time && !b.preferred_time) return 0;
      if (!a.preferred_time) return 1;
      if (!b.preferred_time) return -1;
      return a.preferred_time.localeCompare(b.preferred_time);
    });
  });

  return (
    <>
      <Helmet>
        <title>Offerte Preview | Admin | Bureau Vlieland</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <AdminLayout>
        <div className="p-6 space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" asChild>
                <Link to={`/admin/projecten/${request.id}`}>
                  <ArrowLeft className="h-5 w-5" />
                </Link>
              </Button>
              <div>
                <h1 className="text-2xl font-bold">Offerte Preview</h1>
                <p className="text-muted-foreground">
                  {request.customer_name} - {request.reference_number}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                onClick={handleDownload}
                disabled={isGenerating}
              >
                {isGenerating ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Download className="h-4 w-4 mr-2" />
                )}
                Download PDF
              </Button>
              <Button onClick={handleSend} disabled={isSending}>
                {isSending ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Send className="h-4 w-4 mr-2" />
                )}
                Verstuur naar klant
              </Button>
            </div>
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            {/* Settings sidebar */}
            <Card className="lg:order-2">
              <CardContent className="p-6 space-y-6">
                <div>
                  <h3 className="font-semibold mb-4">Verstuur-instellingen</h3>
                  
                  {/* Validity date */}
                  <div className="space-y-2 mb-4">
                    <Label>Offerte geldig tot</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className={cn(
                            "w-full justify-start text-left font-normal",
                            !validUntil && "text-muted-foreground"
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {validUntil
                            ? format(validUntil, "EEE d MMMM yyyy", { locale: nl })
                            : "Selecteer datum"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={validUntil}
                          onSelect={(date) => date && setValidUntil(date)}
                          disabled={(date) =>
                            isQuoteValidUntilDateDisabled(date, {
                              arrivalDate: validitySuggestion.arrival,
                            })
                          }
                          initialFocus
                          className="pointer-events-auto"
                        />
                      </PopoverContent>
                    </Popover>
                    <div className="flex flex-wrap items-center gap-2">
                      <p
                        className={cn(
                          "text-xs",
                          validitySuggestion.mode === "short_term"
                            ? "text-amber-600 dark:text-amber-500"
                            : "text-muted-foreground"
                        )}
                      >
                        {describeQuoteValidity(validitySuggestion)}
                      </p>
                      {validUntil.getTime() !== validitySuggestion.date.getTime() && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-xs"
                          onClick={() => setValidUntil(validitySuggestion.date)}
                        >
                          Standaard
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Personal message */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label>Persoonlijke tekst (optioneel)</Label>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-xs h-7"
                        disabled={templateLoading}
                        onClick={async () => {
                          setTemplateLoading(true);
                          try {
                            const { data: tpl, error } = await supabase
                              .from("email_templates")
                              .select("body_html")
                              .eq("id", "quote_offer_customer")
                              .eq("is_active", true)
                              .maybeSingle();
                            if (error || !tpl) {
                              toast.info("Geen standaard mailtekst gevonden");
                              return;
                            }
                            // Extract plain text intro from the HTML template
                            const dates = request.selected_dates?.length
                              ? request.selected_dates.map(d => format(new Date(d), "EEE d MMMM yyyy", { locale: nl })).join(" – ")
                              : "Nog niet bepaald";
                            const companyName = request.customer_company || "u";
                            const validUntilStr = format(validUntil, "EEE d MMMM yyyy", { locale: nl });

                            // Build a plain-text version from the template content
                            let plainText = `Beste ${request.customer_name},\n\nHierbij ontvangt u ons maatwerkvoorstel voor uw evenement op Vlieland. Wij hebben dit programma speciaal voor ${companyName} samengesteld.\n\nProgrammadetails:\n- Data: ${dates}\n- Aantal personen: ${request.number_of_people}\n- Geldig tot: ${validUntilStr}\n\nU kunt het programma bekijken en goedkeuren via de knop in de e-mail. Uiteraard kunnen we onderdelen en tijden vooraf nog aanpassen.\n\nLet op: de prijzen op onderdeelniveau zijn voorlopig. De onderdelen staan onder voorbehoud van beschikbaarheid en worden voorlopig voor u genoteerd. Zodra u het programma heeft goedgekeurd, zetten wij de uitvragen richting onze partners uit, bevestigen we de reservering en worden de definitieve prijzen bekend.\n\nHeeft u vragen? Neem contact op via hallo@bureauvlieland.nl of 0562 700 208.\n\nMet vriendelijke groet,\nErwin Soolsma\nBureau Vlieland`;

                            setPersonalMessage(plainText);
                            toast.success("Standaard mailtekst geladen");
                          } catch {
                            toast.error("Kon template niet laden");
                          } finally {
                            setTemplateLoading(false);
                          }
                        }}
                      >
                        <FileText className="h-3 w-3 mr-1" />
                        Standaard tekst
                      </Button>
                    </div>
                    <Textarea
                      placeholder={`Beste ${request.customer_name},\n\nHierbij ons maatwerkvoorstel...`}
                      value={personalMessage}
                      onChange={(e) => setPersonalMessage(e.target.value)}
                      rows={5}
                    />
                    <p className="text-xs text-muted-foreground">
                      Deze tekst wordt toegevoegd aan de e-mail.
                    </p>
                  </div>
                </div>

                <Separator />

                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Ontvanger:</span>
                    <span>{request.customer_email}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Activiteiten:</span>
                    <span>{items.length} items</span>
                  </div>
                  {accommodationQuote && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Logies:</span>
                      <span>{accommodationQuote.accommodation_name}</span>
                    </div>
                  )}
                  {accommodationExtras.length > 0 && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Logies extra's:</span>
                      <span>{accommodationExtras.length} items</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* PDF Preview */}
            <div className="lg:col-span-2 lg:order-1">
              <Card>
                <CardContent className="p-0">
                  <div className="bg-slate-100 p-4 rounded-t-lg border-b flex items-center gap-2">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium">PDF Preview</span>
                  </div>
                  
                  <div className="p-4 overflow-auto max-h-[800px]">
                    {/* PDF Content - This gets rendered to PDF */}
                    <div
                      ref={pdfRef}
                      className="bg-white p-8 shadow-lg max-w-[210mm] mx-auto"
                      style={{ fontFamily: "Arial, sans-serif" }}
                    >
                      {/* Header */}
                      <div className="flex justify-between items-start mb-8">
                        <div>
                          <h1 className="text-2xl font-bold text-[#1e3a5f]">
                            Bureau Vlieland
                          </h1>
                          <p className="text-sm text-gray-500 mt-1">
                            Maatwerkvoorstel
                          </p>
                        </div>
                        <div className="text-right text-sm">
                          <p className="font-semibold">{request.reference_number}</p>
                          <p className="text-gray-500">
                            {format(new Date(), "EEE d MMMM yyyy", { locale: nl })}
                          </p>
                        </div>
                      </div>

                      {/* Customer info */}
                      <div className="bg-gray-50 p-4 rounded-lg mb-6">
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <p className="text-gray-500">Klant</p>
                            <p className="font-semibold">{request.customer_name}</p>
                            {request.customer_company && (
                              <p>{request.customer_company}</p>
                            )}
                          </div>
                          <div>
                            <p className="text-gray-500">Evenement details</p>
                            <p className="font-semibold">
                              {request.number_of_people} personen
                            </p>
                            <p>
                              {request.selected_dates
                                .map((d) => format(new Date(d), "EEE d MMM", { locale: nl }))
                                .join(" - ")}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Program by day */}
                      <h2 className="text-lg font-semibold mb-4 text-[#1e3a5f]">
                        Programma-overzicht
                      </h2>

                      {Object.entries(groupedByDay).map(([dayIndex, dayItems]) => (
                        <div key={dayIndex} className="mb-6">
                          <h3 className="font-semibold text-sm bg-[#1e3a5f] text-white px-3 py-2 rounded">
                            Dag {Number(dayIndex) + 1} -{" "}
                            {format(
                              new Date(request.selected_dates[Number(dayIndex)]),
                              "EEE d MMMM yyyy",
                              { locale: nl }
                            )}
                          </h3>
                          <table className="w-full mt-2">
                            <thead>
                              <tr className="text-left text-xs text-gray-500 border-b">
                                <th className="py-2 w-12"></th>
                                <th className="py-2 w-16">Tijd</th>
                                <th className="py-2">Activiteit</th>
                                <th className="py-2 text-right">Prijs</th>
                              </tr>
                            </thead>
                            <tbody>
                              {dayItems.map((item) => {
                                const imgSrc = (item.image_url || item.image_asset)
                                  ? getBlockImage({ image_url: item.image_url, image_asset: item.image_asset } as BuildingBlock)
                                  : null;
                                return (
                                  <tr key={item.id} className="border-b border-gray-100">
                                    <td className="py-2 w-12">
                                      {imgSrc ? (
                                        <img
                                          src={imgSrc}
                                          alt={item.block_name}
                                          className="w-10 h-10 rounded object-cover"
                                          crossOrigin="anonymous"
                                        />
                                      ) : (
                                        <div
                                          className="w-10 h-10 rounded flex items-center justify-center text-white text-sm font-bold"
                                          style={{ backgroundColor: "#1e3a5f" }}
                                        >
                                          {item.block_name.charAt(0).toUpperCase()}
                                        </div>
                                      )}
                                    </td>
                                    <td className="py-3 text-sm w-16">
                                      {item.preferred_time || "-"}
                                    </td>
                                    <td className="py-3">
                                      <div className="flex items-start justify-between gap-2">
                                        <p className="font-medium text-sm">{item.block_name}</p>
                                        {item.block_type !== "self_arranged" && (
                                          <span className="text-xs text-gray-500 whitespace-nowrap shrink-0">
                                            {item.override_people ?? request.number_of_people} pax
                                          </span>
                                        )}
                                      </div>
                                      {item.admin_price_notes ? (
                                        <p className="text-xs text-gray-500">
                                          {item.admin_price_notes}
                                        </p>
                                      ) : item.block_short_description ? (
                                        <p className="text-xs text-gray-500">
                                          {item.block_short_description}
                                        </p>
                                      ) : null}
                                      <p className="text-xs text-gray-400">
                                        {item.provider_name}
                                      </p>
                                    </td>
                                    <td className="py-3 text-right text-sm font-medium whitespace-nowrap">
                                      {item.block_type === "self_arranged" ? (
                                        <span className="text-xs text-gray-400 italic">Zelf te regelen</span>
                                      ) : item.price_type === 'on_request' && item.admin_price_override == null ? (
                                        <span className="text-xs text-gray-400 italic">Op aanvraag</span>
                                      ) : (
                                        <>
                                          {formatCurrency(getDisplayLineTotal(item as any, item.override_people ?? request.number_of_people ?? 1, getNumberOfDays(request.selected_dates)) ?? 0)}
                                          <span className="text-xs text-gray-400 ml-1">totaal</span>
                                        </>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      ))}

                      {/* Logies section */}
                      {accommodationQuote && (
                        <div className="mb-6">
                          <h2 className="text-lg font-semibold mb-4 text-[#1e3a5f]">
                            Logies
                          </h2>
                          <div className="bg-gray-50 p-4 rounded-lg mb-4">
                            <div className="flex justify-between items-start">
                              <div>
                                <p className="font-semibold">{accommodationQuote.accommodation_name}</p>
                                <p className="text-sm text-gray-500">{accommodationQuote.partner_name}</p>
                                <p className="text-sm text-gray-500 mt-1">
                                  {format(new Date(accommodationQuote.arrival_date), "EEE d MMM", { locale: nl })} -{" "}
                                  {format(new Date(accommodationQuote.departure_date), "EEE d MMM yyyy", { locale: nl })}
                                  {" · "}{accommodationQuote.nights} {accommodationQuote.nights === 1 ? "nacht" : "nachten"}
                                </p>
                                {accommodationQuote.price_per_person_per_night && (
                                  <p className="text-xs text-gray-400 mt-1">
                                    {formatCurrency(accommodationQuote.price_per_person_per_night)} p.p.p.n.
                                  </p>
                                )}
                              </div>
                              <div className="text-right">
                                <p className="font-semibold">{formatCurrency(accommodationQuote.price_total)}</p>
                                <p className="text-xs text-gray-400">incl. {accommodationQuote.vat_rate}% BTW</p>
                              </div>
                            </div>
                          </div>

                          {/* Accommodation extras */}
                          {accommodationExtras.length > 0 && (
                            <>
                              <h3 className="font-semibold text-sm bg-[#1e3a5f] text-white px-3 py-2 rounded">
                                Extra's bij logies
                              </h3>
                              <table className="w-full mt-2">
                                <thead>
                                  <tr className="text-left text-xs text-gray-500 border-b">
                                    <th className="py-2">Omschrijving</th>
                                    <th className="py-2 text-right">Aantal</th>
                                    <th className="py-2 text-right">Stukprijs</th>
                                    <th className="py-2 text-right">Subtotaal</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {accommodationExtras.map((extra) => (
                                    <tr key={extra.id} className="border-b border-gray-100">
                                      <td className="py-3">
                                        <p className="font-medium text-sm">{extra.name}</p>
                                        {extra.description && (
                                          <p className="text-xs text-gray-500">{extra.description}</p>
                                        )}
                                      </td>
                                      <td className="py-3 text-right text-sm">
                                        {extra.pricing_type === 'fixed' ? '-' : extra.quantity}
                                      </td>
                                      <td className="py-3 text-right text-sm">
                                        {formatCurrency(extra.unit_price)}
                                        <span className="text-xs text-gray-400 ml-1">
                                          {extra.pricing_type === 'per_person' ? 'p.p.' : 'totaal'}
                                        </span>
                                      </td>
                                      <td className="py-3 text-right text-sm font-medium">
                                        {formatCurrency(getExtraTotal(extra))}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </>
                          )}
                        </div>
                      )}

                      {/* Pending accommodation request info */}
                      {accommodationRequest && !accommodationQuote && (
                        <div className="mb-6">
                          <h2 className="text-lg font-semibold mb-4 text-[#1e3a5f]">
                            Logies
                          </h2>
                          <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg text-sm">
                            <p className="font-semibold text-amber-800 mb-1">Logiesaanvraag in behandeling</p>
                            <p className="text-amber-700">
                              Er loopt een logiesaanvraag voor{" "}
                              {format(new Date(accommodationRequest.arrival_date), "EEE d MMMM", { locale: nl })} -{" "}
                              {format(new Date(accommodationRequest.departure_date), "EEE d MMMM yyyy", { locale: nl })}
                              {" "}voor {accommodationRequest.number_of_guests} gasten.
                              {" "}Wij verwachten binnenkort voorstellen van accommodatiepartners.
                            </p>
                            {accommodationRequest.accommodation_type && accommodationRequest.accommodation_type !== "no_preference" && (
                              <p className="text-amber-600 mt-1 text-xs">
                                Voorkeur: {
                                  { hotel: "Hotel", vacation_home: "Vakantiewoning", group_accommodation: "Groepsaccommodatie", camping: "Camping" }[accommodationRequest.accommodation_type] || accommodationRequest.accommodation_type
                                }
                              </p>
                            )}
                          </div>
                        </div>
                      )}

                      <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg text-sm">
                        <p className="font-semibold text-blue-900 mb-1">Indicatief voorstel</p>
                        <p className="text-blue-800">
                          De genoemde prijzen voor activiteiten zijn gebaseerd op onze actuele tarieven en zijn indicatief. Na uw akkoord nemen wij contact op met de betrokken partners om beschikbaarheid en definitieve prijzen te bevestigen. U kunt de voortgang hiervan volgen in uw klantomgeving.
                        </p>
                        {accommodationQuote && (
                          <p className="text-blue-800 mt-2">
                            De prijzen voor logies zijn gebaseerd op een actuele aanbieding van de accommodatiepartner en zijn reeds in optie gezet voor genoemde data.
                          </p>
                        )}
                      </div>

                      {/* Validity */}
                      <div className="mt-4 p-4 bg-amber-50 border border-amber-200 rounded-lg text-sm">
                        <p className="font-semibold text-amber-800">
                          Dit voorstel is geldig tot{" "}
                          {format(validUntil, "EEE d MMMM yyyy", { locale: nl })}
                        </p>
                        <p className="text-amber-700 mt-1">
                          U kunt de status van deze aanvraag volgen in uw klantomgeving.
                        </p>
                      </div>

                      {/* Footer */}
                      <div className="mt-8 pt-4 border-t text-xs text-gray-500">
                        <div className="flex justify-between">
                          <div>
                            <p className="font-semibold text-gray-700">Bureau Vlieland</p>
                            <p>hallo@bureauvlieland.nl | 0562 700 208</p>
                          </div>
                          <div className="text-right">
                            <p>Prijzen voor activiteiten zijn indicatief en onder voorbehoud van beschikbaarheid.</p>
                            <p>Facturatie kan geschieden door partners.</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </AdminLayout>
    </>
  );
};

export default AdminQuotePreview;
