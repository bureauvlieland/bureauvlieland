/**
 * De pagina van één evenement met eigen kaartverkoop: /evenementen/<slug>
 * (docs/plan-thematische-reizen.md, "Presentatie op de site"). Opbouw:
 * foto met kop en één knop, het verhaal, de edities met status, het
 * dagprogramma, wat inbegrepen is en wat niet, het gezicht, een citaat,
 * veelgestelde vragen en twee uitgangen: bestellen of met een groep komen.
 */
import { useMemo } from "react";
import { Helmet } from "react-helmet";
import { Link, useParams } from "react-router-dom";
import { ArrowRight, BedDouble, CalendarDays, Check, Ship, Users, X } from "lucide-react";
import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { FaqSection } from "@/components/FaqSection";
import { Button } from "@/components/ui/button";
import { Container, EmptyState, LoadingState, Notice, PageHero, PersonQuote, Pill, Section, SectionHeader } from "@/components/system";
import { Paragraphs } from "@/components/landing/sections";
import { sectionCounter } from "@/components/landing/sectionCounter";
import { socialImageMeta } from "@/lib/socialImage";
import { formatEuro } from "@/lib/formatEuro";
import { useEditieCatalogus, useEditieStanden, useEvenementPubliek, type EditiePubliek } from "@/hooks/useEvenementenPubliek";
import { bepaalEditieStatus, EDITIE_STATUS_LABEL } from "@/lib/evenementen/editieStatus";
import { begeleiderUitJson, faqUitJson, lijstUitJson, schemaUitJson, verhaalUitJson } from "@/lib/evenementen/inhoud";
import { bootTekst } from "@/lib/evenementen/boot";
import { prijsPerPersoon, VERZORGING_LABEL } from "@/lib/evenementen/logies";
import { periodeTekst, STATUS_PILL_TONE } from "@/components/evenementen/EvenementenUitDatabase";
import { formatNL } from "@/lib/dateFormat";

const BASE = "https://bureauvlieland.nl";

const Evenement = () => {
  const { slug } = useParams<{ slug: string }>();
  const { data: ev, isLoading } = useEvenementPubliek(slug);
  const vandaag = new Date().toISOString().slice(0, 10);
  const edities = useMemo(() => (ev?.edities ?? []).filter((d) => d.eind_datum >= vandaag), [ev, vandaag]);
  const { data: standen } = useEditieStanden(edities.map((d) => d.id));
  const eerste = edities.find((d) => d.status === "open") ?? edities[0] ?? null;
  const { data: catalogus } = useEditieCatalogus(eerste?.id);
  const next = sectionCounter();

  if (isLoading) return <Schil><LoadingState label="Evenement laden…" /></Schil>;
  if (!ev) {
    return (
      <Schil>
        <Helmet><title>Evenement niet gevonden | Bureau Vlieland</title><meta name="robots" content="noindex" /></Helmet>
        <Container size="content" className="py-16">
          <EmptyState title="Dit evenement is er niet (meer)" description="Kijk in de agenda welke evenementen er wel zijn." action={<Button asChild><Link to="/evenementen">Naar de agenda</Link></Button>} />
        </Container>
      </Schil>
    );
  }

  const statusVan = (d: EditiePubliek) => {
    const pools = (standen?.pools ?? []).filter((p) => p.editieId === d.id).map((p) => p.pool);
    const stand = standen?.standen.get(d.id);
    return bepaalEditieStatus({ status: d.status, verkoopOpen: d.verkoop_open, verkoopSluit: d.verkoop_sluit, begin: d.begin_datum }, pools, stand ? [...stand.pools.values()] : [], new Date());
  };
  const verhaal = verhaalUitJson(ev.verhaal);
  const inbegrepen = lijstUitJson(ev.inbegrepen);
  const nietInbegrepen = lijstUitJson(ev.niet_inbegrepen);
  const faq = faqUitJson(ev.faq).map((f) => ({ question: f.vraag, answer: f.antwoord }));
  const begeleider = begeleiderUitJson(ev.begeleider);
  const schema = eerste ? schemaUitJson(eerste.schema) : [];
  const laagstePrijs = catalogus?.ticketsoorten.length ? Math.min(...catalogus.ticketsoorten.map((t) => t.prijs)) : null;
  const url = `${BASE}/evenementen/${ev.slug}`;
  const bestelbaar = edities.some((d) => statusVan(d) === "open" || statusVan(d) === "laatste_plaatsen");
  const beschrijving = ev.korte_tekst ?? verhaal.intro.slice(0, 160);
  const boot = bootTekst({ doeksenCode: null, doeksenTekst: null });

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: ev.titel,
    description: beschrijving,
    url,
    image: ev.afbeelding_url ? [ev.afbeelding_url] : undefined,
    startDate: eerste?.begin_datum,
    endDate: eerste?.eind_datum,
    eventStatus: eerste?.status === "afgelast" ? "https://schema.org/EventCancelled" : "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: { "@type": "Place", name: "Vlieland", address: { "@type": "PostalAddress", addressLocality: "Vlieland", addressCountry: "NL" } },
    organizer: { "@type": "Organization", name: ev.organisator_naam },
    offers: catalogus?.ticketsoorten.map((t) => ({
      "@type": "Offer", name: t.naam, price: t.prijs.toFixed(2), priceCurrency: "EUR", url: `${url}/bestellen?editie=${eerste?.id}`,
      availability: bestelbaar ? "https://schema.org/InStock" : "https://schema.org/SoldOut", validFrom: t.verkoopOpen ?? undefined,
    })),
  };

  return (
    <Schil>
      <Helmet>
        <title>{ev.titel} | Bureau Vlieland</title>
        <meta name="description" content={beschrijving} />
        <link rel="canonical" href={url} />
        <meta property="og:title" content={ev.titel} />
        <meta property="og:description" content={beschrijving} />
        {ev.afbeelding_url ? <meta property="og:image" content={ev.afbeelding_url} /> : socialImageMeta("/og/evenementen.jpg")}
        <meta property="og:url" content={url} />
        <meta property="og:type" content="website" />
        <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      </Helmet>

      <PageHero
        image={ev.afbeelding_url ?? undefined}
        alt={ev.titel}
        eyebrow={ev.thema ?? "Evenement"}
        title={ev.titel}
        intro={eerste ? `${periodeTekst(eerste.begin_datum, eerste.eind_datum)}${laagstePrijs !== null ? ` · vanaf ${formatEuro(laagstePrijs)} per persoon` : ""}` : beschrijving}
        cta={bestelbaar && eerste ? { label: "Bestel tickets", to: "#tickets" } : undefined}
        secondary={{ label: "Met een groep komen", to: "/programma-op-maat" }}
      />

      {(verhaal.intro || verhaal.alineas.length > 0) && (() => {
        const { number, tone } = next();
        return (
          <Section tone={tone}>
            <Container size="content">
              <SectionHeader eyebrow="Het verhaal" number={number} title={verhaal.intro} />
              {verhaal.alineas.length > 0 && <Paragraphs items={verhaal.alineas} className="mt-8" />}
            </Container>
          </Section>
        );
      })()}

      {(() => {
        const { number, tone } = next();
        return (
          <Section tone={tone} className="scroll-mt-20" >
            <div id="tickets" />
            <Container size="content">
              <SectionHeader eyebrow="Data en tickets" number={number} title={edities.length > 1 ? "Kies uw editie" : "Datum en tickets"} intro="Wij houden uw plaatsen een kwartier vast tijdens het afrekenen. Betalen met iDEAL of per overschrijving." />
              {edities.length === 0 && <Notice tone="info" className="mt-8">Er is op dit moment geen editie in de verkoop. Houd deze pagina in de gaten.</Notice>}
              <div className="mt-8 space-y-4">
                {edities.map((d) => {
                  const status = statusVan(d);
                  const kan = status === "open" || status === "laatste_plaatsen";
                  return (
                    <div key={d.id} className="flex flex-col gap-4 rounded-lg border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-display-md font-medium text-foreground">{d.naam || periodeTekst(d.begin_datum, d.eind_datum)}</h3>
                          <Pill tone={STATUS_PILL_TONE[status]}>{EDITIE_STATUS_LABEL[status]}</Pill>
                        </div>
                        <p className="mt-1 text-sm text-muted-foreground flex items-center gap-1.5"><CalendarDays className="h-4 w-4" aria-hidden="true" />{periodeTekst(d.begin_datum, d.eind_datum)}</p>
                        {d.min_deelnemers > 0 && d.besluitdatum && <p className="mt-1 text-sm text-muted-foreground flex items-center gap-1.5"><Users className="h-4 w-4" aria-hidden="true" />Gaat door bij {d.min_deelnemers} deelnemers; uiterlijk {formatNL(new Date(`${d.besluitdatum}T12:00:00`), "d MMMM")} hoort u het.</p>}
                        {d.id === eerste?.id && catalogus && catalogus.ticketsoorten.length > 0 && (
                          <ul className="mt-3 space-y-1 text-sm">
                            {catalogus.ticketsoorten.map((t) => <li key={t.id} className="flex justify-between gap-4 max-w-md"><span>{t.naam}</span><span className="tabular-nums">{formatEuro(t.prijs)}</span></li>)}
                          </ul>
                        )}
                      </div>
                      <div className="shrink-0">
                        {kan ? (
                          <Button asChild size="lg"><Link to={`/evenementen/${ev.slug}/bestellen?editie=${d.id}`}>Bestel tickets<ArrowRight aria-hidden="true" /></Link></Button>
                        ) : (
                          <Button size="lg" variant="outline" disabled>{status === "vol" ? "Uitverkocht" : status === "afgelast" ? "Afgelast" : "Niet in de verkoop"}</Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </Container>
          </Section>
        );
      })()}

      {schema.length > 0 && (() => {
        const { number, tone } = next();
        return (
          <Section tone={tone}>
            <Container size="content">
              <SectionHeader eyebrow="Programma" number={number} title="Zo ziet het eruit" intro="Het programma kan tot kort voor de start nog wijzigen." />
              <div className="mt-8 space-y-8">
                {schema.map((dag) => (
                  <div key={dag.datum}>
                    <h3 className="font-display text-display-md font-medium text-foreground">{formatNL(new Date(`${dag.datum}T12:00:00`), "EEEE d MMMM")}</h3>
                    <ol className="mt-3 border-l border-border pl-5 space-y-3">
                      {dag.items.map((i, idx) => (
                        <li key={idx} className="relative">
                          <span className="absolute -left-[1.45rem] top-2 h-2 w-2 rounded-full bg-primary" aria-hidden="true" />
                          <div className="flex flex-wrap gap-x-3"><span className="w-14 shrink-0 tabular-nums text-sm text-muted-foreground">{i.tijd ?? ""}</span><span className="font-medium">{i.titel}</span></div>
                          {i.tekst && <p className="ml-[4.25rem] text-sm text-muted-foreground">{i.tekst}</p>}
                        </li>
                      ))}
                    </ol>
                  </div>
                ))}
              </div>
            </Container>
          </Section>
        );
      })()}

      {(inbegrepen.length > 0 || nietInbegrepen.length > 0) && (() => {
        const { number, tone } = next();
        return (
          <Section tone={tone}>
            <Container size="content">
              <SectionHeader eyebrow="Praktisch" number={number} title="Wat u krijgt" />
              <div className="mt-8 grid gap-8 md:grid-cols-2">
                <div>
                  <h3 className="font-medium text-foreground">Inbegrepen</h3>
                  <ul className="mt-3 space-y-2">{inbegrepen.map((i) => <li key={i} className="flex gap-2 text-muted-foreground"><Check className="h-5 w-5 shrink-0 text-success" aria-hidden="true" />{i}</li>)}</ul>
                </div>
                <div>
                  <h3 className="font-medium text-foreground">Niet inbegrepen</h3>
                  <ul className="mt-3 space-y-2">
                    {nietInbegrepen.map((i) => <li key={i} className="flex gap-2 text-muted-foreground"><X className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />{i}</li>)}
                    <li className="flex gap-2 text-muted-foreground"><Ship className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />{boot.tekst}</li>
                  </ul>
                </div>
              </div>
            </Container>
          </Section>
        );
      })()}

      {catalogus && catalogus.allotments.length > 0 && (() => {
        const { number, tone } = next();
        const hotels = [...new Map(catalogus.allotments.map((a) => [a.partnerId, a])).keys()].map((partnerId) => {
          const van = catalogus.allotments.filter((a) => a.partnerId === partnerId);
          const ruw = catalogus.ruw.allotments.find((a) => a.partner_id === partnerId);
          return { partnerId, naam: van[0].partnerNaam, ligging: ruw?.partner_ligging ?? ruw?.partner_plaats ?? null, afbeelding: ruw?.partner_afbeelding_url ?? null, vanaf: Math.min(...van.map((a) => prijsPerPersoon(a, "twee", 0))), verzorging: VERZORGING_LABEL[van[0].verzorging], kamertypes: van.map((a) => a.kamertype) };
        });
        return (
          <Section tone={tone}>
            <Container size="content">
              <SectionHeader eyebrow="Overnachten" number={number} title="Slapen bij een hotel op het eiland" intro="Bij het bestellen kiest u een hotel en kamertype. De kamers zijn voor u gereserveerd en u betaalt alles in één keer bij ons; de prijs is per persoon voor het hele verblijf." />
              <div className="mt-8 grid gap-4 sm:grid-cols-2">
                {hotels.map((h) => (
                  <div key={h.partnerId} className="overflow-hidden rounded-lg border border-border bg-card">
                    {h.afbeelding && <img src={h.afbeelding} alt={h.naam} className="aspect-[3/2] w-full object-cover" loading="lazy" />}
                    <div className="p-4">
                      <div className="flex items-center gap-2 font-medium"><BedDouble className="h-4 w-4 text-primary" aria-hidden="true" />{h.naam}</div>
                      {h.ligging && <p className="text-sm text-muted-foreground">{h.ligging}</p>}
                      <p className="mt-2 text-sm text-muted-foreground">{h.kamertypes.join(", ")} · {h.verzorging.toLowerCase()}</p>
                      <p className="mt-2 text-sm"><span className="font-medium tabular-nums">vanaf {formatEuro(h.vanaf)}</span> <span className="text-muted-foreground">per persoon</span></p>
                    </div>
                  </div>
                ))}
              </div>
            </Container>
          </Section>
        );
      })()}

      {(begeleider || verhaal.quote) && (() => {
        const { number, tone } = next();
        return (
          <Section tone={tone}>
            <Container size="content">
              {begeleider && (
                <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
                  {begeleider.foto_url && <img src={begeleider.foto_url} alt={begeleider.naam} className="h-28 w-28 shrink-0 rounded-full object-cover" loading="lazy" />}
                  <div>
                    <SectionHeader eyebrow="Het gezicht" number={number} title={begeleider.naam} intro={begeleider.rol} />
                    {begeleider.tekst && <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{begeleider.tekst}</p>}
                  </div>
                </div>
              )}
              {verhaal.quote && <PersonQuote text={verhaal.quote} author={begeleider?.naam ?? "Een gast"} className={begeleider ? "mt-12" : ""} />}
            </Container>
          </Section>
        );
      })()}

      {faq.length > 0 && <FaqSection schemaId={`evenement-${ev.slug}`} pageUrl={url} items={faq} />}

      <Section tone="dark">
        <Container size="content">
          <SectionHeader onDark eyebrow="Komen" title="Alleen, samen of met een hele groep" intro="Tickets bestelt u hierboven. Komt u met twintig of meer mensen en wilt u er logies, eten en een programma omheen? Dan regelt Bureau Vlieland dat." />
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            {bestelbaar && <Button asChild size="lg"><a href="#tickets">Bestel tickets<ArrowRight aria-hidden="true" /></a></Button>}
            <Button asChild size="lg" variant={bestelbaar ? "outline" : "default"}><Link to="/programma-op-maat">Met een groep komen</Link></Button>
          </div>
        </Container>
      </Section>
    </Schil>
  );
};

const Schil = ({ children }: { children: React.ReactNode }) => (
  <>
    <Navigation />
    <main id="main-content">{children}</main>
    <Footer />
  </>
);

export default Evenement;
