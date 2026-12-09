import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { format, subHours } from "date-fns";
import { nl } from "date-fns/locale";
import type { CartItemDetail } from "@/types/buildingBlock";
import { usePublishedBuildingBlocks, getBlockById } from "@/hooks/useBuildingBlocks";
import { Loader2, User, Mail, Phone, Building2, RotateCcw } from "lucide-react";
import { Card } from "@/components/ui/card";
import { FormField, Notice, SectionHeader, SubmitNote, WizardFooter } from "@/components/system";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BUDGET_BANDS, budgetBandLabel, isBudgetBand } from "@/lib/requestForm";
import { supabase } from "@/integrations/supabase/client";
import { generateCustomerToken } from "@/types/programRequest";
import { trackProgramRequestSubmitted, trackSubmitFailed } from "@/lib/analytics";
import { getEntryPage, inferEventTypeFromPath, buildAttribution } from "@/lib/entryPageTracker";
import { HowItWorksBlock } from "./HowItWorksBlock";
import { DEFAULT_ACCOMMODATION_WISH, type AccommodationWish } from "@/types/accommodation";
import { availabilityWindow, type TransportPreferences, type WizardSituation } from "@/lib/programWizardCart";
import { isDutchMobileNumber, DUTCH_MOBILE_PHONE_ERROR } from "@/lib/dutchMobilePhone";
import { InfoTooltip } from "./InfoTooltip";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";

interface CheckoutContactFormProps {
  cartItems: CartItemDetail[];
  numberOfPeople: number;
  selectedDates: Date[];
  accommodationWish?: AccommodationWish;
  /** Situatie en vervoerskeuze uit de wizard; ontbreekt bij Snel-aanvragen. */
  wizardSituation?: WizardSituation;
  transportPrefs?: TransportPreferences;
  onBack: () => void;
  onSuccess: (customerToken: string) => void;
}

export const CheckoutContactForm = ({
  cartItems,
  numberOfPeople,
  selectedDates,
  accommodationWish = DEFAULT_ACCOMMODATION_WISH,
  wizardSituation,
  transportPrefs,
  onBack,
  onSuccess,
}: CheckoutContactFormProps) => {
  
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResendingLink, setIsResendingLink] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [duplicateWarningOpen, setDuplicateWarningOpen] = useState(false);
  const [existingRequest, setExistingRequest] = useState<{
    id: string;
    reference: string | null;
    quoteStatus: string | null;
    createdAt: string;
    sameDatesAndSize: boolean;
  } | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    company: "",
    notes: "",
  });
  // Budgetindicatie (plan website 2027, fase 1): verplicht, "weet ik nog niet"
  // mag. Gaat als eerste regel mee in de notities en naar de bevestigingsmail.
  const [budgetBand, setBudgetBand] = useState<string>("");
  const budgetLabel = budgetBandLabel(budgetBand);
  const notesWithBudget = [budgetLabel ? `Budget: ${budgetLabel}` : "", formData.notes.trim()].filter(Boolean).join("\n\n");

  const entryPage = getEntryPage();
  const inferredEventType = entryPage ? inferEventTypeFromPath(entryPage.path) : null;
  const { data: allBlocks = [] } = usePublishedBuildingBlocks();

  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    setTouched((prev) => ({ ...prev, [e.target.name]: true }));
  };

  // Live validatie: fouten verschijnen pas nadat een veld is verlaten
  // (touched), en verdwijnen meteen zodra de gebruiker ze corrigeert.
  const fieldErrors: { name?: string; email?: string; phone?: string; budget?: string } = {
    name: formData.name.trim() ? undefined : "Naam is verplicht.",
    email: !formData.email.trim()
      ? "E-mailadres is verplicht."
      : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())
        ? "Voer een geldig e-mailadres in."
        : undefined,
    phone: !formData.phone.trim()
      ? "Mobiel nummer is verplicht."
      : !isDutchMobileNumber(formData.phone)
        ? DUTCH_MOBILE_PHONE_ERROR
        : undefined,
    budget: isBudgetBand(budgetBand) ? undefined : "Kies een bandbreedte, of \"weet ik nog niet\".",
  };

  // Client-side dedup-hash op email + dates + cart. Voorkomt dat een dubbele
  // klik (of refresh + opnieuw verzenden) zelfs maar de DB-check bereikt.
  // NB: lokale datum-format (geen toISOString) — UTC-shift zou de hash een
  // dag later/eerder maken en dedup omzeilen.
  const buildSubmitHash = () => {
    const dateKey = selectedDates.map((d) => format(d, "yyyy-MM-dd")).sort().join(",");
    const cartKey = cartItems
      .map((i) => `${i.blockId}@${i.dayIndex ?? 0}`)
      .sort()
      .join("|");
    return `bv:submit:${formData.email.trim().toLowerCase()}:${dateKey}:${cartKey}`;
  };

  const checkClientDedup = (): { blocked: boolean; reason?: "in_flight" | "recent" } => {
    try {
      const key = buildSubmitHash();
      const raw = sessionStorage.getItem(key);
      if (!raw) return { blocked: false };
      const { ts, state } = JSON.parse(raw) as { ts: number; state: "in_flight" | "success" };
      const ageMs = Date.now() - ts;
      if (state === "in_flight" && ageMs < 60_000) return { blocked: true, reason: "in_flight" };
      if (state === "success" && ageMs < 60 * 60_000) return { blocked: true, reason: "recent" };
    } catch { /* sessionStorage unavailable: skip */ }
    return { blocked: false };
  };

  const markSubmit = (state: "in_flight" | "success") => {
    try {
      sessionStorage.setItem(buildSubmitHash(), JSON.stringify({ ts: Date.now(), state }));
    } catch { /* no-op */ }
  };

  const checkForDuplicateAndSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return; // belt-and-braces against double submit
    // Lock synchroon, vóór de async dedup-checks hieronder. Anders wint een
    // snelle tweede klik de race tegen de twee awaits hieronder (isSubmitting
    // werd pas in executeSubmit() true) en komt er alsnog een dubbele
    // aanvraag door — gezien in productie, twee inserts enkele seconden na
    // elkaar op hetzelfde e-mailadres, ondanks de guards hieronder.
    setIsSubmitting(true);

    const dedup = checkClientDedup();
    if (dedup.blocked) {
      setSubmitError(
        dedup.reason === "in_flight"
          ? "Uw aanvraag wordt zojuist verstuurd. Een moment geduld — u krijgt binnen enkele seconden bevestiging."
          : "Deze aanvraag is zojuist al verstuurd. Controleer uw inbox en spam-folder. Bel ons gerust op 0562 700 208 als u geen bevestiging heeft ontvangen."
      );
      setIsSubmitting(false);
      return;
    }

    const fiveMinutesAgo = subHours(new Date(), 0.0833).toISOString(); // 5 min

    try {
      // Hard block: same email + non-cancelled aanvraag in laatste 5 min
      const { data: recent } = await supabase
        .from("program_requests")
        .select("id, reference_number, created_at")
        .eq("customer_email", formData.email)
        .neq("status", "cancelled")
        .gte("created_at", fiveMinutesAgo)
        .order("created_at", { ascending: false })
        .limit(1);

      if (recent && recent.length > 0) {
        setSubmitError(
          `Uw aanvraag is zojuist al verstuurd (referentie ${recent[0].reference_number ?? "wordt aangemaakt"}). U ontvangt binnen enkele minuten een bevestiging per e-mail. Controleer uw inbox en spam-folder voordat u opnieuw verstuurt.`
        );
        setIsSubmitting(false);
        return;
      }

      // Soft warning: actieve aanvraag op dit e-mailadres (geen tijdslimiet).
      // We willen voorkomen dat klanten parallelle dossiers aanmaken in plaats
      // van door te gaan met hun bestaande, lopende aanvraag.
      const { data: existing, error: existingError } = await supabase
        .from("program_requests")
        .select("id, reference_number, quote_status, created_at, completion_status, selected_dates, number_of_people")
        .eq("customer_email", formData.email)
        .neq("status", "cancelled")
        .neq("completion_status", "fully_invoiced")
        .order("created_at", { ascending: false })
        .limit(1);

      if (existingError) {
        setSubmitError(
          "We konden niet controleren of u al een aanvraag heeft lopen. Probeer het zo opnieuw, of bel ons op 0562 700 208."
        );
        setIsSubmitting(false);
        return;
      }

      if (existing && existing.length > 0) {
        const isoDates = selectedDates.map((d) => format(d, "yyyy-MM-dd"));
        const existingDates = Array.isArray(existing[0].selected_dates)
          ? (existing[0].selected_dates as string[]).map(String).sort()
          : [];
        const sameDates =
          existingDates.length === isoDates.length &&
          [...isoDates].sort().every((d, i) => d === existingDates[i]);
        const sameSize = existing[0].number_of_people === numberOfPeople;

        setExistingRequest({
          id: existing[0].id,
          reference: existing[0].reference_number ?? null,
          quoteStatus: existing[0].quote_status ?? null,
          createdAt: existing[0].created_at,
          sameDatesAndSize: sameDates && sameSize,
        });
        setDuplicateWarningOpen(true);
        setIsSubmitting(false);
        return;
      }
    } catch (err) {
      console.error("dedup check failed:", err);
      setSubmitError(
        "We konden niet controleren of u al een aanvraag heeft lopen. Probeer het zo opnieuw, of bel ons op 0562 700 208."
      );
      setIsSubmitting(false);
      return;
    }

    await executeSubmit();
  };

  const handleResendLink = async () => {
    if (!existingRequest) return;
    setIsResendingLink(true);
    try {
      const { error } = await supabase.functions.invoke("resend-customer-link", {
        body: {
          request_id: existingRequest.id,
          origin: window.location.origin,
        },
      });
      if (error) throw error;
      toast({
        title: "Link verstuurd",
        description: `Wij hebben de link naar uw aanvraag zojuist gemaild naar ${formData.email}. Controleer ook uw spam-folder.`,
      });
      setDuplicateWarningOpen(false);
      setExistingRequest(null);
    } catch (err: any) {
      console.error("resend-customer-link error:", err);
      toast({
        title: "Versturen mislukt",
        description:
          "Wij konden de link niet versturen. Bel ons gerust op 0562 700 208 — dan helpen wij u meteen verder.",
        variant: "destructive",
      });
    } finally {
      setIsResendingLink(false);
    }
  };

  const executeSubmit = async () => {
    setDuplicateWarningOpen(false);
    setSubmitError(null);

    // GUARD: bouwstenen moeten geladen zijn vóórdat we items kunnen mappen.
    // Zonder deze check loopt blocksWithDetails leeg en komt de aanvraag
    // zonder activiteiten binnen bij de admin.
    if (cartItems.length === 0) {
      setSubmitError("Uw programma bevat nog geen onderdelen. Voeg eerst activiteiten toe.");
      setIsSubmitting(false);
      return;
    }
    if (allBlocks.length === 0) {
      setSubmitError(
        "De bouwstenen worden nog geladen. Een moment geduld en probeer het opnieuw."
      );
      setIsSubmitting(false);
      return;
    }

    // Bouw items eerst op en valideer — abort vóór elke DB-insert als er
    // een mismatch is tussen cart en gepubliceerde bouwstenen.
    const resolvedItems = cartItems.map((item) => {
      const block = getBlockById(allBlocks, item.blockId);
      return { item, block };
    });
    const missing = resolvedItems.filter((r) => !r.block || !r.block.id);
    if (missing.length > 0) {
      console.error("Missing blocks for cart items:", missing.map((m) => m.item.blockId));
      setSubmitError(
        "Enkele onderdelen uit uw programma zijn niet meer beschikbaar. Vernieuw de pagina en stel uw programma opnieuw samen, of bel ons op 0562 700 208."
      );
      setIsSubmitting(false);
      return;
    }

    setIsSubmitting(true);
    markSubmit("in_flight");

    try {
      const token = generateCustomerToken();

      const blocksWithDetails = resolvedItems.map(({ item, block }) => ({
        id: block!.id,
        name: block!.name || "",
        category: block!.category || "",
        provider: block!.provider?.name || (block!.block_type === "bureau" ? "Bureau Vlieland" : block!.provider_id || "Bureau Vlieland"),
        providerId: block!.provider_id || "",
        providerEmail: block!.provider?.email || "",
        blockType: block!.block_type || "partner",
        externalUrl: block!.external_url,
        preferredTime: item.preferredTime,
        itemNotes: item.notes,
        dayIndex: item.dayIndex ?? 0,
      }));

      const formattedDates = selectedDates.map((d) =>
        format(d, "d MMMM yyyy", { locale: nl })
      );
      // Lokale yyyy-MM-dd (geen toISOString) — anders schuift de datum
      // door UTC-conversie 1 dag terug voor NL-gebruikers (UTC+1/+2).
      const isoDates = selectedDates.map((d) => format(d, "yyyy-MM-dd"));

      const finalEventType = inferredEventType || "niet_gespecificeerd";

      const requestId = crypto.randomUUID();

      // Situatie van de groep en vervoerskeuze uit de wizard. Het tijdvak is
      // "van aankomst tot vertrek" bij een eigen overtocht, en "van–tot" bij
      // een groep die al op Vlieland is.
      const islandWindow = wizardSituation && transportPrefs ? availabilityWindow(wizardSituation, transportPrefs) : null;
      const situationFields = wizardSituation && transportPrefs
        ? {
            group_situation: wizardSituation.situation,
            crossing_choice: wizardSituation.situation === "op_vlieland" ? null : transportPrefs.crossing,
            bike_choice: transportPrefs.bikeChoice,
            start_location: wizardSituation.situation === "op_vlieland" ? wizardSituation.startLocation : null,
            arrival_time: islandWindow?.from ?? null,
            departure_time: islandWindow?.to ?? null,
          }
        : {};

      // Bouw items-payload op vóór de program_request insert, zodat we niet
      // halverwege blijven hangen met een lege aanvraag in de admin.
      const itemsToInsert = blocksWithDetails.map((block) => {
        const fullBlock = getBlockById(allBlocks, block.id);
        return {
          request_id: requestId,
          block_id: block.id,
          block_name: block.name,
          block_category: block.category,
          provider_name: block.provider,
          provider_id: block.providerId,
          provider_email: block.providerEmail || null,
          block_type: block.blockType,
          price_indication: null,
          day_index: block.dayIndex,
          preferred_time: block.preferredTime || null,
          customer_notes: block.itemNotes || null,
          status: "pending",
          skip_partner_notification: true,
          price_type: fullBlock?.price_type || "per_person",
          external_url: block.externalUrl || null,
          admin_price_override: fullBlock?.price_adult ?? null,
          location_lat: fullBlock?.location_lat ?? null,
          location_lng: fullBlock?.location_lng ?? null,
          location_address: fullBlock?.location_address ?? null,
          admin_price_notes: fullBlock?.description || fullBlock?.short_description || null,
        };
      });

      // Harde guard: 0 items mag nooit een aanvraag opleveren. We versturen
      // request + items atomair via een RPC die in één DB-transactie draait
      // en bij een lege items-array direct een exception gooit.
      if (itemsToInsert.length === 0) {
        throw new Error("Geen activiteiten geselecteerd — kan geen aanvraag versturen.");
      }

      const { error: rpcError } = await supabase.rpc(
        "submit_self_service_program_request",
        {
          p_request: {
            id: requestId,
            customer_token: token,
            customer_name: formData.name,
            customer_email: formData.email,
            customer_phone: formData.phone,
            customer_company: formData.company || null,
            number_of_people: numberOfPeople,
            selected_dates: isoDates,
            general_notes: notesWithBudget || null,
            program_description: finalEventType,
            attribution: buildAttribution(),
            ...situationFields,
          },
          p_items: itemsToInsert,
        },
      );

      if (rpcError) throw rpcError;

      // Logieswens uit de wizard: apart aangemaakt en gekoppeld aan het
      // zojuist ingediende programma. Best-effort — een fout hier mag het
      // versturen van het programma zelf niet blokkeren.
      if (accommodationWish.wanted) {
        try {
          const { data: accInsert, error: accError } = await supabase
            .from("accommodation_requests")
            .insert({
              customer_name: formData.name.trim(),
              customer_email: formData.email.trim().toLowerCase(),
              customer_phone: formData.phone.trim(),
              customer_company: formData.company.trim() || null,
              arrival_date: isoDates[0],
              departure_date: isoDates[isoDates.length - 1],
              number_of_guests: numberOfPeople,
              accommodation_type: accommodationWish.type || "no_preference",
              room_count: Math.max(1, Math.ceil(numberOfPeople / 2)),
              room_occupancy: "2",
              room_types: [],
              location_preference: accommodationWish.locationPreference
                ? [accommodationWish.locationPreference]
                : [],
              facilities_required: [],
              budget_range: accommodationWish.budgetRange || null,
              special_requests: null,
              wants_activities: true,
              linked_program_id: requestId,
              status: "submitted",
              attribution: buildAttribution(),
            })
            .select("id")
            .single();

          if (!accError && accInsert) {
            await supabase
              .from("program_requests")
              .update({ linked_accommodation_id: accInsert.id })
              .eq("id", requestId);
            await supabase.functions
              .invoke("send-accommodation-request", { body: { accommodationRequestId: accInsert.id } })
              .catch(() => {});
          } else if (accError) {
            console.error("Logiesaanvraag koppelen mislukt:", accError);
          }
        } catch (accCatchError) {
          console.error("Logiesaanvraag koppelen mislukt:", accCatchError);
        }
      }

      const { error } = await supabase.functions.invoke("send-program-request", {
        body: {
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          company: formData.company,
          notes: notesWithBudget,
          numberOfPeople,
          selectedDate: formattedDates[0],
          selectedDates: formattedDates,
          numberOfDays: selectedDates.length,
          bureauFee: 0,
          blocks: blocksWithDetails,
          customerToken: token,
          origin: window.location.origin,
          // De wizard vraagt de overnachting in een eigen stap; snel aanvragen
          // niet (dan blijft het veld leeg en laat de mail de regel weg).
          wantsAccommodation: wizardSituation ? accommodationWish.wanted : null,
          budgetBand: budgetLabel,
        },
      });

      if (error) throw error;

      trackProgramRequestSubmitted({
        value: 0,
        numberOfPeople,
        numberOfDays: selectedDates.length,
        eventType: finalEventType,
        entryPage: entryPage?.path || "direct",
        utmSource: entryPage?.utm_source,
        utmMedium: entryPage?.utm_medium,
        utmCampaign: entryPage?.utm_campaign,
        items: blocksWithDetails.map((b) => ({
          id: b.id,
          name: b.name,
          category: b.category,
          provider: b.provider,
        })),
      });

      toast({
        title: "Aanvraag verzonden!",
        description: "Controleer uw inbox voor de bevestigingsmail.",
      });

      markSubmit("success");
      onSuccess(token);

    } catch (error: any) {
      console.error("Error sending program request:", error);
      // Clear in-flight lock zodat de gebruiker opnieuw kan proberen
      try { sessionStorage.removeItem(buildSubmitHash()); } catch { /* no-op */ }

      const rawMsg = (error?.message || "") + " " + (error?.details || "");
      const isDuplicate = rawMsg.includes("duplicate_program_request") || error?.code === "23505";
      const isEmptyItems = rawMsg.toLowerCase().includes("geen activiteiten") || rawMsg.toLowerCase().includes("leeg") || rawMsg.toLowerCase().includes("0 items");

      trackSubmitFailed({
        formType: 'program_request',
        error,
        extra: {
          number_of_people: numberOfPeople,
          items_count: cartItems.length,
          duplicate_blocked: isDuplicate,
          empty_items_blocked: isEmptyItems,
        },
      });
      const friendly = isDuplicate
        ? "Deze aanvraag is zojuist al verstuurd. Controleer uw inbox en spam-folder. Bel ons gerust op 0562 700 208 als u geen bevestiging heeft ontvangen."
        : isEmptyItems
          ? "Uw programma bevat nog geen onderdelen. Selecteer minstens één activiteit voordat u de aanvraag verstuurt."
          : "We konden uw aanvraag op dit moment niet versturen. Dit kan komen door een tijdelijke verbindingsstoring. Probeer het opnieuw, of bel ons direct op 0562 700 208 — dan helpen wij u meteen verder.";
      setSubmitError(friendly);
      toast({
        title: isDuplicate ? "Aanvraag al ontvangen" : isEmptyItems ? "Geen onderdelen geselecteerd" : "Aanvraag niet verzonden",
        description: friendly,
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const isFormValid = !fieldErrors.name && !fieldErrors.email && !fieldErrors.phone && !fieldErrors.budget;

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      {/* Zo werkt het */}
      <HowItWorksBlock />

      {/* Contactgegevens */}
      <Card className="p-6 md:p-8">
        <SectionHeader
          as="h2"
          size="md"
          weight="medium"
          title="Uw gegevens"
          intro="Vul uw contactgegevens in, dan sturen wij u een voorstel."
          className="mb-6"
        />

        <form onSubmit={checkForDuplicateAndSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Naam" htmlFor="name" required leading={<User />} error={touched.name && fieldErrors.name}>
              <Input
                name="name"
                value={formData.name}
                onChange={handleChange}
                onBlur={handleBlur}
                required
                placeholder="Uw volledige naam"
                autoComplete="name"
                maxLength={100}
              />
            </FormField>
            <FormField label="Bedrijf of organisatie" htmlFor="company" leading={<Building2 />}>
              <Input
                name="company"
                value={formData.company}
                onChange={handleChange}
                placeholder="Optioneel"
                autoComplete="organization"
                maxLength={100}
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="E-mailadres" htmlFor="email" required leading={<Mail />} error={touched.email && fieldErrors.email}>
              <Input
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                onBlur={handleBlur}
                required
                placeholder="uw@email.nl"
                autoComplete="email"
                maxLength={255}
              />
            </FormField>
            <FormField
              label={
                <>
                  Mobiel nummer (06)
                  <InfoTooltip>
                    Wij gebruiken dit nummer om u snel te bereiken via WhatsApp of sms, bijvoorbeeld bij vragen over de planning.
                  </InfoTooltip>
                </>
              }
              htmlFor="phone"
              required
              leading={<Phone />}
              error={touched.phone && fieldErrors.phone}
            >
              <Input
                name="phone"
                type="tel"
                value={formData.phone}
                onChange={handleChange}
                onBlur={handleBlur}
                required
                placeholder="+31 6 12345678"
                autoComplete="tel"
                maxLength={20}
              />
            </FormField>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="budget" className="flex items-center gap-1">
              Budgetindicatie per persoon
              <span className="text-destructive" aria-hidden="true">*</span>
            </Label>
            <Select
              value={budgetBand}
              onValueChange={(v) => {
                setBudgetBand(v);
                setTouched((prev) => ({ ...prev, budget: true }));
              }}
            >
              <SelectTrigger
                id="budget"
                className={touched.budget && fieldErrors.budget ? "border-destructive" : undefined}
                aria-describedby="budget-help"
                aria-invalid={touched.budget && fieldErrors.budget ? true : undefined}
              >
                <SelectValue placeholder="Kies een bandbreedte" />
              </SelectTrigger>
              <SelectContent>
                {BUDGET_BANDS.map((b) => (
                  <SelectItem key={b.key} value={b.key}>
                    {b.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {touched.budget && fieldErrors.budget ? (
              <p className="text-xs text-destructive">{fieldErrors.budget}</p>
            ) : (
              <p id="budget-help" className="text-xs text-muted-foreground">
                Alles inbegrepen, zoals u het zelf inschat. Weet u het nog niet, kies dan de laatste optie.
              </p>
            )}
          </div>

          <FormField label="Opmerkingen" htmlFor="notes">
            <Textarea
              name="notes"
              value={formData.notes}
              onChange={handleChange}
              placeholder="Bijzonderheden, wensen of vragen"
              rows={3}
            />
          </FormField>

          {submitError && (
            <Notice
              tone="danger"
              title={
                submitError.toLowerCase().includes("geen onderdelen") || submitError.toLowerCase().includes("geen activiteiten")
                  ? "Geen onderdelen geselecteerd"
                  : "Aanvraag niet verzonden"
              }
            >
              <p>{submitError}</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => executeSubmit()}
                disabled={isSubmitting}
                className="mt-3"
              >
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                )}
                Opnieuw proberen
              </Button>
            </Notice>
          )}

          <WizardFooter
            onBack={onBack}
            backLabel="Terug naar programma"
            nextType="submit"
            nextLabel="Aanvraag versturen"
            nextDisabled={!isFormValid}
            nextLoading={isSubmitting}
            note={<SubmitNote />}
          />
        </form>
      </Card>

      <AlertDialog open={duplicateWarningOpen} onOpenChange={setDuplicateWarningOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>U heeft al een aanvraag lopen bij ons</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3 text-sm">
                <p>
                  Met dit e-mailadres staat er al een aanvraag bij Bureau Vlieland
                  {existingRequest?.reference ? ` (referentie ${existingRequest.reference})` : ""}.
                  Uw eerdere wensen, datums en eventuele offerte staan daar al klaar.
                </p>
                <p>
                  Wij raden u aan om verder te gaan met die lopende aanvraag in plaats van
                  een tweede traject op te starten. Wij sturen u graag de link toe zodat u
                  uw programma kunt bekijken, aanvullen of aanpassen.
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex flex-col gap-2 sm:flex-col sm:space-x-0">
            <Button
              type="button"
              onClick={handleResendLink}
              disabled={isResendingLink}
              className="w-full"
            >
              {isResendingLink ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Versturen…
                </>
              ) : (
                "Stuur mij de link naar mijn lopende aanvraag"
              )}
            </Button>
            <Button
              type="button"
              variant="outline"
              asChild
              className="w-full"
            >
              <a href="tel:+31562700208">Bel ons: 0562 700 208</a>
            </Button>
            {!existingRequest?.sameDatesAndSize && (
              <button
                type="button"
                onClick={() => executeSubmit()}
                className="text-xs text-muted-foreground underline hover:text-foreground mt-2 self-center"
                disabled={isResendingLink}
              >
                Dit is écht een nieuwe aanvraag voor een andere groep of datum
              </button>
            )}
            <AlertDialogCancel className="mt-1">Annuleren</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
