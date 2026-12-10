import { Bike, Camera, PenLine, Ship, Utensils } from "lucide-react";
import heroImage from "@/assets/beach-activity.jpg";
import cyclingImage from "@/assets/cycling-group.jpg";
import speedboatImage from "@/assets/speedboat.jpg";
import cateringImage from "@/assets/food-platters.jpg";
import { ISLAND_FACTS, LOGIES_LINK } from "./shared";
import type { LandingContent } from "./types";

const description =
  "Ideeën voor een bedrijfsuitje op Vlieland met de hele organisatie, van 20 tot 150 personen, voor een dag of meerdaags: actief, op het water, samen eten of verdiepend. Bureau Vlieland vertaalt ideeën naar één samenhangend programma.";

export const bedrijfsuitjeIdeeenVlieland: LandingContent = {
  slug: "bedrijfsuitje-ideeen-vlieland",
  path: "/bedrijfsuitje-ideeen-vlieland",
  breadcrumb: "Bedrijfsuitje ideeën Vlieland",
  parent: { label: "Bedrijfsuitje Vlieland", to: "/bedrijfsuitje-vlieland" },
  seo: { title: "Bedrijfsuitje ideeën op Vlieland | Inspiratie en maatwerk", description, image: "/og/bedrijfsuitje-ideeen-vlieland.jpg" },
  service: { name: "Bedrijfsuitje ideeën op Vlieland", description },
  hero: {
    image: heroImage,
    alt: "Activiteiten tijdens een bedrijfsuitje op Vlieland",
    eyebrow: "Inspiratie",
    title: "Bedrijfsuitje ideeën op Vlieland",
    intro:
      "Zoekt u inspiratie voor een bedrijfsuitje met de hele organisatie, van 20 tot 150 personen, voor een dag of met overnachting? Het eiland biedt veel mogelijkheden, van actief tot verdiepend. Wij vertalen ideeën naar een samenhangend programma.",
  },
  intro: {
    title: "Meer dan een leuk idee",
    paragraphs: [
      "Een goed bedrijfsuitje is meer dan een leuk idee. Wij helpen bij het kiezen, combineren en organiseren van onderdelen tot één logisch geheel.",
      "Wij zijn uitsluitend op Vlieland actief en werken al jaren met dezelfde vaste eilandpartners: geen wisselende onderaannemers, maar mensen die wij persoonlijk kennen. Komt u met een kleiner team? Dan brengen wij uw aanvraag onder bij een van hen.",
    ],
  },
  facts: ISLAND_FACTS,
  sections: [
    {
      kind: "features",
      title: "Mogelijkheden op Vlieland",
      columns: 2,
      items: [
        { icon: Bike, title: "Actief en buiten", text: "Fietsen over het eiland of een actieve ochtend op het strand, uit het aanbod van onze eilandpartners." },
        { icon: Ship, title: "Water en natuur", text: "Op en rond de Waddenzee, per boot of te voet, met de gidsen en schippers van onze eilandpartners." },
        { icon: Utensils, title: "Samen eten", text: "Groepsdiner op locatie en lunchpakketten voor onderweg." },
        { icon: Camera, title: "Beleving", text: "Het dorp, de duinen en een avondprogramma voor de hele groep." },
      ],
      closing: "Alle onderdelen staan bij de [bouwstenen](/bouwstenen), met prijs per onderdeel.",
    },
    {
      kind: "gallery",
      title: "Laat u inspireren",
      intro: "Van actieve outdooractiviteiten tot inhoudelijke sessies, altijd op maat samengesteld.",
      images: [
        { src: cyclingImage, alt: "Groep fietst over Vlieland", title: "Eiland verkennen", text: "Per fiets, e-bike of te voet door de duinen en het dorp." },
        { src: speedboatImage, alt: "Speedboottocht", title: "Avontuur op het water", text: "Een tocht over de Waddenzee, uit het aanbod van onze eilandpartners." },
        { src: cateringImage, alt: "Rijkgevulde borrelplanken, catering op Vlieland", title: "Samen eten", text: "Een groepsdiner op locatie: in de Bolder, bij Brouwerij Fortuna of buiten in overleg." },
      ],
      aside: {
        icon: PenLine,
        title: "Zelf combineren",
        text: "Stel uw eigen programma samen uit alle beschikbare onderdelen. Wij zorgen voor de afstemming.",
        link: { label: "Begin met samenstellen", to: "/programma-samenstellen" },
      },
    },
    {
      kind: "prose",
      title: "Van idee naar programma",
      paragraphs: ["Afhankelijk van uw doel en groep adviseren wij een passend type programma."],
      checklist: [
        "[Teambuilding](/teamuitje-vlieland): focus op samenwerking en verbinding",
        "[Meerdaags bedrijfsuitje](/meerdaags-bedrijfsuitje-vlieland): met overnachting voor verdieping",
        "[Incentive](/incentive-reis-vlieland): exclusieve beleving als beloning",
      ],
    },
  ],
  templates: {
    title: "Voorbeeldprogramma's ter inspiratie",
    intro: "Complete dagindelingen van eerdere groepen, om van te starten of ideeën op te doen.",
  },
  quote: {
    text: "Erg plezierig contact, goede begeleiding en een heel ontspannen dag gehad op Vlieland. Lunch in de natuur, BBQ op het strand, een ribboottocht, een activiteit op het strand en ook lekker een terrasje pakken. Voor herhaling vatbaar.",
    author: "Rients",
    company: "Raethuis Accountants Heerenveen",
  },
  faq: [
    {
      question: "Welke originele ideeën zijn er voor een bedrijfsuitje op Vlieland?",
      answer:
        "Een actieve ochtend op het strand of het wad, een tocht over het water, een avond in de duinen of een groepsdiner op een bijzondere locatie. Het actuele aanbod van onze eilandpartners staat bij de [bouwstenen](/bouwstenen); wij combineren onderdelen op maat tot één programma.",
    },
    {
      question: "Wat is een goed bedrijfsuitje voor een klein team?",
      answer:
        "Onze programma's zijn gebouwd voor de hele organisatie of voor meerdaagse bijeenkomsten, van 20 tot 150 personen. Komt u met een kleiner team? Dan brengen wij uw aanvraag onder bij een van onze vaste eilandpartners.",
    },
    {
      question: "Welke actieve bedrijfsuitjes kunnen wij op Vlieland doen?",
      answer:
        "Een actieve ochtend op het strand of in de duinen, een fietstocht over het eiland of een tocht over het water, uit het aanbod van onze eilandpartners. Allemaal te combineren in één programma; zie de [bouwstenen](/bouwstenen).",
    },
    {
      question: "Hoe combineert u een actief bedrijfsuitje met ontspanning?",
      answer:
        "Plan een actieve ochtend, gevolgd door een lunch en een rustig middagprogramma, bijvoorbeeld een wandeling door de duinen of een vrij uur in het dorp.",
    },
  ],
  also: [
    { label: "Bedrijfsuitje Vlieland", to: "/bedrijfsuitje-vlieland" },
    { label: "Teambuilding Vlieland", to: "/teamuitje-vlieland" },
    { label: "Meerdaags bedrijfsuitje Vlieland", to: "/meerdaags-bedrijfsuitje-vlieland" },
    LOGIES_LINK,
  ],
};
