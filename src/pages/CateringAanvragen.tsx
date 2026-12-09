import { RESPONSE_TIME } from "@/content/promises";
import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { RelatedLinks } from "@/components/RelatedLinks";
import { Helmet } from "react-helmet";
import { socialImageMeta } from "@/lib/socialImage";
import { useSearchParams } from "react-router-dom";
import { CateringQuickRequest } from "@/components/catering/CateringQuickRequest";
import { Container, FunnelHead, Section } from "@/components/system";

const CateringAanvragen = () => {
  const [params] = useSearchParams();
  const locatie = params.get("locatie");

  return (
    <>
      <Helmet>
        <title>Groepsdiner aanvragen op Vlieland | Bureau Vlieland</title>
        <meta
          name="description"
          content={`Vraag een groepsdiner op locatie aan op Vlieland: in de Bolder, bij Brouwerij Fortuna of buiten in overleg, vanaf 20 personen. Vrijblijvend voorstel op maat ${RESPONSE_TIME.within}. Aanvragen graag minimaal 7 dagen vóór de gewenste datum.`}
        />
        <link rel="canonical" href="https://bureauvlieland.nl/catering-aanvragen" />
        <meta property="og:title" content="Groepsdiner aanvragen op Vlieland | Bureau Vlieland" />
        <meta property="og:description" content="Samen eten met de hele groep op Vlieland, vanaf 20 personen: vraag vrijblijvend een voorstel op maat aan." />
        <meta property="og:url" content="https://bureauvlieland.nl/catering-aanvragen" />
        {socialImageMeta("/og/catering-aanvragen.jpg")}
      </Helmet>
      <div className="min-h-screen flex flex-col">
        <Navigation />
        <main id="main-content" className="flex-1 bg-background">
          <FunnelHead
            eyebrow="Groepsdiner op locatie"
            title="Groepsdiner aanvragen"
            intro={`Kies de locatie en vertel ons datum, aantal personen en dieetwensen, dan komen wij ${RESPONSE_TIME.within} met een voorstel op maat. Aanvragen graag minimaal 7 dagen vóór de gewenste datum.`}
          />
          <Section spacing="compact" className="pb-floating">
            <Container size="prose">
              <CateringQuickRequest initialLocation={locatie} />
            </Container>
          </Section>
        </main>
        <RelatedLinks />
        <Footer />
      </div>
    </>
  );
};

export default CateringAanvragen;
