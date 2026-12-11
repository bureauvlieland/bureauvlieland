import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { Helmet } from "react-helmet";
import { socialImageMeta } from "@/lib/socialImage";
import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { RelatedLinks } from "@/components/RelatedLinks";
import { FaqSection } from "@/components/FaqSection";
import { ForWho } from "@/components/ForWho";
import { PageHero, RouteChooser } from "@/components/system";
import heroImage from "@/assets/speedboat-group.jpg";

const URL = "https://bureauvlieland.nl/voor-wie";

const FAQ = [
  {
    question: "Voor welke groepen organiseert Bureau Vlieland programma's?",
    answer:
      "Wij werken voor bedrijven en organisaties die met de hele club komen, voor verenigingen en clubs, voor families en reünies, en voor meerdaagse bijeenkomsten zoals een nascholing, congres of bestuursweekend. Groepen van 20 tot 150 personen, meestal met overnachting.",
  },
  {
    question: "Wat is de minimale groepsgrootte?",
    answer:
      "Wij organiseren programma's voor groepen van 20 tot 150 personen. Bent u met een kleinere groep? Dan brengen wij uw aanvraag onder bij een van onze vaste eilandpartners. Losse activiteiten kunt u ook [direct online boeken](/activiteiten-boeken).",
  },
  {
    question: "Kan Bureau Vlieland ook een programma voor één dag maken?",
    answer:
      "Ja. Een dagprogramma voor een groep van 20 tot 150 personen maken wij net zo graag als een meerdaags programma. Doe gewoon uw aanvraag; wij laten meestal binnen een paar werkdagen weten hoe wij u verder helpen.",
  },
  {
    question: "Regelt Bureau Vlieland ook de overnachting?",
    answer:
      "Ja. Wij zijn onafhankelijk van hotels en accommodaties en kiezen per groep het [verblijf](/logies-vlieland) dat past: hotel, groepsaccommodatie, camping of een combinatie. Het staat op dezelfde offerte en factuur als het programma.",
  },
];

const VoorWie = () => {
  const location = useLocation();

  useEffect(() => {
    if (!location.hash) return;
    const element = document.querySelector(location.hash);
    if (!element) return;
    const timer = window.setTimeout(() => element.scrollIntoView({ behavior: "smooth" }), 100);
    return () => window.clearTimeout(timer);
  }, [location.hash]);

  return (
    <div className="min-h-screen">
      <Helmet>
        <title>Voor wie – Bureau Vlieland | Groepen van 20 tot 150 personen</title>
        <meta
          name="description"
          content="Bureau Vlieland organiseert meerdaagse programma's voor groepen van 20 tot 150 personen: bedrijven en organisaties, verenigingen, families en reünies, meerdaagse bijeenkomsten."
        />
        <link rel="canonical" href={URL} />
        <meta property="og:title" content="Voor wie – Bureau Vlieland" />
        <meta property="og:description" content="Meerdaagse programma's voor groepen van 20 tot 150 personen op Vlieland: één aanspreekpunt, één factuur." />
        <meta property="og:url" content={URL} />
        {socialImageMeta("/og/voor-wie.jpg")}
      </Helmet>
      <Navigation />
      <main id="main-content">
        <PageHero
          image={heroImage}
          alt="Groep op een speedboot bij Vlieland"
          eyebrow="Voor wie"
          title="Voor wie"
          intro="Groepen van 20 tot 150 personen die met de hele club naar Vlieland komen: bedrijven en organisaties, verenigingen en clubs, families en reünies, en meerdaagse bijeenkomsten."
          cta={{ label: "Start uw aanvraag", to: "/programma-op-maat" }}
          secondary={{ label: "Liever zelf samenstellen?", to: "/programma-samenstellen" }}
        />
        <ForWho />
        <RouteChooser title="Herkent u uw groep hierin?" intro="Vrijblijvend, en meestal binnen een paar werkdagen een voorstel." />
        <FaqSection schemaId="voor-wie" pageUrl={URL} items={FAQ} />
        <RelatedLinks />
      </main>
      <Footer />
    </div>
  );
};

export default VoorWie;
