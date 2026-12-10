/**
 * De evenementen met eigen kaartverkoop (docs/plan-thematische-reizen.md):
 * één kaart per gepubliceerd evenement met de eerstvolgende editie en de
 * status van de verkoop. Zonder evenementen in de verkoop toont de sectie
 * niets, zodat de statische agenda eronder gewoon blijft staan.
 */
import { Container, MediaCard, Pill, Section, type SectionTone } from "@/components/system";
import { SectionHeader } from "@/components/system";
import { useEditieStanden, useEvenementenPubliek } from "@/hooks/useEvenementenPubliek";
import { bepaalEditieStatus, EDITIE_STATUS_LABEL } from "@/lib/evenementen/editieStatus";
import { formatNL, FMT_DAY_LONG_YEAR } from "@/lib/dateFormat";
import type { PillTone } from "@/components/system";

export const STATUS_PILL_TONE: Record<string, PillTone> = {
  open: "success",
  laatste_plaatsen: "warning",
  vol: "neutral",
  gesloten: "neutral",
  afgelast: "neutral",
  concept: "neutral",
};

export const periodeTekst = (begin: string, eind: string): string => {
  const b = new Date(`${begin}T12:00:00`);
  const e = new Date(`${eind}T12:00:00`);
  if (begin === eind) return formatNL(b, FMT_DAY_LONG_YEAR);
  if (b.getMonth() === e.getMonth()) return `${b.getDate()} tot ${formatNL(e, "d MMMM yyyy")}`;
  return `${formatNL(b, "d MMMM")} tot ${formatNL(e, "d MMMM yyyy")}`;
};

export function EvenementenUitDatabase({ next }: { next: () => { number: string; tone: SectionTone } }) {
  const { data } = useEvenementenPubliek();
  const vandaag = new Date().toISOString().slice(0, 10);
  const lijst = (data ?? [])
    .map((e) => ({ ...e, volgende: e.edities.filter((d) => d.eind_datum >= vandaag && d.status !== "afgelast").sort((a, b) => a.begin_datum.localeCompare(b.begin_datum))[0] ?? null }))
    .filter((e) => e.volgende);
  const editieIds = lijst.map((e) => e.volgende!.id);
  const { data: standen } = useEditieStanden(editieIds);
  if (lijst.length === 0) return null;
  const { number, tone } = next();

  return (
    <Section tone={tone}>
      <Container size="wide">
        <SectionHeader eyebrow="Tickets" number={number} title="Boek uw plek" intro="Evenementen op Vlieland waarvoor u hier direct tickets bestelt. Betalen met iDEAL of per overschrijving; de boot boekt u zelf, vaak met korting." />
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {lijst.map((e) => {
            const d = e.volgende!;
            const pools = (standen?.pools ?? []).filter((p) => p.editieId === d.id).map((p) => p.pool);
            const stand = standen?.standen.get(d.id);
            const status = bepaalEditieStatus({ status: d.status, verkoopOpen: d.verkoop_open, verkoopSluit: d.verkoop_sluit, begin: d.begin_datum }, pools, stand ? [...stand.pools.values()] : [], new Date());
            return (
              <MediaCard
                key={e.id}
                to={`/evenementen/${e.slug}`}
                image={e.afbeelding_url}
                alt={e.titel}
                badge={<Pill tone={STATUS_PILL_TONE[status]}>{EDITIE_STATUS_LABEL[status]}</Pill>}
                title={e.titel}
                meta={periodeTekst(d.begin_datum, d.eind_datum)}
                text={e.korte_tekst}
                footer={e.organisator_slug !== "bureau-vlieland" ? `Door ${e.organisator_naam}` : undefined}
                linkLabel="Bekijk en bestel"
              />
            );
          })}
        </div>
      </Container>
    </Section>
  );
}
