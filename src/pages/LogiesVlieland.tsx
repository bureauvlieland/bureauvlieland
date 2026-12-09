import { Helmet } from "react-helmet";
import { socialImageMeta } from "@/lib/socialImage";
import { Building2, CheckCircle2, ClipboardList, Layers, MessageSquareHeart, PenLine, Receipt, Search, Tent, Users } from "lucide-react";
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
const DESCRIPTION =
  "Overnachten met een grote groep op Vlieland: hotel, groepsaccommodatie, camping of een combinatie voor 20 tot 150 personen. Wij zijn onafhankelijk en kiezen wat bij uw groep past.";
// Het origineel is 1,3 MB; via de beeldtransformatie komt een verkleinde
// versie, zodat de header niet seconden leeg blijft.
const originalHeroImage = `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/building-block-images/1778074823160-hotel_zeezicht_2.jpg`;
const heroImage = transformImageUrl(originalHeroImage, { width: 1800, quality: 80 });

const types: LandingSection = {
  kind: "features",
  title: "Hotel, groepsaccommodatie, camping of een combinatie",
  intro: "Een grote groep past zelden in één gebouw. Wij kiezen per groep de vorm die werkt, en combineren waar nodig.",
  columns: 2,
  items: [
    { icon: Building2, title: "Hotel", text: "Comfort en gemak in het dorp. Voor groepen die ontzorging zoeken en per kamer willen slapen." },
    { icon: Users, title: "Groepsaccommodatie", text: "De hele groep onder één dak, met gezamenlijke ruimtes voor vergaderen, eten en ontspannen." },
    { icon: Tent, title: "Camping", text: "Buiten slapen in de duinen, in tenten of huisjes. Voor verenigingen, families en groepen met een beperkt budget." },
    { icon: Layers, title: "Combinatie", text: "Een deel in het hotel, een deel in de groepsaccommodatie: zo past ook een groep van 150 personen op het eiland." },
  ],
};

const steps: ProcessStep[] = [
  { icon: ClipboardList, title: "Vul uw wensen in", description: "Datum, groepsgrootte, aantal nachten en wat uw groep nodig heeft." },
  { icon: Search, title: "Wij kiezen voor u", description: "Wij checken de beschikbaarheid en kiezen het verblijf dat bij uw groep past: hotel, groepsaccommodatie, camping of een combinatie." },
  { icon: Users, title: "U krijgt één voorstel", description: "Binnen 5 werkdagen ontvangt u ons voorstel met het verblijf en de prijs, en met het programma als u dat wilt." },
  { icon: CheckCircle2, title: "Akkoord en boeken", description: "U geeft akkoord, wij boeken en zetten alles op één factuur. Tijdens het verblijf zijn wij er." },
];

const why: LandingSection = {
  kind: "prose",
  title: "Waarom via Bureau Vlieland?",
  paragraphs: [
    "Een verblijf voor een grote groep vraagt om meer dan beschikbare kamers: de indeling, de gezamenlijke ruimte en de afstand tot het dorp bepalen of het werkt. Wij zijn onafhankelijk van hotels en accommodaties: wij kiezen wat bij uw groep past, niet wat ons het beste uitkomt.",
  ],
  checklist: [
    "Onafhankelijk: wij hebben geen eigen accommodatie en geen voorkeur, alleen uw groep als uitgangspunt.",
    "Lokale kennis: wij kennen alle accommodaties persoonlijk en weten welke groep waar past.",
    "Eén aanspreekpunt: wij regelen de communicatie met de accommodaties, ook tijdens het verblijf.",
    "Eén voorstel, één factuur: verblijf, programma, eten en overtocht samen.",
  ],
};

const routes: RouteChooserRoute[] = [
  {
    icon: Building2,
    title: "Vraag logies aan",
    text: "Datum, groepsgrootte en aantal nachten. Wij kiezen het verblijf dat bij uw groep past en sturen u één voorstel.",
    to: "/logies-aanvragen",
    label: "Vraag logies aan",
    primary: true,
  },
  {
    icon: PenLine,
    title: "Logies in een compleet programma",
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
    answer: "Op Vlieland vindt u hotels, groepsaccommodaties, campings, appartementen en vakantiehuizen. Voor een grote groep kiezen wij een hotel, een groepsaccommodatie, een camping of een combinatie daarvan.",
  },
  {
    question: "Regelen jullie de accommodatie voor mijn groep?",
    answer: "Ja. Wij zijn onafhankelijk van hotels en accommodaties. Op basis van uw data, groepsgrootte en wensen kiezen wij het verblijf dat past en leggen het u in één voorstel voor.",
  },
  {
    question: "Hoe ver vooruit moet ik logies reserveren?",
    answer: "Voor het hoogseizoen en rond evenementen adviseren wij zes tot twaalf maanden vooraf. Buiten het seizoen is enkele weken vaak voldoende.",
  },
  {
    question: "Kan ik logies en programma op één factuur krijgen?",
    answer: "Ja. Bureau Vlieland factureert logies, activiteiten, catering en overtocht centraal op één factuur.",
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
        <title>Overnachten met een grote groep op Vlieland | Bureau Vlieland</title>
        <meta name="description" content={DESCRIPTION} />
        <link rel="canonical" href={URL} />
        <meta property="og:title" content="Overnachten met een grote groep op Vlieland | Bureau Vlieland" />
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
          title="Overnachten met een grote groep"
          intro="Hotel, groepsaccommodatie, camping of een combinatie: voor groepen van 20 tot 150 personen kiezen wij het verblijf dat past. Wij zijn onafhankelijk van hotels en accommodaties, dus uw groep is het uitgangspunt."
          cta={{ label: "Vraag logies aan", to: "/logies-aanvragen" }}
          secondary={{ label: "Bekijk voorbeeldprogramma's", to: "/voorbeeldprogrammas" }}
        />

        <Section>
          <Container size="wide">
            <div className="grid gap-10 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <SectionHeader title="Wij kiezen wat bij uw groep past" />
                <Paragraphs
                  className="mt-6 max-w-3xl"
                  items={[
                    "Bureau Vlieland is gevestigd op het eiland en kent alle accommodaties persoonlijk. Wij zijn onafhankelijk van hotels en accommodaties: wij weten welk verblijf bij welke groep past en kiezen op basis van uw groep, niet op basis van een vaste afspraak.",
                    "U vult één keer uw wensen in. Wij checken de beschikbaarheid, kiezen het verblijf dat past en sturen u één voorstel. Na uw akkoord boeken wij en zetten wij alles op één factuur, samen met het programma als u dat wilt.",
                  ]}
                />
              </div>
              <FactList
                className="self-start"
                items={[
                  { icon: Building2, label: "Verblijf", value: "Hotel, groepsaccommodatie, camping of een combinatie" },
                  { icon: Search, label: "Werkwijze", value: "Wij kiezen onafhankelijk wat bij uw groep past en sturen één voorstel" },
                  { icon: CheckCircle2, label: "Vrijblijvend", value: "Geen verplichtingen tot u akkoord geeft" },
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
          intro="In vier stappen van wens naar verblijf: wij kiezen, u geeft akkoord."
          steps={steps}
        />
        <BodySection section={why} tone={whySection.tone} eyebrow={EYEBROW} number={whySection.number} />

        <RouteChooser
          title="Klaar om uw verblijf te regelen?"
          intro="Vul uw wensen in en ontvang binnen 5 werkdagen één voorstel met het verblijf dat bij uw groep past. Vrijblijvend en zonder verplichtingen."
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
