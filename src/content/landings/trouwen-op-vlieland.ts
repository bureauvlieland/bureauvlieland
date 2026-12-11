import { CalendarHeart, Handshake, BedDouble, Users } from "lucide-react";
import heroImage from "@/assets/event-outdoor.jpg";
import dinnerImage from "@/assets/outdoor-dining.jpg";
import { LOGIES_LINK } from "./shared";
import type { LandingContent } from "./types";

const description =
  "Trouwen op Vlieland? Bureau Vlieland regelt het met onze partners op het eiland. U vertelt ons de datum en het aantal gasten, wij brengen u in contact.";

/**
 * Korte dienstpagina. Bruiloften regelen wij samen met onze partners op het
 * eiland: de aanvraag komt bij ons binnen en wij brengen het bruidspaar in
 * contact. Geen eigen uitvoering, geen styling, geen materialen.
 */
export const trouwenOpVlieland: LandingContent = {
  slug: "trouwen-op-vlieland",
  path: "/trouwen-op-vlieland",
  breadcrumb: "Trouwen op Vlieland",
  parent: { label: "Voor wie", to: "/voor-wie" },
  seo: { title: "Trouwen op Vlieland | Bureau Vlieland", description, image: "/og/trouwen-op-vlieland.jpg" },
  service: { name: "Trouwen op Vlieland", description },
  cta: { label: "Vertel ons uw plannen", to: "/programma-op-maat?soort=bruiloft" },
  hero: {
    image: heroImage,
    alt: "Feestelijke bijeenkomst buiten op Vlieland",
    eyebrow: "Trouwen op Vlieland",
    title: "Trouwen op het eiland, wij regelen het met onze partners",
    intro: "Een bruiloft op Vlieland regelen wij samen met onze partners op het eiland. U vertelt ons de datum en het aantal gasten, wij brengen u in contact met de partij die uw dag verzorgt.",
  },
  intro: {
    title: "Zo werkt het",
    paragraphs: [
      "Vlieland is een bijzondere plek om te trouwen: het strand, de duinen, de boot als begin van het feest. Een bruiloft op een eiland vraagt wel om iemand die het eiland kent. Daarvoor werken wij samen met partners op Vlieland die bruiloften van begin tot eind verzorgen.",
      "U stuurt ons uw plannen via het formulier. Wij nemen contact met u op en brengen u in contact met onze partner, die de locatie, de ceremonie, het diner en het feest met u uitwerkt. Komen uw gasten met een grote groep naar het eiland en blijven zij een nacht of langer? Dan helpen wij u graag met de overnachtingen en het programma rondom de bruiloft.",
    ],
  },
  sections: [
    {
      kind: "features",
      title: "Wat u van ons kunt verwachten",
      columns: 3,
      items: [
        { icon: CalendarHeart, title: "Datum en gasten", text: "U vertelt ons de gewenste datum of periode en het aantal gasten. Meer hoeft u nog niet te weten." },
        { icon: Handshake, title: "Wij brengen u in contact", text: "Meestal binnen een paar werkdagen hoort u van ons of van onze partner op het eiland, die de bruiloft met u uitwerkt." },
        { icon: BedDouble, title: "Gasten op het eiland", text: "Blijven uw gasten een nacht of langer? Wij regelen de overnachtingen en het programma rondom uw dag." },
      ],
    },
    {
      kind: "split",
      title: "Met een grote groep naar het eiland",
      paragraphs: [
        "Komen uw gasten met twintig tot honderdvijftig personen naar Vlieland? Dan is Bureau Vlieland uw aanspreekpunt voor alles rondom de bruiloft: de overtocht, de overnachtingen, een activiteit de dag erna of een groepsdiner op locatie. Eén aanspreekpunt, één factuur, ook tijdens het verblijf.",
      ],
      image: { src: dinnerImage, alt: "Lang gedekte tafel buiten op Vlieland" },
      imagePosition: "left",
      cta: { label: "Vertel ons uw plannen", to: "/programma-op-maat?soort=bruiloft" },
      secondary: { label: "Overnachten met een groep", to: "/logies-vlieland" },
    },
  ],
  faq: [
    {
      question: "Organiseert Bureau Vlieland de bruiloft zelf?",
      answer:
        "Nee. Bruiloften op Vlieland regelen wij samen met onze partners op het eiland. Zij verzorgen de locatie, de ceremonie, het diner en het feest. Wij brengen u in contact en helpen met alles rondom de bruiloft als uw gasten met een groep naar het eiland komen.",
    },
    {
      question: "Wat moet ik weten voordat ik een aanvraag doe?",
      answer:
        "De gewenste datum of periode en een schatting van het aantal gasten is genoeg. Alles wat u verder al weet, zoals wensen voor de locatie of het aantal dagen, mag u in het formulier kwijt.",
    },
    {
      question: "Kunnen onze gasten op het eiland overnachten?",
      answer:
        "Ja. Voor groepen van 20 tot 150 personen regelen wij overnachtingen in een hotel, groepsaccommodatie, op een camping of een combinatie daarvan. Wij zijn onafhankelijk van hotels en accommodaties en kiezen wat bij uw gasten past.",
    },
    {
      question: "Hoe snel hoor ik iets?",
      answer:
        "Meestal binnen een paar werkdagen hoort u van ons of van onze partner op het eiland.",
    },
  ],
  also: [
    { label: "Jubileum vieren op Vlieland", to: "/jubileum-vlieland" },
    { label: "Familieweekend Vlieland", to: "/familieweekend-vlieland" },
    LOGIES_LINK,
    { label: "Veelgestelde vragen", to: "/veelgestelde-vragen" },
  ],
};
