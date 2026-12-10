import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Container, MediaCard, Pill, Section, SectionHeader } from "@/components/system";
import { usePublishedReferenceCases } from "@/hooks/usePublishedReferenceCases";
import { caseKind, caseMeta, type PublishedReferenceCase } from "@/lib/referenceCases";
import { transformImageUrl } from "@/lib/supabaseImage";

/**
 * De drie referenties die de koers van 2027 dragen (besluit Erwin, 9
 * december): grote groepen die wij eerder naar het eiland brachten. Alleen
 * referenties die de klant goedkeurde en die gepubliceerd zijn verschijnen;
 * de namen hieronder bepalen de volgorde, de rest vult aan tot drie.
 */
const VOOROP = ["kreeft", "lexence", "gymnasium"];

const rang = (c: PublishedReferenceCase) => {
  const naam = `${c.company} ${c.title}`.toLowerCase();
  const i = VOOROP.findIndex((n) => naam.includes(n));
  return i === -1 ? VOOROP.length : i;
};

/** Wat wij deden, in één regel uit de feiten of de dagen van het programma. */
const watWijDeden = (c: PublishedReferenceCase): string | undefined => {
  const feit = c.facts.find((f) => /programma|verzorgd|onderdelen/i.test(f.label))?.value;
  if (feit) return feit;
  const onderdelen = new Set<string>();
  for (const dag of c.program) for (const item of dag.items) if (item.category) onderdelen.add(item.category.toLowerCase());
  return onderdelen.size ? [...onderdelen].slice(0, 4).join(", ") : undefined;
};

export const ReferenceHighlights = ({ number }: { number: string }) => {
  const { data } = usePublishedReferenceCases();
  const cases = [...(data ?? [])].sort((a, b) => rang(a) - rang(b) || (b.group_size ?? 0) - (a.group_size ?? 0)).slice(0, 3);
  if (cases.length === 0) return null;

  return (
    <Section id="referenties">
      <Container size="wide">
        <SectionHeader
          eyebrow="Referenties"
          number={number}
          size="xl"
          title={
            <>
              Grote groepen die ons <span className="italic text-primary">voorgingen.</span>
            </>
          }
          intro="Programma's die wij eerder regelden voor groepen van 20 tot 150 personen, met de aantallen en wat wij voor hen deden. Elke referentie is door de klant zelf goedgekeurd."
        />
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {cases.map((c) => {
            const soort = caseKind(c);
            const foto = c.photos[0];
            return (
              <MediaCard
                key={c.id}
                image={foto ? transformImageUrl(foto.url, { width: 800, quality: 75 }) : null}
                alt={foto?.alt ?? ""}
                badge={soort ? <Pill tone="neutral" className="bg-card">{soort}</Pill> : undefined}
                meta={c.company || undefined}
                title={c.title}
                text={watWijDeden(c) ?? c.intro}
                footer={caseMeta(c)}
                to={`/referenties/${c.slug}`}
                linkLabel="Lees de referentie"
              />
            );
          })}
        </div>
        <div className="mt-8">
          <Link to="/referenties" className="inline-flex items-center gap-2 text-sm font-medium text-primary underline-offset-4 hover:underline">
            Alle referenties
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </Container>
    </Section>
  );
};
