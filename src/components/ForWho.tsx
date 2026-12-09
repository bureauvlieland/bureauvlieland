import { Link } from "react-router-dom";
import { ArrowRight, Briefcase, Building2, CheckCircle2, Compass, Handshake, Shield, Sparkles, Users, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Container, FactList, Notice, Section, SectionHeader, type SectionTone } from "@/components/system";
import { Checklist, FeatureGrid } from "@/components/landing/sections";
import { sectionCounter } from "@/components/landing/sectionCounter";

interface AudienceProps {
  id: string;
  number: string;
  tone: SectionTone;
  icon: LucideIcon;
  eyebrow: string;
  title: string;
  text: string;
  points: string[];
  primary: { label: string; to: string };
  secondary: { label: string; to: string };
  facts: { label: string; value: string }[];
  flip?: boolean;
}

const Audience = ({ id, number, tone, icon: Icon, eyebrow, title, text, points, primary, secondary, facts, flip }: AudienceProps) => (
  <Section id={id} tone={tone} className="scroll-mt-24">
    <Container size="wide">
      <div className="grid items-start gap-10 lg:grid-cols-5">
        <div className={cn("lg:col-span-3", flip && "lg:order-2")}>
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-accent-soft text-primary">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
          <SectionHeader className="mt-5" eyebrow={eyebrow} number={number} title={title} />
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground">{text}</p>
          <div className="mt-8">
            <Checklist items={points} />
          </div>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg">
              <Link to={primary.to}>
                {primary.label}
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to={secondary.to}>{secondary.label}</Link>
            </Button>
          </div>
        </div>
        <FactList items={facts} className={cn("lg:col-span-2", flip && "lg:order-1")} />
      </div>
    </Container>
  </Section>
);

/** Voor wie Bureau Vlieland werkt: de vier doelgroepen (plan website 2027, fase 2). */
export const ForWho = () => {
  const next = sectionCounter();
  const intro = next();
  const bedrijven = next();
  const verenigingen = next();
  const families = next();
  const bijeenkomsten = next();
  return (
    <>
      <Section tone={intro.tone}>
        <Container size="wide">
          <SectionHeader
            eyebrow="Voor wie"
            number={intro.number}
            title="Voor wie wij werken"
            intro="Groepen van 20 tot 150 personen die met de hele club naar Vlieland komen, meestal voor meer dan een dag. Wij zijn onafhankelijk van hotels en accommodaties en kiezen per groep de eilandpartners die passen."
            align="center"
          />
          <FeatureGrid
            className="mt-12"
            items={[
              { icon: Users, title: "De hele club mee", text: "Bedrijven, verenigingen en families die samen op het eiland zijn, met overnachting." },
              { icon: Compass, title: "Een helder doel", text: "Een jubileum, een nascholing, een bestuursweekend of gewoon samen een weekend weg." },
              { icon: Shield, title: "Volledige ontzorging", text: "Eén aanspreekpunt, één factuur: verblijf, programma, eten en vervoer geregeld, ook tijdens het verblijf." },
              { icon: CheckCircle2, title: "Kwaliteitsbewust", text: "Een realistisch budget waarin lokale kwaliteit past." },
            ]}
          />
          <Notice tone="info" title="Goed om te weten" icon={<Sparkles className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />} className="mx-auto mt-8 max-w-3xl">
            Bent u met een kleinere groep of komt u voor een dag? Dan brengen wij uw aanvraag onder bij een van onze vaste eilandpartners. U doet gewoon uw aanvraag; wij laten binnen 5 werkdagen weten hoe wij u verder helpen.
          </Notice>
        </Container>
      </Section>

      <Audience
        id="bedrijven"
        number={bedrijven.number}
        tone={bedrijven.tone}
        icon={Briefcase}
        eyebrow="Doelgroep"
        title="Bedrijven en organisaties"
        text="Voor bedrijven en organisaties van 20 tot 150 personen die met de hele club naar Vlieland komen: een meerdaags bedrijfsuitje, een personeelsweekend of een jubileum. Wij zorgen voor een programma dat past bij uw mensen en uw doel, met het verblijf erbij."
        points={[
          "Volledig ontzorgd: van boot tot borrel",
          "Verblijf, programma, eten en vervoer in één voorstel",
          "Eén aanspreekpunt, ook tijdens het verblijf",
          "Transparante prijsopbouw, één factuur",
        ]}
        primary={{ label: "Meerdaags bedrijfsuitje", to: "/meerdaags-bedrijfsuitje-vlieland" }}
        secondary={{ label: "Personeelsuitje organiseren", to: "/personeelsuitje-vlieland" }}
        facts={[
          { label: "Ideaal voor", value: "Hele organisaties, grote afdelingen en vestigingen die samen een paar dagen weg willen." },
          { label: "Populaire formats", value: "Tweedaagse met overnachting, personeelsweekend, kick-off, jubileum en afsluiting van het jaar." },
          { label: "Groepsgrootte", value: "Van 20 tot 150 personen. Kleinere teams brengen wij onder bij een van onze vaste eilandpartners." },
        ]}
      />

      <Audience
        id="verenigingen"
        number={verenigingen.number}
        tone={verenigingen.tone}
        icon={Users}
        eyebrow="Doelgroep"
        title="Verenigingen en clubs"
        text="Voor verenigingen en clubs van 20 tot 150 leden die samen een weekend naar het eiland willen: sportclubs, muziekverenigingen, studentenverenigingen en vriendenclubs met traditie. Wij regelen het verblijf, het programma en het eten, u hoeft alleen te komen."
        points={[
          "Groepsaccommodatie, hotel, camping of een combinatie",
          "Programma voor de hele groep of in deelgroepen",
          "Samen eten met de hele club op locatie",
          "Eén factuur voor de penningmeester",
        ]}
        primary={{ label: "Groepsweekend organiseren", to: "/groepsweekend-vlieland" }}
        secondary={{ label: "Groepsreis bekijken", to: "/groepsreizen-vlieland" }}
        facts={[
          { label: "Ideaal voor", value: "Sportverenigingen, muziek- en studentenverenigingen, serviceclubs en vriendengroepen met een jaarlijks weekend." },
          { label: "Populaire formats", value: "Weekend met twee nachten, kampweek voor de jeugd, jubileumweekend van de vereniging." },
          { label: "Groepsgrootte", value: "Van 20 tot 150 personen. Voor kleinere clubs schakelen wij een van onze vaste eilandpartners in." },
        ]}
        flip
      />

      <Audience
        id="families"
        number={families.number}
        tone={families.tone}
        icon={Handshake}
        eyebrow="Doelgroep"
        title="Families en reünies"
        text="Voor families en reünies van 20 tot 150 personen: een familieweekend met drie generaties, een reünie van de oude klas of een jubileum dat u groot wilt vieren. Wij regelen een verblijf waar iedereen past en een programma waarin jong en oud meekunnen."
        points={[
          "Verblijf dat past bij de samenstelling van de groep",
          "Programma met ruimte voor ieders tempo",
          "Groepsdiner op locatie, ook met dieetwensen",
          "Eén aanspreekpunt voor de organisator",
        ]}
        primary={{ label: "Familieweekend organiseren", to: "/familieweekend-vlieland" }}
        secondary={{ label: "Jubileum vieren", to: "/jubileum-vlieland" }}
        facts={[
          { label: "Ideaal voor", value: "Familieweekenden, reünies, grote verjaardagen en jubilea met vrienden en familie." },
          { label: "Populaire formats", value: "Weekend met twee nachten, lang weekend rond een feestdag, midweek buiten het seizoen." },
          { label: "Groepsgrootte", value: "Van 20 tot 150 personen. Een kleiner gezelschap brengen wij onder bij een van onze vaste eilandpartners." },
        ]}
      />

      <Audience
        id="bijeenkomsten"
        number={bijeenkomsten.number}
        tone={bijeenkomsten.tone}
        icon={Building2}
        eyebrow="Doelgroep"
        title="Meerdaagse bijeenkomsten"
        text="Voor meerdaagse bijeenkomsten van 20 tot 150 deelnemers: een nascholing, een congres, een bestuursweekend of een heisessie met de hele organisatie. Vlieland biedt de rust en de afzondering; wij regelen de zalen, het verblijf, het eten en het programma eromheen."
        points={[
          "Vergader- en zaalruimte met techniek",
          "Verblijf voor alle deelnemers op loopafstand",
          "Programma buiten als afwisseling van de inhoud",
          "Transparante prijsopbouw voor uw administratie",
        ]}
        primary={{ label: "Zakelijk evenement organiseren", to: "/zakelijk-evenement-vlieland" }}
        secondary={{ label: "Heisessie organiseren", to: "/heisessie-vlieland" }}
        facts={[
          { label: "Ideaal voor", value: "Nascholingen, congressen, bestuursweekenden, directieweekenden en meerdaagse netwerkbijeenkomsten." },
          { label: "Populaire formats", value: "Tweedaagse met overnachting, driedaags congres, bestuursweekend buiten het seizoen." },
          { label: "Groepsgrootte", value: "Van 20 tot 150 personen. Een klein bestuur of MT brengen wij onder bij een van onze vaste eilandpartners." },
        ]}
        flip
      />
    </>
  );
};
