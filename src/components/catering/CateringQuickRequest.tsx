import { RESPONSE_TIME } from "@/content/promises";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format, differenceInCalendarDays } from "date-fns";
import { nl } from "date-fns/locale";
import { Beer, Building2, CalendarIcon, Clock, Mail, MapPin, Phone, TentTree, User, Users, Warehouse } from "lucide-react";
import { cn } from "@/lib/utils";
import { buildAttribution } from "@/lib/entryPageTracker";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import {
  FormField,
  Notice,
  OptionCard,
  OptionGroup,
  SectionHeader,
  SubmitNote,
  SuccessScreen,
  WizardFooter,
} from "@/components/system";

interface CateringQuickRequestProps {
  /** Vooraf gekozen locatie (`?locatie=bolder|fortuna|buiten`). */
  initialLocation?: string | null;
}

/** Het ene format van het formulier; gaat als `cateringType` mee naar de mail en in `program_description`. */
export const CATERING_FORMAT_LABEL = "Groepsdiner op locatie";

/** De drie locaties voor een groepsdiner; de keuze gaat als tekst mee in `catering_location_text`. */
export const CATERING_LOCATIONS = [
  { key: "bolder", label: "De Bolder", icon: Warehouse, desc: "Zaal met podium en bar op kampeerterrein Stortemelk" },
  { key: "fortuna", label: "Brouwerij Fortuna", icon: Beer, desc: "Proeflokaal van de eilandbrouwerij, in het dorp" },
  { key: "buiten", label: "Buitenlocatie in overleg", icon: TentTree, desc: "Afhankelijk van seizoen en plek; wij bespreken het met u" },
] as const;

export type CateringLocationKey = (typeof CATERING_LOCATIONS)[number]["key"];

export const cateringLocationLabel = (key: string | null | undefined): string =>
  CATERING_LOCATIONS.find((l) => l.key === key)?.label ?? "";

/** Minimale groepsgrootte voor een groepsdiner (zie /catering). */
export const MIN_GUESTS = 20;

const LEAD_TIME_DAYS = 7;

const isLocationKey = (value: string | null | undefined): value is CateringLocationKey =>
  CATERING_LOCATIONS.some((l) => l.key === value);

export const CateringQuickRequest = ({ initialLocation = null }: CateringQuickRequestProps) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<{ reference: string | null } | null>(null);

  const [location, setLocation] = useState<CateringLocationKey | "">(isLocationKey(initialLocation) ? initialLocation : "");
  const [outdoorDetail, setOutdoorDetail] = useState("");
  const [date, setDate] = useState<Date | null>(null);
  const [startTime, setStartTime] = useState("");
  const [guests, setGuests] = useState<number>(MIN_GUESTS);

  const [company, setCompany] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [dietary, setDietary] = useState("");

  const leadTimeWarning = date && differenceInCalendarDays(date, new Date()) < LEAD_TIME_DAYS;
  const tooFewGuests = guests > 0 && guests < MIN_GUESTS;

  // De locatiekeuze gaat als tekst mee in het bestaande veld catering_location_text.
  const locationText =
    location === "buiten" && outdoorDetail.trim()
      ? `${cateringLocationLabel(location)}: ${outdoorDetail.trim()}`
      : cateringLocationLabel(location);

  const canSubmit =
    !!location &&
    !!date &&
    guests >= MIN_GUESTS &&
    name.trim().length > 0 &&
    email.trim().length > 0 &&
    phone.trim().length > 0;

  const handleSubmit = async () => {
    if (!date || !location) return;
    setIsSubmitting(true);
    try {
      const requestId = crypto.randomUUID();
      const token = crypto.randomUUID();
      const isoDate = date.toISOString().split("T")[0];

      const { error: insErr } = await supabase.from("program_requests").insert({
        id: requestId,
        customer_token: token,
        customer_name: name,
        customer_email: email,
        customer_phone: phone,
        customer_company: company || null,
        number_of_people: guests,
        selected_dates: [isoDate],
        general_notes: notes || null,
        dietary_notes: dietary || null,
        origin: "catering_only",
        program_description: `Catering: ${CATERING_FORMAT_LABEL}, ${locationText}`,
        quote_status: "concept",
        catering_location_text: locationText,
        catering_start_time: startTime || null,
        attribution: buildAttribution(),
      });
      if (insErr) throw insErr;

      await supabase.rpc("append_customer_program_history", {
        p_request_id: requestId,
        p_customer_token: token,
        p_action: "created",
        p_actor_name: name,
        p_new_value: { kind: "catering_only", quick_request: true, location: location },
      });

      const { data: refRow } = await supabase
        .from("program_requests")
        .select("reference_number")
        .eq("id", requestId)
        .maybeSingle();

      try {
        const { error: mailErr } = await supabase.functions.invoke("send-catering-request", {
          body: {
            requestId,
            referenceNumber: refRow?.reference_number || null,
            customerToken: token,
            cateringType: CATERING_FORMAT_LABEL,
            date: isoDate,
            startTime: startTime || null,
            locationText,
            hasHorecaOnSite: null,
            guests,
            contact: {
              name,
              company: company || "",
              email,
              phone,
              notes: notes || "",
              dietary: dietary || "",
            },
            items: [],
            indicativeTotal: null,
            // URL-origin voor test-modus-detectie in de edge function.
            // Het type "catering_only" zit al in program_requests.origin (regel hierboven).
            origin: window.location.origin,
          },
        });
        if (mailErr) console.error("send-catering-request invoke error", mailErr);
      } catch (mailEx) {
        console.error("send-catering-request exception", mailEx);
      }

      setSubmitted({ reference: refRow?.reference_number || null });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      console.error("Catering submit error", e);
      toast({
        title: "Aanvraag niet verzonden",
        description: "Er ging iets mis. Probeer het opnieuw of bel ons op 0562 700 208.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <SuccessScreen
        title="Uw cateringaanvraag is verstuurd"
        intro={`U ontvangt direct een bevestiging per e-mail. ${RESPONSE_TIME.sentence}`}
        reference={submitted.reference}
        primary={{ label: "Terug naar de homepage", to: "/" }}
        secondary={{ label: "Stel ook een programma samen", to: "/programma-samenstellen" }}
      />
    );
  }

  return (
    <div className="space-y-8">
      <OptionGroup
        label="Waar wilt u met de groep eten?"
        help="Eén format: een groepsdiner op locatie vanaf 20 personen. Het eten verzorgen onze vaste eilandpartners."
        columns={3}
      >
        {CATERING_LOCATIONS.map((l) => {
          const Icon = l.icon;
          return (
            <OptionCard
              key={l.key}
              selected={location === l.key}
              onSelect={() => setLocation(l.key)}
              title={l.label}
              description={l.desc}
              icon={<Icon />}
            />
          );
        })}
      </OptionGroup>

      {location === "buiten" && (
        <FormField label="Welke plek heeft u in gedachten?" htmlFor="catering-buiten" leading={<MapPin />} help="Optioneel. Een buitenlocatie bespreken wij altijd eerst met u.">
          <Input
            placeholder="Bijvoorbeeld bij uw groepsaccommodatie of aan het strand"
            value={outdoorDetail}
            onChange={(e) => setOutdoorDetail(e.target.value)}
          />
        </FormField>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="catering-datum" className="flex items-center gap-1">
            Datum
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                id="catering-datum"
                type="button"
                variant="outline"
                className={cn("w-full justify-start font-normal", !date && "text-muted-foreground")}
              >
                <CalendarIcon aria-hidden="true" />
                {date ? format(date, "EEEE d MMMM yyyy", { locale: nl }) : "Kies een datum"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={date || undefined}
                onSelect={(d) => setDate(d || null)}
                disabled={(d) => d < new Date(new Date().setHours(0, 0, 0, 0))}
                locale={nl}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>
        <FormField label="Starttijd" htmlFor="catering-starttijd" leading={<Clock />}>
          <Input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
        </FormField>
        <FormField
          label="Aantal personen"
          htmlFor="catering-personen"
          required
          leading={<Users />}
          help={`Minimaal ${MIN_GUESTS} personen.`}
          error={tooFewGuests ? `Een groepsdiner regelen wij vanaf ${MIN_GUESTS} personen. Kleinere groep? Bel 0562 700 208.` : undefined}
        >
          <Input type="number" min={MIN_GUESTS} value={guests || ""} onChange={(e) => setGuests(Math.max(0, Number(e.target.value) || 0))} />
        </FormField>
      </div>

      {leadTimeWarning && (
        <Notice tone="warning" title="Korte aanlooptijd">
          Wij vragen normaal minimaal {LEAD_TIME_DAYS} dagen vooraf aan te vragen. Bel ons even op{" "}
          <a href="tel:+31562700208" className="underline underline-offset-2">
            0562 700 208
          </a>{" "}
          om de haalbaarheid te bespreken.
        </Notice>
      )}

      <div className="space-y-4">
        <SectionHeader as="h2" size="md" weight="medium" title="Uw gegevens" />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Naam" htmlFor="catering-naam" required leading={<User />}>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Uw volledige naam" autoComplete="name" />
          </FormField>
          <FormField label="Bedrijf of organisatie" htmlFor="catering-bedrijf" leading={<Building2 />}>
            <Input value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Optioneel" autoComplete="organization" />
          </FormField>
          <FormField label="E-mailadres" htmlFor="catering-email" required leading={<Mail />}>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="uw@email.nl" autoComplete="email" />
          </FormField>
          <FormField label="Telefoonnummer" htmlFor="catering-telefoon" required leading={<Phone />}>
            <Input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="06 12345678" autoComplete="tel" />
          </FormField>
        </div>
        <FormField label="Wensen, sfeer of details" htmlFor="catering-wensen">
          <Textarea
            rows={4}
            placeholder="Vertel ons over uw groep, de gelegenheid en uw wensen. Wij denken graag mee."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </FormField>
        <FormField label="Allergieën of dieetwensen" htmlFor="catering-dieet" help="Bijvoorbeeld 2x vegetarisch, 1x glutenvrij.">
          <Input value={dietary} onChange={(e) => setDietary(e.target.value)} />
        </FormField>
      </div>

      <WizardFooter
        onNext={handleSubmit}
        nextLabel="Aanvraag versturen"
        nextDisabled={!canSubmit}
        nextLoading={isSubmitting}
        note={<SubmitNote />}
      />
    </div>
  );
};
