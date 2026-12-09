/**
 * Activiteiten op Vlieland: redactioneel SEO-overzicht van wat er op het
 * eiland te doen is. Verschil met /bouwstenen (de catalogus): deze pagina is
 * een thematisch overzicht dat doorlinkt naar de juiste landingspagina of
 * bouwsteen. Doel-zoekwoorden: "vlieland activiteiten", "wat te doen op
 * vlieland", "uitjes vlieland". Op het ontwerpsysteem sinds fase 4 deel 2.
 *
 * Sinds het plan website 2027 (fase 2) leest de linklijst uit de
 * gepubliceerde bouwstenen (dezelfde query als de catalogus); de vaste
 * teksten noemen geen activiteiten meer bij naam, behalve de twee met een
 * eigen landingspagina (wadlopen en zeehondentochten).
 */
import { useMemo } from "react";
import { Helmet } from "react-helmet";
import { socialImageMeta } from "@/lib/socialImage";
import { Bike, CalendarDays, Clock, Flower2, Landmark, Leaf, type LucideIcon, Map as MapIcon, Package, Ship, Snowflake, Sun, Trees, Truck, Users, UtensilsCrossed, Waves } from "lucide-react";
import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { RelatedLinks } from "@/components/RelatedLinks";
import { FaqSection } from "@/components/FaqSection";
import { LandingBreadcrumb } from "@/components/LandingBreadcrumb";
import { ReviewsBlock } from "@/components/reviews/ReviewsBlock";
import { UpcomingActivitiesFeed } from "@/components/home/UpcomingActivitiesFeed";
import { BodySection, Paragraphs } from "@/components/landing/sections";
import { sectionCounter } from "@/components/landing/sectionCounter";
import { Container, FactList, LinkCard, LoadingState, PageHero, RouteChooser, Section, SectionHeader } from "@/components/system";
import { usePublishedBuildingBlocks } from "@/hooks/useBuildingBlocks";
import { categoryLabels, type BuildingBlock, type BuildingBlockCategory } from "@/types/buildingBlock";
import type { LandingSection } from "@/content/landings/types";
import heroImage from "@/assets/beach-activity.jpg";

const URL = "https://bureauvlieland.nl/activiteiten-vlieland";
const EYEBROW = "Activiteiten op Vlieland";

type ThemaItem = { label: string; to: string; description: string };
type Thema = {
  icon: LucideIcon;
  title: string;
  intro: string;
  items: ThemaItem[];
};

// Interne en beheerde diensten blijven buiten het overzicht, zoals in de catalogus.
const HIDDEN_IDS = new Set(["boot-enkel-heen", "boot-enkel-terug", "boot-retour", "fiets-huur"]);

/** De twee activiteiten met een eigen landingspagina; de rest komt uit de bouwstenen. */
const WADDEN: Thema = {
  icon: Waves,
  title: "Wadden en natuur",
  intro: "Vlieland ligt midden in het UNESCO-Werelderfgoed Waddenzee. Het wad, de zandbanken en de duinen zijn dé reden om te komen.",
  items: [
    { label: "Wadlopen op Vlieland", to: "/wadlopen-vlieland", description: "Met een lokale gids het wad op, voor groepen van 20 tot 150 personen." },
    { label: "Zeehondentochten", to: "/zeehondentochten-vlieland", description: "Per boot naar de zandbanken om zeehonden te spotten." },
  ],
};

const GROEPEN: Thema = {
  icon: Users,
  title: "Voor groepen",
  intro: "Meerdaags bedrijfsuitje, verenigingsweekend of familieweekend: voor groepen van 20 tot 150 personen stellen wij een compleet programma samen. Eén aanspreekpunt, één factuur.",
  items: [
    { label: "Meerdaags bedrijfsuitje", to: "/meerdaags-bedrijfsuitje-vlieland", description: "Programma met overnachting voor de hele organisatie." },
    { label: "Groepsweekend", to: "/groepsweekend-vlieland", description: "Een weekend voor verenigingen, clubs en vriendengroepen." },
    { label: "Familieweekend", to: "/familieweekend-vlieland", description: "Een weekend dat voor jong én oud werkt." },
    { label: "Voorbeeldprogramma's", to: "/voorbeeldprogrammas", description: "Meerdaagse programma's voor grote groepen, zoals wij ze eerder maakten." },
  ],
};

const CATEGORY_ICONS: Record<BuildingBlockCategory, LucideIcon> = {
  outdoor: Bike,
  excursies: Trees,
  activiteiten: MapIcon,
  entertainment: Sun,
  locaties: Landmark,
  catering: UtensilsCrossed,
  vervoer: Truck,
  services: Package,
  overig: Package,
};

const CATEGORY_INTROS: Partial<Record<BuildingBlockCategory, string>> = {
  outdoor: "Vlieland is autoluw: fiets, voet en strand zijn koning. Van rustige fietstocht tot stevige strandsessie.",
  excursies: "Met een gids het eiland in: natuur, verhalen en plekken die u zelf niet vindt.",
  activiteiten: "Activiteiten van onze eilandpartners, los te boeken of als onderdeel van uw programma.",
  entertainment: "Muziek, spel en vermaak voor de avond of als afsluiting van de dag.",
  locaties: "Zalen, strandlocaties en bijzondere plekken voor vergaderen, eten en vieren.",
  catering: "Samen eten met de hele groep: groepsdiners op locatie en lunchpakketten voor onderweg, via vaste eilandpartners.",
  vervoer: "Van boot tot busje: zo komt uw groep overal op tijd.",
};

const CATEGORY_ORDER: BuildingBlockCategory[] = ["outdoor", "excursies", "activiteiten", "entertainment", "locaties", "catering", "vervoer", "services", "overig"];

/** Groepeer de gepubliceerde bouwstenen per categorie tot thema's met linkkaarten. */
const themasFromBlocks = (blocks: BuildingBlock[]): Thema[] => {
  const byCategory = new Map<BuildingBlockCategory, BuildingBlock[]>();
  for (const block of blocks) {
    if (HIDDEN_IDS.has(block.id)) continue;
    const list = byCategory.get(block.category) ?? [];
    list.push(block);
    byCategory.set(block.category, list);
  }
  return CATEGORY_ORDER.filter((category) => byCategory.has(category)).map((category) => ({
    icon: CATEGORY_ICONS[category],
    title: categoryLabels[category] ?? category,
    intro: CATEGORY_INTROS[category] ?? "Uit het aanbod van onze eilandpartners, los te boeken of als onderdeel van uw programma.",
    items: (byCategory.get(category) ?? []).map((block) => ({
      label: block.name,
      to: `/activiteit/${block.slug ?? block.id}`,
      description: block.short_description ?? "",
    })),
  }));
};

const dayPlan: LandingSection = {
  kind: "prose",
  title: "Een dag op Vlieland: hoe deelt u die in?",
  paragraphs: [
    "Een dag op Vlieland begint meestal met de boot van 9:00 of 10:30 vanuit Harlingen. Na aankomst pakt u een fiets bij de haven en bent u in tien minuten in het dorp. Een excursie met gids vult de ochtend, u luncht in het dorp of op het strand, en 's middags staat een activiteit van een van onze eilandpartners of een wandeling door de duinen op het programma. Begin van de avond gaat de boot terug, of u blijft slapen.",
    "Voor groepen van 20 tot 150 personen plannen wij dit van A tot Z, meestal voor meer dan een dag. Bekijk onze [voorbeeldprogramma's](/voorbeeldprogrammas) voor concrete dagindelingen, of [stel zelf een programma samen](/programma-samenstellen).",
  ],
};

const seasons: LandingSection = {
  kind: "features",
  title: "Activiteiten per seizoen",
  intro: "Elk seizoen heeft zijn eigen eiland. Voor groepen plannen wij het hele jaar door.",
  columns: 2,
  items: [
    { icon: Flower2, title: "Voorjaar (maart tot mei)", text: "Rustig op het eiland, volop vogeltrek. Excursies, fietstochten en duinwandelingen zijn op hun mooist. Ideaal voor heisessies en meerdaagse bijeenkomsten." },
    { icon: Sun, title: "Zomer (juni tot augustus)", text: "Alles draait: tochten op het water, strandactiviteiten en samen eten buiten. Reserveer ruim vooraf, want onze eilandpartners zitten vol." },
    { icon: Leaf, title: "Najaar (september en oktober)", text: "Het beste van twee werelden: nog warm water, minder drukte en prachtig licht. De populairste periode voor meerdaagse bedrijfsuitjes." },
    { icon: Snowflake, title: "Winter (november tot februari)", text: "Stormachtig en stil. Musea, proeverijen en vergaderarrangementen met een stevige wandeling ertussen." },
  ],
};

const faq = [
  {
    question: "Wat zijn de leukste activiteiten op Vlieland?",
    answer: "[Wadlopen](/wadlopen-vlieland) en een [zeehondentocht](/zeehondentochten-vlieland) zijn klassiekers. Daarnaast bieden onze eilandpartners activiteiten op het strand, in de duinen en in het dorp; het actuele aanbod staat in de [catalogus](/bouwstenen). Voor groepen van 20 tot 150 personen combineren wij ze tot een compleet programma.",
  },
  {
    question: "Wat kunt u doen op Vlieland bij slecht weer?",
    answer: "De musea, een proeverij of een workshop binnen zijn goede alternatieven. Veel buitenactiviteiten gaan trouwens gewoon door bij regen; daar bent u op gekleed. Bij slecht weer schuiven wij onderdelen van uw programma waar mogelijk naar een alternatief binnen.",
  },
  {
    question: "Wat is er te doen met kinderen op Vlieland?",
    answer: "Het strand, het wad, de duinen en de vuurtoren maken het eiland een speeltuin voor kinderen. Vlieland is autoluw, dus kinderen kunnen overal veilig fietsen. Bij een familieweekend kiezen wij activiteiten waarin jong en oud meekunnen.",
  },
  {
    question: "Wanneer is het beste seizoen voor activiteiten op Vlieland?",
    answer: "Mei tot oktober is hoogseizoen; alle eilandpartners draaien dan vol. Buiten dat seizoen kan veel ook nog, maar het aanbod is beperkter. Voor groepen plannen wij het hele jaar door.",
  },
  {
    question: "Kunt u activiteiten op Vlieland vooraf reserveren?",
    answer: "Ja. Activiteiten met het label Direct boekbaar reserveert u [online](/activiteiten-boeken). Via Bureau Vlieland boekt u voor een groep van 20 tot 150 personen in één keer alles: activiteiten, eten, de boot en het verblijf.",
  },
  {
    question: "Hoe komt u op Vlieland?",
    answer: "Met de boot van Rederij Doeksen vanuit Harlingen. Auto's mogen niet mee; Vlieland is autoluw. Reken voor de overtocht op ongeveer anderhalf uur met de gewone boot of 45 minuten met de snelboot.",
  },
];

const ThemaBlock = ({ thema }: { thema: Thema }) => {
  const Icon = thema.icon;
  return (
    <div>
      <div className="flex items-start gap-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent-soft text-primary">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <h3 className="font-display text-display-md font-medium text-foreground">{thema.title}</h3>
          <p className="mt-1 max-w-2xl text-muted-foreground">{thema.intro}</p>
        </div>
      </div>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-label={thema.title}>
        {thema.items.map((item) => (
          <li key={item.label + item.to}>
            <LinkCard title={item.label} text={item.description} to={item.to} />
          </li>
        ))}
      </ul>
    </div>
  );
};

const ActiviteitenVlieland = () => {
  const { data: blocks, isLoading } = usePublishedBuildingBlocks();
  const themas = useMemo(() => [WADDEN, ...themasFromBlocks(blocks ?? []), GROEPEN], [blocks]);

  const next = sectionCounter();
  const themesAt = next();
  const dayPlanAt = next();
  const seasonsAt = next();

  return (
    <div className="min-h-screen bg-background">
      <Helmet>
        <title>Activiteiten Vlieland: wat te doen op het eiland | Bureau Vlieland</title>
        <meta
          name="description"
          content="Wat te doen op Vlieland? Wadlopen, zeehondentochten en de activiteiten van onze eilandpartners. Het complete overzicht, los te boeken of in een programma voor groepen van 20 tot 150 personen."
        />
        <link rel="canonical" href={URL} />
        <meta property="og:type" content="website" />
        <meta property="og:title" content="Activiteiten Vlieland: wat te doen op het eiland" />
        <meta property="og:description" content="Het complete overzicht van activiteiten op Vlieland: wad, zeehonden, strand, cultuur en meer, via onze eilandpartners." />
        <meta property="og:url" content={URL} />
        {socialImageMeta("/og/activiteiten-vlieland.jpg")}
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: "https://bureauvlieland.nl/" },
            { "@type": "ListItem", position: 2, name: "Activiteiten Vlieland", item: URL },
          ],
        })}</script>
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "Activiteiten op Vlieland",
          itemListElement: themas
            .flatMap((thema) => thema.items)
            .map((item, index) => ({
              "@type": "ListItem",
              position: index + 1,
              name: item.label,
              url: `https://bureauvlieland.nl${item.to}`,
            })),
        })}</script>
      </Helmet>

      <Navigation />
      <LandingBreadcrumb items={[{ label: "Activiteiten Vlieland" }]} />

      <main id="main-content">
        <PageHero
          image={heroImage}
          alt="Een groep tijdens een activiteit op het strand van Vlieland"
          eyebrow={EYEBROW}
          title="Activiteiten op Vlieland: wat kunt u doen?"
          intro="Het complete overzicht van wat er op het eiland te beleven valt, via onze eilandpartners. Los te boeken, of in één keer geregeld als programma voor uw groep van 20 tot 150 personen."
          cta={{ label: "Bekijk alle bouwstenen", to: "/bouwstenen" }}
          secondary={{ label: "Start uw aanvraag", to: "/programma-op-maat" }}
        />

        <Section>
          <Container size="wide">
            <div className="grid gap-10 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <SectionHeader title="Klein eiland, veel te beleven" />
                <Paragraphs
                  className="mt-6 max-w-3xl"
                  items={[
                    "Vlieland is het kleinste bewoonde Waddeneiland: autoluw, ongerept en midden in UNESCO-Werelderfgoed. Juist die schaal maakt het eiland bijzonder. In een paar dagen ervaart u het wad, de duinen, het strand, de bossen én het dorp. Of u nu komt met een bedrijf, een vereniging of een familie, er is meer te doen dan veel bezoekers verwachten.",
                    "Hieronder vindt u de activiteiten op Vlieland per thema, uit het aanbod van onze eilandpartners. Alles is los te boeken, maar voor groepen van 20 tot 150 personen stellen wij een compleet programma samen, inclusief het verblijf, de overtocht en het eten. Eén aanvraag, één factuur, één aanspreekpunt.",
                  ]}
                />
              </div>
              <FactList
                className="self-start"
                title="In het kort"
                summary="Op Vlieland zijn wadlopen met een gids en een zeehondentocht per boot de klassiekers; daarnaast bieden onze eilandpartners activiteiten op het strand, in de duinen, in het dorp en op het water. Het eiland is autoluw en bereikbaar met de veerboot vanuit Harlingen (45 minuten met de sneldienst, circa 90 minuten met de gewone boot). Bureau Vlieland boekt losse activiteiten of een compleet programma voor groepen van 20 tot 150 personen, met één factuur."
                items={[
                  { icon: Ship, label: "Bereikbaar", value: "Veerboot vanuit Harlingen, 45 tot 90 minuten" },
                  { icon: Bike, label: "Vervoer", value: "Autoluw: fiets en te voet" },
                  { icon: CalendarDays, label: "Hoogseizoen", value: "Mei tot en met oktober" },
                  { icon: Clock, label: "Dagje eiland", value: "Boot van 9:00 heen, begin van de avond terug" },
                ]}
              />
            </div>
          </Container>
        </Section>

        {/* De live agenda stond tot fase 1 van het klantreisplan op de homepage; hier hoort hij thuis. */}
        <UpcomingActivitiesFeed />

        <Section tone={themesAt.tone}>
          <Container size="wide">
            <SectionHeader
              eyebrow={EYEBROW}
              number={themesAt.number}
              title="Wat is er te doen op Vlieland?"
              intro="Per thema, uit het actuele aanbod van onze eilandpartners. Alles is los te boeken of onderdeel van een compleet programma."
            />
            {isLoading ? (
              <LoadingState label="Activiteiten laden…" className="mt-12" />
            ) : (
              <div className="mt-12 space-y-12">
                {themas.map((thema) => (
                  <ThemaBlock key={thema.title} thema={thema} />
                ))}
              </div>
            )}
          </Container>
        </Section>

        <BodySection section={dayPlan} tone={dayPlanAt.tone} eyebrow={EYEBROW} number={dayPlanAt.number} />
        <BodySection section={seasons} tone={seasonsAt.tone} eyebrow={EYEBROW} number={seasonsAt.number} />

        <ReviewsBlock scope={{ landingPath: "/activiteiten-vlieland" }} />

        <RouteChooser
          title="Liever in één keer geregeld?"
          intro="Voor groepen van 20 tot 150 personen stellen wij een compleet programma samen: boot, verblijf, activiteiten en eten. Eén aanvraag, één factuur."
        />

        <FaqSection schemaId="activiteiten-vlieland" pageUrl={URL} title="Veelgestelde vragen over activiteiten op Vlieland" items={faq} />
        <RelatedLinks />
      </main>

      <Footer />
    </div>
  );
};

export default ActiviteitenVlieland;
