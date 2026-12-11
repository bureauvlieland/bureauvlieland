import { useState, useEffect, useRef, type ReactNode } from "react";
import { Building2, Mail, Moon, Phone, User, Users } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Container, FormField, Notice, Section, SuccessScreen, WizardFooter } from "@/components/system";
import { supabase } from "@/integrations/supabase/client";
import { buildAttribution } from "@/lib/entryPageTracker";
import {
  ACCOMMODATION_FORM_TYPES,
  EMPTY_ACCOMMODATION_REQUEST_FORM,
  buildAccommodationRequestInsert,
  validateAccommodationRequestForm,
  type AccommodationRequestFormData,
  type AccommodationRequestFormErrors,
  type AccommodationRequestFormField,
} from "@/lib/accommodationRequestForm";
import type { AccommodationType } from "@/types/accommodation";
import { toast } from "sonner";
import { CART_HANDOFF_KEY, type CartHandoffData } from "@/components/configurator/LogiesSuggestionBanner";
import { usePublishedBuildingBlocks, getBlockById } from "@/hooks/useBuildingBlocks";

/**
 * Het korte logiesformulier (besluit Erwin, 11 december 2026): één scherm,
 * vier verplichte velden, de rest optioneel. De klant beschrijft de periode
 * in eigen woorden; het bureau legt de datums vast in de Werkbank voordat
 * het offertes uitzet. De naam `AccommodationWizard` is gebleven omdat de
 * programma-bouwer en het klantportaal hem zo kennen.
 */
interface InitialData {
  arrival_date?: Date;
  departure_date?: Date;
  number_of_guests?: number;
  // Contact details for pre-fill from linked program
  customer_name?: string;
  customer_email?: string;
  customer_phone?: string;
  customer_company?: string;
}

interface AccommodationWizardProps {
  onSuccess?: (token: string) => void;
  initialData?: InitialData;
  fromConfigurator?: boolean;
  linkedProgramToken?: string;
  /** Melding boven het formulier, bijvoorbeeld "gegevens overgenomen uit uw programma". */
  notice?: ReactNode;
}

const OPTIONAL = <span className="font-normal text-muted-foreground">(optioneel)</span>;

/** "vrijdag 7 tot zondag 9 mei 2027" uit de datums van de programma-bouwer. */
function periodFromDates(arrival?: Date, departure?: Date): string {
  if (!arrival) return "";
  const fmt = new Intl.DateTimeFormat("nl-NL", { day: "numeric", month: "long", year: "numeric" });
  return departure ? `${fmt.format(arrival)} tot ${fmt.format(departure)}` : fmt.format(arrival);
}

function nightsFromDates(arrival?: Date, departure?: Date): string {
  if (!arrival || !departure) return "";
  const nights = Math.round((departure.getTime() - arrival.getTime()) / 86_400_000);
  return nights > 0 ? String(nights) : "";
}

export const AccommodationWizard = ({ onSuccess, initialData, fromConfigurator, linkedProgramToken, notice }: AccommodationWizardProps) => {
  const { data: allBlocks = [] } = usePublishedBuildingBlocks();
  const formRef = useRef<HTMLFormElement>(null);

  const [formData, setFormData] = useState<AccommodationRequestFormData>(() => ({
    ...EMPTY_ACCOMMODATION_REQUEST_FORM,
    period_text: periodFromDates(initialData?.arrival_date, initialData?.departure_date),
    nights_requested: nightsFromDates(initialData?.arrival_date, initialData?.departure_date),
    number_of_guests: initialData?.number_of_guests ? String(initialData.number_of_guests) : "",
    customer_name: initialData?.customer_name || "",
    customer_email: initialData?.customer_email || "",
    customer_phone: initialData?.customer_phone || "",
    customer_company: initialData?.customer_company || "",
  }));
  const [touched, setTouched] = useState<Partial<Record<AccommodationRequestFormField, boolean>>>({});
  const [showAllErrors, setShowAllErrors] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [portalToken, setPortalToken] = useState<string | null>(null);
  const [cartHandoff, setCartHandoff] = useState<CartHandoffData | null>(null);
  const [linkedProgramId, setLinkedProgramId] = useState<string | null>(null);

  // Fetch program data if linkedProgramToken is provided
  useEffect(() => {
    if (linkedProgramToken) {
      const fetchProgramData = async () => {
        const { data, error } = await supabase
          .from("program_requests")
          .select("id, customer_name, customer_email, customer_phone, customer_company")
          .eq("customer_token", linkedProgramToken)
          .maybeSingle();

        if (error) {
          console.error("Failed to fetch program data:", error);
          return;
        }

        if (data) {
          setLinkedProgramId(data.id);
          // Pre-fill contact details from the linked program
          setFormData((prev) => ({
            ...prev,
            customer_name: prev.customer_name || data.customer_name || "",
            customer_email: prev.customer_email || data.customer_email || "",
            customer_phone: prev.customer_phone || data.customer_phone || "",
            customer_company: prev.customer_company || data.customer_company || "",
          }));
        }
      };
      fetchProgramData();
    }
  }, [linkedProgramToken]);

  // Load cart handoff data from sessionStorage
  useEffect(() => {
    if (fromConfigurator) {
      try {
        const stored = sessionStorage.getItem(CART_HANDOFF_KEY);
        if (stored) {
          const data = JSON.parse(stored) as CartHandoffData;
          setCartHandoff(data);
        }
      } catch (e) {
        console.error("Failed to parse cart handoff data:", e);
      }
    }
  }, [fromConfigurator]);

  const update = (updates: Partial<AccommodationRequestFormData>) => {
    setFormData((prev) => ({ ...prev, ...updates }));
  };
  const touch = (field: AccommodationRequestFormField) => setTouched((prev) => ({ ...prev, [field]: true }));

  const allErrors: AccommodationRequestFormErrors = validateAccommodationRequestForm(formData);
  const isValid = Object.keys(allErrors).length === 0;
  const errorFor = (field: AccommodationRequestFormField) =>
    showAllErrors || touched[field] ? allErrors[field] : undefined;

  const handleSubmit = async () => {
    if (!isValid) {
      setShowAllErrors(true);
      formRef.current?.querySelector<HTMLElement>("[aria-invalid='true']")?.focus();
      return;
    }

    setIsSubmitting(true);
    try {
      const hasCartItems = !!cartHandoff && cartHandoff.cartItems.length > 0;
      const row = buildAccommodationRequestInsert(formData, {
        wantsActivities: !!linkedProgramId || hasCartItems || formData.wants_activities,
      });

      // If we have a linked program ID, we need to link to existing program instead of creating new one
      if (linkedProgramId && linkedProgramToken) {
        // Step 1: Insert accommodation request with linked_program_id
        // This bypasses the trigger that creates a new program
        const { data: insertedData, error: insertError } = await supabase
          .from("accommodation_requests")
          .insert({
            ...row,
            linked_program_id: linkedProgramId, // Link to existing program
            attribution: buildAttribution(),
          })
          .select("id, customer_token")
          .single();

        if (insertError) throw insertError;

        // Step 2: Update the existing program to link back to accommodation
        const { error: updateError } = await supabase
          .from("program_requests")
          .update({ linked_accommodation_id: insertedData.id })
          .eq("id", linkedProgramId);

        if (updateError) {
          console.error("Failed to update program link:", updateError);
        }

        // Send confirmation emails
        try {
          await supabase.functions.invoke("send-accommodation-request", {
            body: { accommodationRequestId: insertedData.id },
          });
        } catch (emailError) {
          console.error("Failed to send confirmation emails:", emailError);
        }

        // De bestaande programmapagina is de plek om verder te gaan
        setPortalToken(linkedProgramToken);
        setIsComplete(true);
        window.scrollTo({ top: 0, behavior: "smooth" });

        return;
      }

      // Original flow: Insert the accommodation request (trigger creates linked program)
      const { data: insertedData, error: insertError } = await supabase
        .from("accommodation_requests")
        .insert({ ...row, attribution: buildAttribution() })
        .select("id, customer_token")
        .single();

      if (insertError) throw insertError;

      // Step 2: Fetch the linked program (created by AFTER INSERT trigger)
      // Small delay to ensure trigger has completed
      await new Promise((resolve) => setTimeout(resolve, 100));

      const { data: accommodationWithProgram, error: fetchError } = await supabase
        .from("accommodation_requests")
        .select(`
          id, 
          customer_token,
          linked_program_id,
          linked_program:program_requests!accommodation_requests_linked_program_id_fkey(id, customer_token)
        `)
        .eq("id", insertedData.id)
        .single();

      if (fetchError) {
        console.error("Failed to fetch linked program:", fetchError);
      }

      // If we have cart items from the configurator, create program_request_items
      const linkedProgram = accommodationWithProgram?.linked_program as { id: string; customer_token: string } | null;
      const data = { id: insertedData.id, customer_token: insertedData.customer_token };

      if (cartHandoff && cartHandoff.cartItems.length > 0 && linkedProgram) {
        try {
          // Create program request items from cart
          const itemsToInsert = cartHandoff.cartItems
            .map((cartItem) => {
              const block = getBlockById(allBlocks, cartItem.blockId);
              if (!block) return null;

              return {
                request_id: linkedProgram.id,
                block_id: block.id,
                block_name: block.name,
                block_category: block.category,
                block_type: block.block_type,
                provider_id: block.provider_id || "bureau",
                provider_name: block.provider?.name || "Bureau Vlieland",
                provider_email: block.provider?.email || null,
                day_index: cartItem.dayIndex,
                preferred_time: cartItem.preferredTime,
                customer_notes: cartItem.notes || null,
                price_indication: block.price_adult
                  ? `€${block.price_adult}${block.price_type === "per_person" ? " p.p." : block.price_type === "per_person_per_day" ? " p.p.p.d." : ""}`
                  : "Op aanvraag",
                duration: block.duration || null,
                status: "pending",
              };
            })
            .filter(Boolean);

          if (itemsToInsert.length > 0) {
            const { error: itemsError } = await supabase.from("program_request_items").insert(itemsToInsert);

            if (itemsError) {
              console.error("Failed to create program items:", itemsError);
              // Don't fail the whole submission
            }
          }

          // Clear the cart handoff data
          sessionStorage.removeItem(CART_HANDOFF_KEY);
        } catch (itemsError) {
          console.error("Failed to create program items:", itemsError);
        }
      }

      // Send confirmation emails
      try {
        await supabase.functions.invoke("send-accommodation-request", {
          body: { accommodationRequestId: data.id },
        });
      } catch (emailError) {
        console.error("Failed to send confirmation emails:", emailError);
        // Don't fail the whole submission if emails fail
      }

      // Use the linked program token for the customer portal
      const customerPortalToken = linkedProgram?.customer_token || data.customer_token;
      setPortalToken(customerPortalToken);
      setIsComplete(true);
      window.scrollTo({ top: 0, behavior: "smooth" });

      if (onSuccess && customerPortalToken) {
        onSuccess(customerPortalToken);
      }
    } catch (error) {
      console.error("Error submitting accommodation request:", error);
      toast.error("Er is iets misgegaan. Probeer het opnieuw.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isComplete) {
    const linkedCount = cartHandoff?.cartItems.length ?? 0;
    const email = formData.customer_email.trim().toLowerCase();

    return (
      <Section spacing="compact">
        <Container size="prose">
          <SuccessScreen
            title="Bedankt, uw aanvraag is binnen"
            intro={`We gaan voor u langs de accommodaties en sturen de offertes meestal binnen een paar werkdagen naar ${email}. Heeft u intussen een vraag? Bel 0562 700 208 of mail hallo@bureauvlieland.nl.`}
            primary={portalToken ? { label: "Bekijk uw programmapagina", to: `/mijn-programma/${portalToken}` } : undefined}
            secondary={{ label: "Terug naar de homepage", to: "/" }}
          >
            <div className="space-y-4">
              {linkedCount > 0 && (
                <Notice tone="success" title="Uw programma is ook aangevraagd">
                  {linkedCount === 1
                    ? "De activiteit uit uw programma is gekoppeld aan deze logiesaanvraag."
                    : `De ${linkedCount} activiteiten uit uw programma zijn gekoppeld aan deze logiesaanvraag.`}
                </Notice>
              )}
              <div className="rounded-lg border border-border bg-muted/30 p-4">
                <p className="text-sm font-medium text-foreground">Wat gebeurt er nu?</p>
                <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
                  <li>Wij checken de beschikbaarheid bij de accommodaties die bij uw groep passen.</li>
                  <li>Wij vragen daar offertes op.</li>
                  <li>U ontvangt de offertes overzichtelijk bij elkaar per e-mail.</li>
                  <li>U vergelijkt en kiest zelf. Past er niets bij, dan laat u het erbij.</li>
                </ol>
              </div>
            </div>
          </SuccessScreen>
        </Container>
      </Section>
    );
  }

  return (
    <Section spacing="compact" className="pb-floating">
      <Container size="content">
        {notice && <div className="mb-6">{notice}</div>}
        <Card className="p-5 sm:p-6">
          <p className="mb-6 text-muted-foreground">
            Vul hieronder uw wensen in. Wij vragen offertes op bij de accommodaties die bij uw groep passen en sturen ze u
            overzichtelijk toe. Gratis en vrijblijvend, u kiest zelf.
          </p>

          <form
            ref={formRef}
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              void handleSubmit();
            }}
            className="space-y-8"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Naam" htmlFor="logies-naam" required leading={<User />} error={errorFor("customer_name")}>
                <Input
                  type="text"
                  placeholder="Uw naam"
                  autoComplete="name"
                  value={formData.customer_name}
                  onChange={(e) => update({ customer_name: e.target.value })}
                  onBlur={() => touch("customer_name")}
                  maxLength={100}
                />
              </FormField>

              <FormField
                label="E-mailadres"
                htmlFor="logies-email"
                required
                leading={<Mail />}
                help="Op dit adres ontvangt u de offertes."
                error={errorFor("customer_email")}
              >
                <Input
                  type="email"
                  placeholder="uw@email.nl"
                  autoComplete="email"
                  value={formData.customer_email}
                  onChange={(e) => update({ customer_email: e.target.value })}
                  onBlur={() => touch("customer_email")}
                  maxLength={255}
                />
              </FormField>

              <FormField label="Periode" htmlFor="logies-periode" required error={errorFor("period_text")}>
                <Input
                  type="text"
                  placeholder="Datum, of bijvoorbeeld: een weekend in mei, flexibel"
                  value={formData.period_text}
                  onChange={(e) => update({ period_text: e.target.value })}
                  onBlur={() => touch("period_text")}
                  maxLength={200}
                />
              </FormField>

              <FormField label="Aantal personen" htmlFor="logies-personen" required leading={<Users />} error={errorFor("number_of_guests")}>
                <Input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  placeholder="Bijvoorbeeld 40"
                  value={formData.number_of_guests}
                  onChange={(e) => update({ number_of_guests: e.target.value })}
                  onBlur={() => touch("number_of_guests")}
                />
              </FormField>
            </div>

            <div className="space-y-4">
              <p className="text-sm font-medium text-foreground">Handig voor ons, maar niet verplicht</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  label={<>Telefoonnummer {OPTIONAL}</>}
                  htmlFor="logies-telefoon"
                  leading={<Phone />}
                  help="Handig als we een korte vraag hebben"
                >
                  <Input
                    type="tel"
                    placeholder="06 12345678"
                    autoComplete="tel"
                    value={formData.customer_phone}
                    onChange={(e) => update({ customer_phone: e.target.value })}
                    maxLength={20}
                  />
                </FormField>

                <FormField label={<>Organisatie {OPTIONAL}</>} htmlFor="logies-organisatie" leading={<Building2 />}>
                  <Input
                    type="text"
                    placeholder="Bedrijf, vereniging of familie"
                    autoComplete="organization"
                    value={formData.customer_company}
                    onChange={(e) => update({ customer_company: e.target.value })}
                    maxLength={100}
                  />
                </FormField>

                <FormField label={<>Aantal nachten {OPTIONAL}</>} htmlFor="logies-nachten" leading={<Moon />} error={errorFor("nights_requested")}>
                  <Input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    placeholder="Bijvoorbeeld 2"
                    value={formData.nights_requested}
                    onChange={(e) => update({ nights_requested: e.target.value })}
                    onBlur={() => touch("nights_requested")}
                  />
                </FormField>
              </div>

              <fieldset className="space-y-2">
                <legend className="text-sm font-medium leading-none">Type logies {OPTIONAL}</legend>
                <RadioGroup
                  value={formData.accommodation_type}
                  onValueChange={(value) => update({ accommodation_type: value as AccommodationType })}
                  className="grid gap-2 sm:grid-cols-4"
                >
                  {ACCOMMODATION_FORM_TYPES.map((type) => (
                    <Label
                      key={type.value}
                      htmlFor={`logies-type-${type.value}`}
                      className="flex cursor-pointer items-center gap-2 rounded-lg border border-border p-3 font-normal has-[[data-state=checked]]:border-primary"
                    >
                      <RadioGroupItem id={`logies-type-${type.value}`} value={type.value} />
                      {type.label}
                    </Label>
                  ))}
                </RadioGroup>
              </fieldset>

              <FormField
                label={<>Wensen of opmerkingen {OPTIONAL}</>}
                htmlFor="logies-wensen"
                help="Bijvoorbeeld budget per persoon, ook een programma of eten, of combinatie van accommodaties"
              >
                <Textarea
                  rows={4}
                  value={formData.special_requests}
                  onChange={(e) => update({ special_requests: e.target.value })}
                  maxLength={2000}
                />
              </FormField>

              {!linkedProgramToken && (
                <label htmlFor="logies-activiteiten" className="flex cursor-pointer items-start gap-3 rounded-lg border border-border p-4">
                  <Checkbox
                    id="logies-activiteiten"
                    checked={formData.wants_activities}
                    onCheckedChange={(checked) => update({ wants_activities: checked === true })}
                    className="mt-0.5"
                  />
                  <span>
                    <span className="block text-sm font-medium text-foreground">Wij willen ook een programma, eten of de overtocht</span>
                    <span className="mt-1 block text-xs text-muted-foreground">
                      Dan denken wij meteen mee en komt alles op één factuur.
                    </span>
                  </span>
                </label>
              )}
            </div>

            <WizardFooter
              className="border-t border-border"
              nextType="submit"
              nextLabel="Verstuur aanvraag"
              nextLoading={isSubmitting}
              note={
                <p className="text-xs leading-relaxed text-muted-foreground">
                  U zit nergens aan vast. We reageren meestal binnen een paar werkdagen.
                </p>
              }
            />
          </form>
        </Card>
      </Container>
    </Section>
  );
};
