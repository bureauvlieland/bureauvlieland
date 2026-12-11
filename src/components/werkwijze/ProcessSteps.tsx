import { BedDouble, CheckCircle2, FileText, MapPin, MessageSquare, Receipt, type LucideIcon } from "lucide-react";
import { RESPONSE_TIME } from "@/content/promises";
import { cn } from "@/lib/utils";
import { Container, Section, SectionHeader, type SectionTone } from "@/components/system";

export interface ProcessStep {
  icon: LucideIcon;
  title: string;
  description: string;
}

/** De zes stappen van een meerdaags programma voor een grote groep (plan website 2027, fase 2). */
const WERKWIJZE_STEPS: ProcessStep[] = [
  { icon: MessageSquare, title: "Uw aanvraag", description: "U vertelt ons groepsgrootte, periode, overnachting en wat u met het programma wilt bereiken." },
  { icon: FileText, title: "Voorstel", description: `${RESPONSE_TIME.within.charAt(0).toUpperCase()}${RESPONSE_TIME.within.slice(1)} ontvangt u een voorstel met het programma en de prijzen per onderdeel.` },
  { icon: BedDouble, title: "Keuze van het verblijf", description: "Hotel, groepsaccommodatie, camping of een combinatie: wij vragen offertes op bij de accommodaties die bij uw groep passen en u kiest zelf." },
  { icon: CheckCircle2, title: "Akkoord", description: "U geeft akkoord, wij boeken alle eilandpartners en stemmen de details met u af." },
  { icon: MapPin, title: "Tijdens het verblijf", description: "Wij zijn er. Eén aanspreekpunt op het eiland, ook als er iets anders loopt dan gepland." },
  { icon: Receipt, title: "Eén factuur", description: "Na afloop ontvangt u één overzichtelijke factuur voor het hele programma." },
];

interface ProcessStepsProps {
  number: string;
  tone: SectionTone;
  eyebrow?: string;
  title?: string;
  intro?: string;
  /** Eigen stappen; standaard de zes van de werkwijze. */
  steps?: ProcessStep[];
  /** Eén alinea onder de stappen, bijvoorbeeld de regel over kleinere groepen. */
  note?: string;
}

/** Genummerde stappen als kaarten; standaard de zes van aanvraag tot factuur. */
export const ProcessSteps = ({
  number,
  tone,
  eyebrow = "Werkwijze",
  title = "Zo verloopt een meerdaags programma",
  intro = "Van aanvraag tot factuur, overzichtelijk in zes stappen.",
  steps = WERKWIJZE_STEPS,
  note,
}: ProcessStepsProps) => (
  <Section tone={tone}>
    <Container size="wide">
      <SectionHeader eyebrow={eyebrow} number={number} title={title} intro={intro} align="center" />
      <ol className={cn("mt-12 grid gap-4 sm:grid-cols-2", steps.length % 3 === 0 ? "lg:grid-cols-3" : "lg:grid-cols-4")}>
        {steps.map((step, idx) => {
          const Icon = step.icon;
          return (
            <li key={step.title} className="rounded-lg border border-border bg-card p-6">
              <div className="flex items-center justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-accent-soft text-primary">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="text-eyebrow font-medium uppercase text-primary">Stap {idx + 1}</span>
              </div>
              <h3 className="mt-4 font-display text-display-md font-medium text-foreground">{step.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{step.description}</p>
            </li>
          );
        })}
      </ol>
      {note && <p className="mx-auto mt-10 max-w-3xl text-center text-lg leading-relaxed text-muted-foreground">{note}</p>}
    </Container>
  </Section>
);
