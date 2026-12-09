import { Helmet } from "react-helmet";
import { socialImageMeta } from "@/lib/socialImage";
import { Clock, FileText, MapPin, MessageSquareHeart, Receipt, Users, UtensilsCrossed } from "lucide-react";
import { RESPONSE_TIME } from "@/content/promises";
import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { RelatedLinks } from "@/components/RelatedLinks";
import { FaqSection } from "@/components/FaqSection";
import { LandingBreadcrumb } from "@/components/LandingBreadcrumb";
import { BodySection, Paragraphs } from "@/components/landing/sections";
import { sectionCounter } from "@/components/landing/sectionCounter";
import { Container, FactList, PageHero, RouteChooser, Section, SectionHeader, type RouteChooserRoute, type SectionTone } from "@/components/system";
import type { LandingSection } from "@/content/landings/types";

import heroImage from "@/assets/hero-vlieland.jpg";
import outdoorDiningImage from "@/assets/outdoor-dining.jpg";
import bolderImage from "@/assets/lexence/lexence-marquee-setup.jpg";
import fortunaImage from "@/assets/lexence/lexence-venue-crowd.jpg";
import sfeerPlating from "@/assets/lexence/lexence-chef-plating.jpg";
import sfeerAmuses from "@/assets/lexence/lexence-amuses-row.jpg";
import sfeerTafel from "@/assets/lexence/lexence-tablesetting.jpg";
import sfeerDessert from "@/assets/lexence/lexence-dessert.jpg";

const URL = "https://bureauvlieland.nl/catering";
const EYEBROW = "Groepsdiners op Vlieland";

/** De drie plekken waar wij een groepsdiner regelen; ook in het JSON-LD. */
const DINING_LOCATIONS = ["Groepsdiner in de Bolder", "Groepsdiner bij Brouwerij Fortuna", "Groepsdiner buiten, in overleg", "Lunchpakketten voor onderweg"];

const faq = [
  {
    question: "Hoe snel ontvang ik een voorstel voor een groepsdiner op Vlieland?",
    answer: `Na uw aanvraag ontvangt u ${RESPONSE_TIME.within} een vrijblijvend voorstel op maat, met één prijs voor het hele diner.`,
  },
  {
    question: "Wat is de minimale groepsgrootte voor een groepsdiner?",
    answer: "Onze groepsdiners zijn bedoeld voor groepen vanaf 20 personen. Heeft u een kleinere groep? Bel 0562 700 208, dan brengen wij u in contact met een van onze vaste eilandpartners.",
  },
  {
    question: "Op welke locaties kan het groepsdiner plaatsvinden?",
    answer: "In de Bolder op kampeerterrein Stortemelk, in het proeflokaal van Brouwerij Fortuna, of buiten in overleg. Het eten en de bediening verzorgen onze vaste eilandpartners; wij regelen de afstemming, de planning en de factuur.",
  },
  {
    question: "Houden jullie rekening met allergieën en dieetwensen?",
    answer: "Ja. U geeft dieetwensen en allergieën op in het aanvraagformulier; wij stemmen ze af met de keuken en bevestigen ze in het voorstel.",
  },
  {
    question: "Krijg ik één factuur voor het groepsdiner?",
    answer: "Ja. Bureau Vlieland factureert alles centraal: u heeft één aanspreekpunt en ontvangt één overzichtelijke factuur, ook als er meerdere eilandpartners bij betrokken zijn.",
  },
];

const bolder: LandingSection = {
  kind: "split",
  title: "De Bolder",
  paragraphs: [
    "Een zaal met podium en grote bar op kampeerterrein Stortemelk, aan de rand van de duinen. Ruim genoeg voor een diner met de hele groep, en daarna een avond met muziek of een eigen programma.",
    "Het eten verzorgen onze vaste eilandpartners; wij stemmen menu, tijden en opstelling met u af en zorgen dat alles op de avond zelf klopt.",
  ],
  checklist: [
    "Zaal met podium en bar, ook voor een avondprogramma",
    "Vanaf 20 personen, geschikt voor grote groepen",
    "Eten en bediening via vaste eilandpartners",
  ],
  image: { src: bolderImage, alt: "Opbouw van een groepsdiner in de Bolder op Vlieland" },
  cta: { label: "Vraag een groepsdiner aan", to: "/catering-aanvragen" },
};

const fortuna: LandingSection = {
  kind: "split",
  title: "Brouwerij Fortuna",
  paragraphs: [
    "Het proeflokaal van de eilandbrouwerij: sfeervol, lokaal en midden in het dorp. Een groepsdiner tussen de ketels, met bier van het eiland op tafel.",
    "Ook hier komt het eten van onze vaste eilandpartners. Wij regelen de reservering, de afstemming met de keuken en de rekening.",
  ],
  checklist: [
    "Proeflokaal en brouwerij in Oost-Vlieland",
    "Vanaf 20 personen",
    "Eten en bediening via vaste eilandpartners",
  ],
  image: { src: fortunaImage, alt: "Gasten in het proeflokaal van Brouwerij Fortuna" },
  imagePosition: "left",
  cta: { label: "Vraag een groepsdiner aan", to: "/catering-aanvragen" },
};

const buiten: LandingSection = {
  kind: "split",
  title: "Buiten, in overleg",
  paragraphs: [
    "Samen eten in de buitenlucht, met het eiland als decor. Of dat kan hangt af van het seizoen, de groepsgrootte en de plek; daarom bespreken wij een buitenlocatie altijd eerst met u.",
    "Vertel ons in uw aanvraag wat u in gedachten heeft. Wij kijken met onze vaste eilandpartners wat mogelijk is en komen met een voorstel, inclusief een plan voor slecht weer.",
  ],
  checklist: [
    "Afhankelijk van seizoen en plek, altijd in overleg",
    "Vanaf 20 personen",
    "Met een plan voor slecht weer",
  ],
  image: { src: outdoorDiningImage, alt: "Buiten eten met de groep op Vlieland" },
  cta: { label: "Vraag een groepsdiner aan", to: "/catering-aanvragen" },
};

/** Sfeerbeeld van een groepsdiner op locatie (besluit Erwin, 9 december: de foto's geven een indruk van de kwaliteit). */
const sfeer: LandingSection = {
  kind: "gallery",
  title: "Zo ziet een groepsdiner op locatie eruit",
  intro: "Beelden van een diner dat wij met onze eilandpartners verzorgden voor een groep van ruim honderd gasten: op locatie bereid en aan tafel uitgeserveerd.",
  images: [
    { src: sfeerPlating, alt: "Gerechten worden op locatie opgemaakt" },
    { src: sfeerAmuses, alt: "Een rij amuses, klaar om uit te serveren" },
    { src: sfeerTafel, alt: "Gedekte dinertafel op Vlieland" },
    { src: sfeerDessert, alt: "Dessert, uitgeserveerd aan tafel" },
  ],
};

const lunchpakketten: LandingSection = {
  kind: "prose",
  title: "Lunchpakketten voor onderweg",
  paragraphs: [
    "Trekt uw groep een dag het eiland in? Dan regelen wij lunchpakketten voor onderweg, afgestemd op het aantal personen en de dieetwensen. U geeft het aan in uw aanvraag of in het programma; wij nemen het op in hetzelfde voorstel en op dezelfde factuur.",
  ],
  spacing: "compact",
};

const Catering = () => {
  const next = sectionCounter();

  const routes: RouteChooserRoute[] = [
    {
      icon: UtensilsCrossed,
      title: "Vraag een groepsdiner aan",
      text: "Kies de locatie en vertel ons datum, starttijd, aantal personen en dieetwensen. Wij komen met een voorstel op maat.",
      to: "/catering-aanvragen",
      label: "Start uw aanvraag",
      primary: true,
    },
    {
      icon: MessageSquareHeart,
      title: "Liever persoonlijk advies?",
      text: "Bel 0562 700 208 of stuur een bericht. U krijgt binnen één werkdag antwoord van een vast aanspreekpunt.",
      to: "/contact",
      label: "Neem contact op",
    },
  ];

  // Nummers in de volgorde waarin de secties op de pagina staan.
  const bolderAt = next();
  const fortunaAt = next();
  const buitenAt = next();
  const sfeerAt = next();
  const lunchAt = next();
  const numbered = (section: LandingSection, at: { number: string; tone: SectionTone }) => (
    <BodySection section={section} tone={at.tone} eyebrow={EYEBROW} number={at.number} />
  );

  return (
    <>
      <Helmet>
        <title>Groepsdiners op locatie voor grote groepen | Bureau Vlieland</title>
        <meta
          name="description"
          content={`Groepsdiner op Vlieland voor groepen vanaf 20 personen: in de Bolder, bij Brouwerij Fortuna of buiten in overleg, via vaste eilandpartners. Eén aanspreekpunt, één factuur. Voorstel ${RESPONSE_TIME.within}.`}
        />
        <meta
          name="keywords"
          content="catering Vlieland, groepsdiner Vlieland, diner grote groep Vlieland, samen eten Vlieland, zakelijke catering Vlieland, lunchpakketten Vlieland, de Bolder Vlieland, Brouwerij Fortuna"
        />
        <link rel="canonical" href={URL} />
        <meta property="og:title" content="Groepsdiners op locatie voor grote groepen | Bureau Vlieland" />
        <meta property="og:description" content="Samen eten met de hele groep op Vlieland: in de Bolder, bij Brouwerij Fortuna of buiten in overleg. Via vaste eilandpartners, met één aanspreekpunt en één factuur." />
        {socialImageMeta("/og/catering.jpg")}
        <meta property="og:url" content={URL} />
        <meta property="og:type" content="website" />
        <meta property="og:locale" content="nl_NL" />
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Service",
          name: "Groepsdiners op locatie op Vlieland",
          serviceType: "Catering",
          provider: {
            "@type": "Organization",
            name: "Bureau Vlieland",
            url: "https://bureauvlieland.nl",
            telephone: "+31562700208",
            email: "info@bureauvlieland.nl",
          },
          areaServed: { "@type": "Place", name: "Vlieland" },
          url: URL,
          description:
            "Groepsdiners op locatie voor groepen vanaf 20 personen op Vlieland: in de Bolder, bij Brouwerij Fortuna of buiten in overleg, via vaste eilandpartners. Eén aanspreekpunt, één factuur.",
          hasOfferCatalog: {
            "@type": "OfferCatalog",
            name: "Groepsdiners en lunchpakketten",
            itemListElement: DINING_LOCATIONS.map((name) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name } })),
          },
        })}</script>
      </Helmet>

      <Navigation />
      <LandingBreadcrumb items={[{ label: "Catering" }]} />

      <main id="main-content">
        <PageHero
          image={heroImage}
          alt="Vlieland, het eiland waar uw groep samen eet"
          eyebrow={EYEBROW}
          title="Groepsdiners op locatie voor grote groepen"
          intro="Samen eten met de hele groep, op een plek die bij uw programma past: in de Bolder, bij Brouwerij Fortuna of buiten in overleg. Het eten komt van onze vaste eilandpartners; wij regelen de afstemming, de planning en de factuur."
          cta={{ label: "Start uw aanvraag", to: "#aanvraag" }}
          secondary={{ label: "Bekijk de locaties", to: "#locaties" }}
        />

        <Section id="locaties" className="scroll-mt-24">
          <Container size="wide">
            <div className="grid gap-10 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <SectionHeader title="Eén avond, één aanspreekpunt" />
                <Paragraphs
                  className="mt-6 max-w-3xl"
                  items={[
                    "Een groepsdiner op Vlieland regelen wij als onafhankelijke eilandregisseur: wij kiezen met u de locatie, stemmen het menu en de dieetwensen af met onze vaste eilandpartners en bewaken de planning op de avond zelf.",
                    "U kiest de datum, de locatie en het aantal personen; wij regelen de rest. Alles komt op één factuur, ook als er meerdere eilandpartners bij betrokken zijn.",
                  ]}
                />
              </div>
              <FactList
                className="self-start"
                items={[
                  { icon: Users, label: "Groepsgrootte", value: "Groepsdiners vanaf 20 personen" },
                  { icon: MapPin, label: "Locatie", value: "De Bolder, Brouwerij Fortuna of buiten in overleg" },
                  { icon: Receipt, label: "Factuur", value: "Eén factuur, ook bij meerdere eilandpartners" },
                  { icon: Clock, label: "Aanvragen", value: "Minimaal 7 dagen vóór de gewenste datum" },
                  { icon: FileText, label: "Voorstel", value: `Vrijblijvend, ${RESPONSE_TIME.within}` },
                ]}
              />
            </div>
          </Container>
        </Section>

        {numbered(bolder, bolderAt)}
        {numbered(fortuna, fortunaAt)}
        {numbered(buiten, buitenAt)}
        {numbered(sfeer, sfeerAt)}
        {numbered(lunchpakketten, lunchAt)}

        <RouteChooser
          id="aanvraag"
          eyebrow="Direct aanvragen"
          title="Start uw aanvraag"
          intro={`Vrijblijvend, en ${RESPONSE_TIME.within} een voorstel op maat. Aanvragen graag minimaal 7 dagen vóór de gewenste datum.`}
          routes={routes}
        />

        <FaqSection schemaId="catering" pageUrl={URL} items={faq} />
        <RelatedLinks />
      </main>

      <Footer />
    </>
  );
};

export default Catering;
