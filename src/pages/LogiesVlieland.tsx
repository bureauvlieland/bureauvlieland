import { Helmet } from "react-helmet";
import { socialImageMeta } from "@/lib/socialImage";
import { Building2, CheckCircle2, ClipboardList, Layers, MessageSquareHeart, PenLine, Receipt, Scale, Search, Tent, Users } from "lucide-react";
import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { RelatedLinks } from "@/components/RelatedLinks";
import { FaqSection } from "@/components/FaqSection";
import { LandingBreadcrumb } from "@/components/LandingBreadcrumb";
import { LandingPageStructuredData } from "@/components/LandingPageStructuredData";
import { BodySection, Paragraphs } from "@/components/landing/sections";
import { sectionCounter } from "@/components/landing/sectionCounter";
import { ProcessSteps, type ProcessStep } from "@/components/werkwijze/ProcessSteps";
import { Container, FactList, PageHero, RouteChooser, Section, SectionHeader, type RouteChooserRoute } from "@/components/system";
import type { LandingSection } from "@/content/landings/types";
import { transformImageUrl } from "@/lib/supabaseImage";

const URL = "https://bureauvlieland.nl/logies-vlieland";
const EYEBROW = "Logies op Vlieland";
const TITLE = "Overnachten met een grote groep op Vlieland | Offertes vergelijken";
const DESCRIPTION =
  "Overnachten met een grote groep op Vlieland, 20 tot 150 personen. Vul één keer uw wensen in, wij vragen offertes op bij hotels, groepsaccommodaties en campings en u vergelijkt en kiest zelf. Gratis en vrijblijvend.";
// Het origineel is 1,3 MB; via de beeldtransformatie komt een verkleinde
// versie, zodat de header niet seconden leeg blijft.
const originalHeroImage = `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/building-block-images/1778074823160-hotel_zeezicht_2.jpg`;
const heroImage = transformImageUrl(originalHeroImage, { width: 1800, quality: 80 });

const types: LandingSection = {
  kind: "features",
  title: "Hotel, groepsaccommodatie, camping of een combinatie",
  intro: "Een grote groep past zelden in één gebouw. Wij vragen offertes op bij de vorm die bij uw groep past, en combineren waar nodig.",
  columns: 2,
  items: [
    { icon: Building2, title: "Hotel", text: "Comfort en gemak in het dorp. Voor groepen die ontzorging zoeken en per kamer willen slapen." },
    { icon: Users, title: "Groepsaccommodatie", text: "De hele groep onder één dak, met gezamenlijke ruimtes voor vergaderen, eten en ontspannen." },
    { icon: Tent, title: "Camping", text: "Buiten slapen in de duinen, in tenten of huisjes. Voor verenigingen, families en groepen met een beperkt budget." },
    { icon: Layers, title: "Combinatie", text: "Een deel in het hotel, een deel in de groepsaccommodatie: zo past ook een groep van 150 personen op het eiland." },
  ],
};

const steps: ProcessStep[] = [
  { icon: ClipboardList, title: "Vul uw wensen in", description: "Datum, groepsgrootte, aantal nachten en eventuele voorkeuren. Twee minuten werk." },
  { icon: Search, title: "Wij vragen offertes op", description: "Wij checken de beschikbaarheid bij de accommodaties die bij uw groep passen en vragen daar offertes op. U hoeft zelf niemand te bellen." },
  { icon: Scale, title: "U vergelijkt en kiest", description: "U ontvangt de offertes overzichtelijk bij elkaar en maakt zelf uw keuze. Niets gevonden wat past? Dan laat u het erbij, zonder kosten of verplichtingen." },
  { icon: CheckCircle2, title: "Wij regelen de boeking", description: "Na uw keuze leggen wij de boeking vast. Wilt u ook een programma, eten of de overtocht? Dan komt alles op één factuur." },
];

const why: LandingSection = {
  kind: "prose",
  title: "Waarom via Bureau Vlieland?",
  paragraphs: [
    "Een verblijf voor een grote groep vraagt om meer dan beschikbare kamers: de indeling, de gezamenlijke ruimte en de afstand tot het dorp bepalen of het werkt. Wij kennen de accommodaties op het eiland en vragen de offertes voor u op. Vergelijken en kiezen doet u zelf.",
  ],
  checklist: [
    "Onafhankelijk: wij zijn geen hotel en hebben geen eigen bedden te vullen. U krijgt offertes van verschillende aanbieders naast elkaar.",
    "Lokale kennis: wij weten welke accommodatie bij welke groep past en wie er nog plek heeft.",
    "Eén aanspreekpunt: één aanvraag in plaats van zelf vijf accommodaties afbellen.",
    "Gratis en vrijblijvend: aanvragen kost niets en u zit nergens aan vast tot u zelf kiest.",
  ],
};

const routes: RouteChooserRoute[] = [
  {
    icon: Building2,
    title: "Vraag vrijblijvend offertes aan",
    text: "Datum, groepsgrootte en aantal nachten. Wij vragen offertes op bij de accommodaties die bij uw groep passen en u vergelijkt en kiest zelf. Gratis en vrijblijvend.",
    to: "/logies-aanvragen",
    label: "Vraag vrijblijvend offertes aan",
    primary: true,
  },
  {
    icon: PenLine,
    title: "Logies combineren met een programma",
    text: "Combineer het verblijf met activiteiten, eten en vervoer in de programma-bouwer. U ziet meteen prijzen per onderdeel.",
    to: "/programma-samenstellen",
    label: "Stel uw programma samen",
  },
  {
    icon: MessageSquareHeart,
    title: "Programma op maat",
    text: "Liever niet zelf puzzelen? Vertel ons uw wensen, dan sturen wij een persoonlijk voorstel.",
    to: "/programma-op-maat",
    label: "Vertel ons uw wensen",
  },
];

const faq = [
  {
    question: "Welke soorten logies zijn er op Vlieland?",
    answer: "Hotels, groepsaccommodaties, campings en vakantiehuizen. Voor grote groepen combineren we regelmatig meerdere accommodaties, bijvoorbeeld een hotel voor het ene deel en een groepsaccommodatie voor het andere.",
  },
  {
    question: "Regelen jullie de accommodatie voor mijn groep?",
    answer: "Wij vragen de offertes voor u op en zetten ze naast elkaar. U kiest zelf, wij leggen daarna de boeking vast.",
  },
  {
    question: "Wat kost dit?",
    answer: "Niets. Aanvragen is gratis en vrijblijvend. Wij werken samen met de logiesverstrekkers op het eiland en worden door hen vergoed.",
  },
  {
    question: "Hoe ver vooruit moet ik reserveren?",
    answer: "Voor grote groepen in het voorjaar en najaar liefst zes tot twaalf maanden vooruit. Later kan ook, vraag gewoon aan: wij weten snel waar nog plek is.",
  },
  {
    question: "Kan ik logies en programma op één factuur krijgen?",
    answer: "Ja. Verblijf, programma, eten en overtocht komen dan op één factuur van Bureau Vlieland.",
  },
];

const LogiesVlieland = () => {
  const next = sectionCounter();
  const typesSection = next();
  const stepsSection = next();
  const whySection = next();

  return (
    <>
      <Helmet>
        <title>{TITLE}</title>
        <meta name="description" content={DESCRIPTION} />
        <link rel="canonical" href={URL} />
        <meta property="og:title" content={TITLE} />
        <meta property="og:description" content={DESCRIPTION} />
        {socialImageMeta(transformImageUrl(originalHeroImage, { width: 1200, quality: 78 }))}
        <meta property="og:url" content={URL} />
        <meta property="og:type" content="website" />
      </Helmet>
      <LandingPageStructuredData
        serviceName="Overnachten met een grote groep op Vlieland"
        serviceDescription={DESCRIPTION}
        canonicalUrl={URL}
        breadcrumbItems={[
          { name: "Home", url: "https://bureauvlieland.nl" },
          { name: "Logies Vlieland", url: URL },
        ]}
      />

      <Navigation />
      <LandingBreadcrumb items={[{ label: "Logies Vlieland" }]} />

      <main id="main-content">
        <PageHero
          image={heroImage}
          alt="Hotel met uitzicht op zee op Vlieland"
          eyebrow={EYEBROW}
          title="Overnachten met een grote groep op Vlieland"
          intro="Hotel, groepsaccommodatie, camping of een combinatie, voor groepen van 20 tot 150 personen. Vul één keer uw wensen in, wij vragen offertes op bij de logiesverstrekkers op het eiland en u vergelijkt en kiest zelf. Gratis en vrijblijvend."
          cta={{ label: "Vraag vrijblijvend offertes aan", to: "/logies-aanvragen" }}
          secondary={{ label: "Bekijk voorbeeldprogramma's", to: "/voorbeeldprogrammas" }}
        />

        <Section>
          <Container size="wide">
            <div className="grid gap-10 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <SectionHeader title="Wij vragen de offertes op, u kiest zelf" />
                <Paragraphs
                  className="mt-6 max-w-3xl"
                  items={[
                    "Bureau Vlieland is gevestigd op het eiland en kent de accommodaties persoonlijk. Wij zijn geen hotel en hebben geen eigen bedden te vullen: wij weten welk verblijf bij welke groep past en wie er nog plek heeft.",
                    "U vult één keer uw wensen in. Wij vragen offertes op bij de accommodaties die bij uw groep passen en sturen ze u overzichtelijk toe. U vergelijkt en kiest zelf. Na uw keuze leggen wij de boeking vast, met het programma op één factuur als u dat wilt. Gratis en vrijblijvend.",
                  ]}
                />
              </div>
              <FactList
                className="self-start"
                items={[
                  { icon: Building2, label: "Verblijf", value: "Hotel, groepsaccommodatie, camping of een combinatie" },
                  { icon: Search, label: "Werkwijze", value: "Wij vragen offertes op bij de accommodaties, u vergelijkt en kiest zelf" },
                  { icon: CheckCircle2, label: "Gratis en vrijblijvend", value: "Aanvragen kost niets en u zit nergens aan vast tot u zelf kiest" },
                  { icon: Receipt, label: "Eén factuur", value: "Verblijf, programma, eten en overtocht samen" },
                ]}
              />
            </div>
          </Container>
        </Section>

        <BodySection section={types} tone={typesSection.tone} eyebrow={EYEBROW} number={typesSection.number} />
        <ProcessSteps
          number={stepsSection.number}
          tone={stepsSection.tone}
          eyebrow={EYEBROW}
          title="Hoe werkt het?"
          intro="In vier stappen van wens naar verblijf: wij vragen de offertes op, u vergelijkt en kiest."
          steps={steps}
        />
        <BodySection section={why} tone={whySection.tone} eyebrow={EYEBROW} number={whySection.number} />

        <RouteChooser
          title="Klaar om offertes te vergelijken?"
          intro="Vul uw wensen in en ontvang meestal binnen een paar werkdagen de offertes van de accommodaties die bij uw groep passen. Gratis en vrijblijvend, u kiest zelf."
          routes={routes}
        />

        <FaqSection schemaId="logies-vlieland" pageUrl={URL} items={faq} />
        <RelatedLinks />
      </main>

      <Footer />
    </>
  );
};

export default LogiesVlieland;
