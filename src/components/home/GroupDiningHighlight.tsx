import { Button } from "@/components/ui/button";
import { RESPONSE_TIME } from "@/content/promises";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Container, Section, SectionHeader } from "@/components/system";
import fortunaVenue from "@/assets/lexence/lexence-venue-crowd.jpg";
import bolderSetup from "@/assets/lexence/lexence-marquee-setup.jpg";
import outdoorDining from "@/assets/outdoor-dining.jpg";

/**
 * Sectie "Samen eten met de hele groep" op de homepage (plan website 2027,
 * fase 2). Groepsdiners op locatie via vaste eilandpartners: de Bolder,
 * Brouwerij Fortuna of buiten in overleg, plus lunchpakketten voor onderweg.
 * De foto's zijn de locaties zelf; de knop leidt naar /catering.
 */
export const GroupDiningHighlight = ({ number }: { number: string }) => {
  return (
    <Section tone="sand" spacing="spacious" className="overflow-hidden">
      <Container size="wide">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-20 items-center">
          {/* Links: fotocompositie van de drie locaties */}
          <div className="lg:col-span-7 grid grid-cols-6 gap-4 md:gap-6 relative pb-16 lg:pb-12">
            <div className="col-span-4 row-span-2 overflow-hidden rounded-sm shadow-medium aspect-[4/5] group">
              <img
                src={fortunaVenue}
                alt="Gasten aan tafel in het proeflokaal van Brouwerij Fortuna op Vlieland"
                className="w-full h-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.03]"
                loading="lazy"
              />
            </div>

            <div className="col-span-2 space-y-4 md:space-y-6 pt-10 md:pt-16">
              <div className="aspect-square overflow-hidden rounded-sm shadow-soft group">
                <img
                  src={bolderSetup}
                  alt="De Bolder op kampeerterrein Stortemelk, klaargemaakt voor een groepsdiner"
                  className="w-full h-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.03]"
                  loading="lazy"
                />
              </div>
              <div className="aspect-[3/4] overflow-hidden rounded-sm shadow-soft group">
                <img
                  src={outdoorDining}
                  alt="Groep eet buiten aan lange tafels op Vlieland"
                  className="w-full h-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.03]"
                  loading="lazy"
                />
              </div>
            </div>

            {/* Zwevende kaart: lunchpakketten voor onderweg */}
            <div className="absolute -bottom-2 left-6 right-6 sm:left-10 sm:right-auto sm:max-w-xs lg:-bottom-6 lg:-right-4 lg:left-auto bg-primary text-primary-foreground p-7 md:p-9 shadow-dramatic z-20">
              <span className="mb-3 block text-eyebrow font-medium uppercase text-sand">Overdag</span>
              <h4 className="font-display text-2xl md:text-3xl italic font-light leading-tight mb-3">
                Lunchpakketten voor onderweg
              </h4>
              <div className="w-8 h-px bg-sunset mb-3" />
              <p className="text-sm text-primary-foreground/75 font-light leading-relaxed">
                Klaar op het moment dat uw groep vertrekt, zodat het programma overdag gewoon doorloopt.
              </p>
            </div>
          </div>

          {/* Rechts: tekst */}
          <div className="lg:col-span-5 lg:pl-8 flex flex-col justify-center">
            <SectionHeader
              eyebrow="Samen eten"
              number={number}
              size="xl"
              title={
                <span className="text-primary">
                  Samen eten <span className="italic text-primary/80">met de hele groep.</span>
                </span>
              }
            />

            <div className="mt-8 space-y-6 text-primary/90 leading-relaxed max-w-md">
              <p className="text-lg md:text-xl font-light">
                Een groepsdiner op locatie: in{" "}
                <strong className="font-medium underline decoration-sunset decoration-[1.5px] underline-offset-4">
                  de Bolder
                </strong>
                , bij{" "}
                <strong className="font-medium underline decoration-sunset decoration-[1.5px] underline-offset-4">
                  Brouwerij Fortuna
                </strong>{" "}
                of buiten, in overleg. Verzorgd door onze vaste eilandpartners, zodat de hele groep aan één tafel zit.
              </p>
              <p className="text-sm md:text-base text-primary/70 tracking-wide">
                Voor groepen vanaf 20 personen. Eén aanspreekpunt, één factuur. Vrijblijvend voorstel op maat{" "}
                {RESPONSE_TIME.within}.
              </p>
            </div>

            <div className="mt-10 flex flex-col sm:flex-row gap-4">
              <Button asChild size="lg" className="group">
                <Link to="/catering">
                  Bekijk samen eten
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/programma-op-maat?nodig=eten">Groepsdiner aanvragen</Link>
              </Button>
            </div>
          </div>
        </div>
      </Container>
    </Section>
  );
};
