import { Helmet } from "react-helmet";
import { socialImageMeta } from "@/lib/socialImage";
import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { RelatedLinks } from "@/components/RelatedLinks";
import { FaqSection } from "@/components/FaqSection";
import { PageHero, RouteChooser } from "@/components/system";
import { RouteCards } from "@/components/werkwijze/RouteCards";
import { ProcessSteps } from "@/components/werkwijze/ProcessSteps";
import { sectionCounter } from "@/components/landing/sectionCounter";
import heroImage from "@/assets/districon-vlieland-22.jpg";

const URL = "https://bureauvlieland.nl/onze-werkwijze";

const FAQ = [
  {
    question: "Wanneer kies ik voor het formulier en wanneer voor de programma-bouwer?",
    answer:
      "Komt u met een grote groep en met overnachting? Start dan met het formulier: wij maken een voorstel op maat. Heeft u al een helder beeld van de onderdelen, dan kunt u ze alvast zelf samenstellen in de programma-bouwer; wij maken het daarna kloppend. Bent u met een kleinere groep of komt u voor een dag? Dan brengen wij uw aanvraag onder bij een van onze vaste eilandpartners.",
  },
  {
    question: "Wie is mijn aanspreekpunt?",
    answer:
      "Vanaf het moment dat u contact opneemt heeft u één vast aanspreekpunt bij Bureau Vlieland, voor, tijdens en na uw verblijf. Op het eiland ontvangen de eilandpartners uw groep; wij zijn er en lossen op als er iets nodig is.",
  },
  {
    question: "Wat regelt Bureau Vlieland wel, en wat niet?",
    answer:
      "Wij ontwikkelen het programma en boeken alle eilandpartners (activiteiten, gidsen, catering, vervoer en eventueel logies) voor u. U krijgt één factuur. Inhoudelijke onderdelen die u zelf wilt verzorgen (een trainer, eigen spreker, eigen materialen) blijven uw verantwoordelijkheid; wij stemmen praktisch met u af.",
  },
  {
    question: "Hoe zit het met aanbetaling en annulering?",
    answer:
      "Voor de meeste programma's vragen wij een aanbetaling bij bevestiging. De annuleringsvoorwaarden vindt u in onze [algemene voorwaarden](/algemene-voorwaarden) en worden vóór akkoord altijd transparant met u gedeeld.",
  },
  {
    question: "Kan ik later nog wijzigingen doorgeven?",
    answer:
      "Ja. Wij snappen dat aantallen en wensen kunnen schuiven. Tot kort voor uw bezoek is er ruimte om bij te sturen, afhankelijk van wat de eilandpartners aankunnen. Hoe eerder u het laat weten, hoe meer er mogelijk is.",
  },
];

const OnzeWerkwijze = () => {
  const next = sectionCounter();
  const routes = next();
  const process = next();
  return (
    <div className="min-h-screen">
      <Helmet>
        <title>Onze werkwijze – groepen organiseren op Vlieland</title>
        <meta
          name="description"
          content="Zo organiseert Bureau Vlieland een meerdaags programma voor groepen van 20 tot 150 personen: één aanspreekpunt, alle eilandpartners geboekt, één factuur."
        />
        <link rel="canonical" href={URL} />
        <meta property="og:title" content="Onze werkwijze – Bureau Vlieland" />
        <meta
          property="og:description"
          content="Voor groepen van 20 tot 150 personen: één aanspreekpunt, één factuur, ook tijdens uw verblijf. Zo organiseert Bureau Vlieland uw programma op Vlieland."
        />
        {socialImageMeta("/og/onze-werkwijze.jpg")}
        <meta property="og:url" content={URL} />
        <meta property="og:type" content="website" />
      </Helmet>
      <Navigation />
      <main id="main-content">
        <PageHero
          image={heroImage}
          alt="Groep tijdens een programma van Bureau Vlieland op het eiland"
          eyebrow="Werkwijze"
          title="Onze werkwijze"
          intro="Voor groepen van 20 tot 150 personen. Wij bemiddelen, regelen, begeleiden en lossen op: één aanspreekpunt, één factuur, ook tijdens uw verblijf."
          cta={{ label: "Start uw aanvraag", to: "/programma-op-maat" }}
          secondary={{ label: "Liever zelf samenstellen?", to: "/programma-samenstellen" }}
        />
        <RouteCards number={routes.number} tone={routes.tone} />
        <ProcessSteps
          number={process.number}
          tone={process.tone}
          note="Een dagprogramma kan ook; de stappen zijn dan korter. Bent u met een kleinere groep? Dan brengen wij uw aanvraag onder bij een van onze vaste eilandpartners."
        />
        <RouteChooser />
        <FaqSection schemaId="werkwijze" pageUrl={URL} items={FAQ} />
        <RelatedLinks />
      </main>
      <Footer />
    </div>
  );
};

export default OnzeWerkwijze;
