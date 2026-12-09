import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { StructuredData } from "@/components/StructuredData";
import { CookieConsent } from "@/components/CookieConsent";
import { Testimonials } from "@/components/Testimonials";
import { Helmet } from "react-helmet";
import { socialImageMeta } from "@/lib/socialImage";
import { HeroEditorial } from "@/components/home/HeroEditorial";
import { ActivitiesShowcase } from "@/components/home/ActivitiesShowcase";
import { ProgramTemplatesPreview } from "@/components/home/ProgramTemplatesPreview";
import { ErwinManifesto } from "@/components/home/ErwinManifesto";
import { FinalCTA } from "@/components/home/FinalCTA";
import { HowItWorks } from "@/components/home/HowItWorks";
import { GroupDiningHighlight } from "@/components/home/GroupDiningHighlight";
import { ReferenceHighlights } from "@/components/home/ReferenceHighlights";
import { StickyMobileCTA } from "@/components/home/StickyMobileCTA";
import { useHomepageAnalytics } from "@/hooks/useHomepageAnalytics";

const Index = () => {
  useHomepageAnalytics();

  return (
    <div className="min-h-screen bg-background">
      <Helmet>
        <title>Bureau Vlieland | Meerdaagse programma's voor groepen op Vlieland</title>
        <meta
          name="description"
          content="Bureau Vlieland is de onafhankelijke eilandregisseur voor groepen van 20 tot 150 personen. Wij bemiddelen, regelen, begeleiden en lossen op. Eén aanspreekpunt, één factuur, ook tijdens uw verblijf."
        />
        <link rel="canonical" href="https://bureauvlieland.nl" />
        <meta property="og:title" content="Bureau Vlieland | De onafhankelijke eilandregisseur voor groepen" />
        <meta property="og:description" content="Meerdaagse programma's voor groepen van 20 tot 150 personen op Vlieland. Eén aanspreekpunt, één factuur, ook tijdens uw verblijf." />
        {socialImageMeta("/og/home.jpg")}
        <meta property="og:url" content="https://bureauvlieland.nl" />
        <meta property="og:type" content="website" />
      </Helmet>
      <StructuredData />
      <CookieConsent />
      <Navigation />
      <main id="main-content">
        {/* Genummerde hoofdstukken. Eén voordeur: het formulier (plan klantreis en ondertekening, fase 1). */}
        <div data-analytics-section="hero"><HeroEditorial /></div>
        <div data-analytics-section="how-it-works"><HowItWorks number="01" /></div>
        <div data-analytics-section="references"><ReferenceHighlights number="02" /></div>
        <div data-analytics-section="testimonials"><Testimonials number="03" /></div>
        <div data-analytics-section="activities"><ActivitiesShowcase number="04" /></div>
        <div data-analytics-section="catering"><GroupDiningHighlight number="05" /></div>
        <div data-analytics-section="templates"><ProgramTemplatesPreview number="06" /></div>
        <div data-analytics-section="manifesto"><ErwinManifesto number="07" /></div>
        <div data-analytics-section="final-cta"><FinalCTA number="08" /></div>
      </main>
      <StickyMobileCTA />
      <Footer />
    </div>
  );
};

export default Index;
