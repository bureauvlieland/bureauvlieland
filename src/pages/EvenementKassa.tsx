/**
 * De kassa van een evenement in drie of vier stappen (docs/plan-thematische-reizen.md,
 * "Kassa"): tickets en aantallen, verblijf (alleen als er hotelkamers zijn of
 * het ticket logies bevat), extra's en code, gegevens en betalen.
 * Rechts (of onder) loopt het bedrag mee; dezelfde berekening als de server
 * (`src/lib/evenementen`). Mollie is de eerste knop, overschrijven de tweede.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { Helmet } from "react-helmet";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { BedDouble, Minus, Plus, Tag } from "lucide-react";
import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Container, EmptyState, FormField, FunnelHead, LoadingState, Notice, OptionCard, Section, StepperBar, WizardFooter } from "@/components/system";
import { useScrollOnStepChange } from "@/hooks/useScrollOnStepChange";
import { supabase } from "@/integrations/supabase/client";
import { formatEuro } from "@/lib/formatEuro";
import { berekenBestelling } from "@/lib/evenementen/prijs";
import { verkoopbaar } from "@/lib/evenementen/capaciteit";
import { allotmentVrij, kamersNodig, nachtenTussen, prijsPerPersoon, VERBLIJF_TEKST, verblijfVerkoopbaar, VERDELING_TEKST, verdeelBezetting, VERZORGING_LABEL } from "@/lib/evenementen/logies";
import type { Allotment, Kortingscode, Optie, Ticketsoort, Verblijfwens } from "@/lib/evenementen/types";
import { useEditieCatalogus, useEvenementPubliek, optieUitView, ticketsoortUitView, type OptiePubliek, type TicketsoortPubliek } from "@/hooks/useEvenementenPubliek";
import { periodeTekst } from "@/components/evenementen/EvenementenUitDatabase";

const STAPPEN = [
  { key: "tickets", label: "Tickets" },
  { key: "verblijf", label: "Verblijf" },
  { key: "extras", label: "Extra's" },
  { key: "gegevens", label: "Gegevens en betalen" },
];

type Stap = "tickets" | "verblijf" | "extras" | "gegevens";

const LEEG_VERBLIJF = (allotmentId: string): Verblijfwens => ({ allotmentId, een: 0, delen: 0, extraNachtenVoor: 0, extraNachtenNa: 0 });

interface CodeAntwoord {
  ok: boolean;
  reden?: string;
  tekst?: string;
  code?: { id: string; code: string; soort: Kortingscode["soort"]; waarde: number | null; geldigVoorTicketsoorten: string[]; geldigVoorOpties: string[] };
  ticketsoorten?: TicketsoortPubliek[];
  opties?: OptiePubliek[];
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;

const REDEN_TEKST: Record<string, string> = { vol: "Uitverkocht", nog_niet_open: "Nog niet in de verkoop", gesloten: "Verkoop gesloten" };

const EvenementKassa = () => {
  const { slug } = useParams<{ slug: string }>();
  const [params] = useSearchParams();
  const editieId = params.get("editie") ?? undefined;
  const navigate = useNavigate();
  const { data: ev, isLoading } = useEvenementPubliek(slug);
  const editie = ev?.edities.find((d) => d.id === editieId) ?? null;
  const { data: catalogus, isLoading: catalogusLaadt } = useEditieCatalogus(editie?.id);

  const [stap, setStap] = useState<Stap>("tickets");
  const [aantallen, setAantallen] = useState<Record<string, number>>({});
  const [optieAantallen, setOptieAantallen] = useState<Record<string, number>>({});
  const [verblijf, setVerblijf] = useState<Verblijfwens | null>(null);
  const [codeInvoer, setCodeInvoer] = useState("");
  const [code, setCode] = useState<CodeAntwoord | null>(null);
  const [codeBezig, setCodeBezig] = useState(false);
  const [gegevens, setGegevens] = useState({ naam: "", email: "", telefoon: "", dieet: "", opmerkingen: "", bootAntwoord: "", akkoord: false });
  const [betaalwijze, setBetaalwijze] = useState<"mollie" | "overschrijving">("mollie");
  const [fout, setFout] = useState<string | null>(null);
  const [bezig, setBezig] = useState(false);
  const stepperRef = useRef<HTMLDivElement>(null);
  useScrollOnStepChange(stepperRef, stap);

  // Ticketsoorten en extra's die een code ontgrendelt, naast de openbare.
  const ticketsoorten: Ticketsoort[] = useMemo(() => {
    const basis = catalogus?.ticketsoorten ?? [];
    const extra = (code?.ticketsoorten ?? []).map((t) => ({ ...ticketsoortUitView(t), zichtbaarheid: "met_code" as const }));
    return [...basis, ...extra.filter((e) => !basis.some((b) => b.id === e.id))];
  }, [catalogus, code]);
  const opties: Optie[] = useMemo(() => {
    const basis = catalogus?.opties ?? [];
    const extra = (code?.opties ?? []).map((o) => ({ ...optieUitView(o), alleenMetCode: true }));
    return [...basis, ...extra.filter((e) => !basis.some((b) => b.id === e.id))];
  }, [catalogus, code]);
  const kortingscode: Kortingscode | null = code?.ok && code.code
    ? { ...code.code, maxGebruik: null, gebruikt: 0, geldigVan: null, geldigTot: null }
    : null;

  const allotments: Allotment[] = catalogus?.allotments ?? [];
  const vandaag = new Date().toISOString().slice(0, 10);
  // Logies hoort erbij als een gekozen ticket een arrangement is; de stap verschijnt zodra er hotelkamers zijn.
  const arrangement = ticketsoorten.some((t) => t.bevatLogies && (aantallen[t.id] ?? 0) > 0);
  const toontVerblijf = allotments.length > 0 || arrangement;
  const stappen = useMemo(() => STAPPEN.filter((s) => s.key !== "verblijf" || toontVerblijf), [toontVerblijf]);

  const personen = Object.values(aantallen).reduce((a, b) => a + b, 0);
  const gekozenAllotment = verblijf ? allotments.find((a) => a.id === verblijf.allotmentId) ?? null : null;
  const verdeling = verblijf ? verdeelBezetting(personen, verblijf.een, verblijf.delen) : null;
  const verblijfCheck = verblijf && gekozenAllotment && verdeling?.ok
    ? verblijfVerkoopbaar(gekozenAllotment, verblijf, kamersNodig(verdeling), { vandaag, stand: catalogus?.standen.allotments.get(gekozenAllotment.id) })
    : null;
  const verblijfFout = !verblijf ? null : !gekozenAllotment ? "Kies een hotel." : verdeling && verdeling.ok === false ? VERDELING_TEKST[verdeling.reden] : verblijfCheck && verblijfCheck.ok === false ? VERBLIJF_TEKST[verblijfCheck.reden] : null;

  const berekening = useMemo(() => {
    try {
      return berekenBestelling(
        {
          tickets: Object.entries(aantallen).map(([ticketsoortId, aantal]) => ({ ticketsoortId, aantal })),
          opties: Object.entries(optieAantallen).map(([optieId, aantal]) => ({ optieId, aantal })),
          verblijf: verblijf && !verblijfFout ? verblijf : undefined,
        },
        { ticketsoorten, opties, allotments },
        kortingscode,
      );
    } catch {
      return null;
    }
  }, [aantallen, optieAantallen, verblijf, verblijfFout, ticketsoorten, opties, allotments, kortingscode]);

  useEffect(() => {
    document.title = ev ? `Tickets bestellen: ${ev.titel} | Bureau Vlieland` : "Tickets bestellen | Bureau Vlieland";
  }, [ev]);

  const nu = new Date();
  const vrijVoor = (t: Ticketsoort) => {
    const pool = t.poolId ? catalogus?.pools.find((p) => p.id === t.poolId) ?? null : null;
    const v = verkoopbaar(t, Math.max(t.minPerBestelling, 1), { nu, pool, stand: t.poolId ? catalogus?.standen.pools.get(t.poolId) : undefined, soortBezet: catalogus?.standen.soorten.get(t.id) ?? 0, codeOntgrendelt: true });
    return v;
  };
  const maxVoor = (t: Ticketsoort) => {
    const v = vrijVoor(t);
    return v.ok ? Math.min(t.maxPerBestelling, v.vrij ?? t.maxPerBestelling) : 0;
  };
  const zetAantal = (t: Ticketsoort, n: number) => {
    const max = maxVoor(t);
    const waarde = Math.max(0, Math.min(max, n));
    setAantallen((a) => {
      const kopie = { ...a };
      if (waarde === 0) delete kopie[t.id];
      else kopie[t.id] = waarde < t.minPerBestelling ? t.minPerBestelling : waarde;
      return kopie;
    });
  };

  const controleerCode = async () => {
    if (!editie || !codeInvoer.trim()) return;
    setCodeBezig(true);
    try {
      const { data, error } = await supabase.functions.invoke<CodeAntwoord>("kortingscode-controleren", { body: { editieId: editie.id, code: codeInvoer } });
      if (error || !data) throw new Error(error?.message ?? "Geen antwoord");
      setCode(data);
    } catch {
      setCode({ ok: false, tekst: "De code kon niet gecontroleerd worden. Probeer het opnieuw." });
    } finally {
      setCodeBezig(false);
    }
  };

  const kiesHotel = (a: Allotment) => {
    setFout(null);
    setVerblijf((v) => (v?.allotmentId === a.id ? null : LEEG_VERBLIJF(a.id)));
  };
  const zetVerblijf = (patch: Partial<Verblijfwens>) => setVerblijf((v) => (v ? { ...v, ...patch } : v));

  const verder = () => {
    setFout(null);
    if (stap === "tickets") {
      if (!berekening || berekening.aantalPersonen === 0) return setFout("Kies minimaal één ticket.");
      setStap(toontVerblijf ? "verblijf" : "extras");
    } else if (stap === "verblijf") {
      if (arrangement && !verblijf) return setFout("Bij dit ticket hoort een overnachting. Kies een hotel.");
      if (verblijfFout) return setFout(verblijfFout);
      setStap("extras");
    } else if (stap === "extras") {
      setStap("gegevens");
    }
  };

  const plaats = async () => {
    setFout(null);
    if (gegevens.naam.trim().length < 2) return setFout("Vul uw naam in.");
    if (!EMAIL_RE.test(gegevens.email.trim())) return setFout("Vul een geldig e-mailadres in.");
    if (!gegevens.akkoord) return setFout("Ga akkoord met de voorwaarden om te bestellen.");
    if (!editie) return;
    if (verblijf && verblijfFout) return setFout(verblijfFout);
    setBezig(true);
    try {
      const { data, error } = await supabase.functions.invoke<{ error?: string; status?: string; checkoutUrl?: string | null; token?: string; mollieMislukt?: boolean }>("bestelling-plaatsen", {
        body: {
          editieId: editie.id,
          tickets: Object.entries(aantallen).map(([ticketsoortId, aantal]) => ({ ticketsoortId, aantal })),
          opties: Object.entries(optieAantallen).map(([optieId, aantal]) => ({ optieId, aantal })),
          verblijf: verblijf && !verblijfFout ? verblijf : null,
          code: kortingscode ? codeInvoer : null,
          koper: { naam: gegevens.naam.trim(), email: gegevens.email.trim(), telefoon: gegevens.telefoon.trim() || null },
          dieet: gegevens.dieet.trim() || null,
          opmerkingen: gegevens.opmerkingen.trim() || null,
          bootAntwoord: gegevens.bootAntwoord || null,
          akkoord: true,
          betaalwijze,
        },
      });
      if (error) {
        // De functie geeft bij 4xx een leesbare tekst terug in de body.
        let tekst = "Bestellen is niet gelukt. Probeer het opnieuw.";
        try {
          const ctx = (error as { context?: Response }).context;
          if (ctx && typeof ctx.json === "function") tekst = ((await ctx.json()) as { error?: string }).error ?? tekst;
        } catch { /* standaardtekst */ }
        setFout(tekst);
        return;
      }
      if (!data || data.error) return setFout(data?.error ?? "Bestellen is niet gelukt.");
      if (data.checkoutUrl) {
        window.location.assign(data.checkoutUrl);
        return;
      }
      navigate(`/mijn-bestelling/${data.token}?nieuw=1${data.mollieMislukt ? "&mollie=mislukt" : ""}`);
    } finally {
      setBezig(false);
    }
  };

  if (isLoading || (editie && catalogusLaadt)) return <Schil><LoadingState label="Kassa laden…" /></Schil>;
  if (!ev || !editie) {
    return (
      <Schil>
        <Container size="content" className="py-16">
          <EmptyState title="Deze editie is niet gevonden" description="Kies een editie op de pagina van het evenement." action={<Button asChild><Link to={slug ? `/evenementen/${slug}` : "/evenementen"}>Naar het evenement</Link></Button>} />
        </Container>
      </Schil>
    );
  }

  const samenvatting = berekening && berekening.regels.length > 0 && (
    <aside className="rounded-lg border border-border bg-card p-5 lg:sticky lg:top-24">
      <h2 className="font-display text-display-md font-medium">Uw bestelling</h2>
      <p className="text-sm text-muted-foreground">{ev.titel} · {periodeTekst(editie.begin_datum, editie.eind_datum)}</p>
      <ul className="mt-4 space-y-2 text-sm">
        {berekening.regels.map((r, i) => (
          <li key={i} className="flex justify-between gap-4"><span>{r.omschrijving}{r.aantal > 1 ? ` × ${r.aantal}` : ""}</span><span className="tabular-nums">{formatEuro(r.bedrag)}</span></li>
        ))}
      </ul>
      <div className="mt-4 flex justify-between border-t border-border pt-3 font-medium"><span>Totaal</span><span className="tabular-nums">{formatEuro(berekening.totaal)}</span></div>
      <p className="mt-1 text-xs text-muted-foreground">Inclusief btw. {berekening.aantalPersonen} {berekening.aantalPersonen === 1 ? "persoon" : "personen"}.</p>
    </aside>
  );

  return (
    <Schil>
      <Helmet><meta name="robots" content="noindex, follow" /></Helmet>
      <FunnelHead eyebrow={ev.titel} title="Tickets bestellen" intro={`${editie.naam ? `${editie.naam}, ` : ""}${periodeTekst(editie.begin_datum, editie.eind_datum)}. Wij houden uw plaatsen een kwartier vast tijdens het afrekenen.`} />
      <StepperBar ref={stepperRef} steps={stappen} current={stap} />
      <Section spacing="compact">
        <Container size="wide">
          <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
            <div>
              {stap === "tickets" && (
                <div className="space-y-4">
                  {ticketsoorten.length === 0 && <Notice tone="info">Er zijn nog geen tickets voor deze editie.</Notice>}
                  {ticketsoorten.map((t) => {
                    const v = vrijVoor(t);
                    const max = maxVoor(t);
                    const n = aantallen[t.id] ?? 0;
                    const ruw = catalogus?.ruw.ticketsoorten.find((x) => x.id === t.id) ?? code?.ticketsoorten?.find((x) => x.id === t.id);
                    return (
                      <div key={t.id} className={`flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between ${n > 0 ? "border-primary bg-accent-soft/40" : "border-border bg-card"}`}>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2"><span className="font-medium">{t.naam}</span>{t.zichtbaarheid === "met_code" && <span className="text-xs text-primary">Met uw code</span>}</div>
                          {ruw?.omschrijving && <p className="text-sm text-muted-foreground">{ruw.omschrijving}</p>}
                          <p className="mt-1 text-sm">
                            <span className="font-medium tabular-nums">{formatEuro(t.prijs)}</span> <span className="text-muted-foreground">per persoon</span>
                            {v.ok === false && <span className="ml-2 text-muted-foreground">{REDEN_TEKST[v.reden] ?? ""}</span>}
                            {v.ok && v.vrij !== null && v.vrij <= 5 && <span className="ml-2 text-warning-ink">Nog {v.vrij} {v.vrij === 1 ? "plaats" : "plaatsen"}</span>}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 self-start sm:self-center" role="group" aria-label={`Aantal ${t.naam}`}>
                          <Button type="button" variant="outline" size="icon" aria-label="Minder" disabled={n === 0} onClick={() => zetAantal(t, n <= t.minPerBestelling ? 0 : n - 1)}><Minus className="h-4 w-4" /></Button>
                          <span className="w-8 text-center tabular-nums" aria-live="polite">{n}</span>
                          <Button type="button" variant="outline" size="icon" aria-label="Meer" disabled={!v.ok || n >= max} onClick={() => zetAantal(t, n === 0 ? t.minPerBestelling : n + 1)}><Plus className="h-4 w-4" /></Button>
                        </div>
                      </div>
                    );
                  })}
                  {fout && <Notice tone="danger">{fout}</Notice>}
                  <WizardFooter nextLabel={toontVerblijf ? "Volgende: verblijf" : "Volgende: extra's"} onNext={verder} nextDisabled={!berekening || berekening.aantalPersonen === 0} />
                </div>
              )}

              {stap === "verblijf" && (
                <div className="space-y-6">
                  <div>
                    <h2 className="font-display text-display-md font-medium">Waar wilt u slapen?</h2>
                    <p className="text-sm text-muted-foreground">{arrangement ? "Bij uw ticket hoort een overnachting. " : "Een kamer is niet verplicht. "}De prijs is per persoon voor het hele verblijf, op een tweepersoonskamer. Wie alleen wil slapen betaalt een toeslag; wie een kamer wil delen met een andere gast betaalt geen toeslag.</p>
                  </div>
                  {allotments.length === 0 && <Notice tone="info">Er zijn op dit moment geen hotelkamers via ons te boeken. Neem contact met ons op als u toch wilt overnachten.</Notice>}
                  <div className="space-y-3" role="radiogroup" aria-label="Hotel en kamertype">
                    {allotments.map((a) => {
                      const ruw = catalogus?.ruw.allotments.find((x) => x.id === a.id);
                      const vrij = allotmentVrij(a, catalogus?.standen.allotments.get(a.id));
                      const beschikbaar = vrij > 0 && !(a.releasedatum && a.releasedatum < vandaag);
                      const gekozen = verblijf?.allotmentId === a.id;
                      const nachten = nachtenTussen(a.aankomst, a.vertrek);
                      return (
                        <button key={a.id} type="button" role="radio" aria-checked={gekozen} disabled={!beschikbaar} onClick={() => kiesHotel(a)}
                          className={`flex w-full flex-col gap-3 rounded-lg border p-4 text-left transition-colors sm:flex-row sm:items-center sm:justify-between ${gekozen ? "border-primary bg-accent-soft/40" : "border-border bg-card"} ${beschikbaar ? "hover:border-primary/60" : "opacity-60"}`}>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2"><BedDouble className="h-4 w-4 text-primary" aria-hidden="true" /><span className="font-medium">{a.partnerNaam}</span><span className="text-muted-foreground">{a.kamertype}</span></div>
                            {ruw?.kamertype_omschrijving && <p className="mt-1 text-sm text-muted-foreground">{ruw.kamertype_omschrijving}</p>}
                            <p className="mt-1 text-sm text-muted-foreground">{nachten} {nachten === 1 ? "nacht" : "nachten"}, {periodeTekst(a.aankomst, a.vertrek)} · {VERZORGING_LABEL[a.verzorging].toLowerCase()}{ruw?.partner_ligging ? ` · ${ruw.partner_ligging}` : ""}</p>
                            <p className="mt-1 text-sm">
                              <span className="font-medium tabular-nums">{formatEuro(prijsPerPersoon(a, "twee", 0))}</span> <span className="text-muted-foreground">per persoon</span>
                              {a.toeslagEenpersoons > 0 && <span className="text-muted-foreground">, alleen op een kamer {formatEuro(prijsPerPersoon(a, "een", 0))}</span>}
                              {!beschikbaar && <span className="ml-2 text-muted-foreground">Vol</span>}
                              {beschikbaar && vrij <= 3 && <span className="ml-2 text-warning-ink">Nog {vrij} {vrij === 1 ? "kamer" : "kamers"}</span>}
                            </p>
                          </div>
                          <span className={`shrink-0 text-sm font-medium ${gekozen ? "text-primary" : "text-muted-foreground"}`}>{gekozen ? "Gekozen" : beschikbaar ? "Kiezen" : ""}</span>
                        </button>
                      );
                    })}
                  </div>

                  {verblijf && gekozenAllotment && (
                    <div className="space-y-4 rounded-lg border border-border bg-card p-4">
                      <h3 className="font-medium">Hoe wilt u de {personen === 1 ? "kamer" : "kamers"} verdelen?</h3>
                      <p className="text-sm text-muted-foreground">{personen} {personen === 1 ? "persoon" : "personen"}. Wie u hieronder niet apart zet, slaapt met z'n tweeën op een kamer.</p>
                      <Teller label="Alleen op een kamer" help={`Met toeslag van ${formatEuro(gekozenAllotment.toeslagEenpersoons)} per nacht`} waarde={verblijf.een} max={personen - verblijf.delen} onChange={(n) => zetVerblijf({ een: n })} />
                      <Teller label="Kamer delen met een andere gast" help="Zonder toeslag; wij zoeken een kamergenoot van hetzelfde gezelschap of een andere gast" waarde={verblijf.delen} max={personen - verblijf.een} onChange={(n) => zetVerblijf({ delen: n })} />
                      {gekozenAllotment.maxExtraNachten > 0 && (
                        <>
                          <Teller label="Extra nachten ervoor" help={`${formatEuro(gekozenAllotment.verlengingPrijsPerNacht ?? gekozenAllotment.bijdragePp)} per persoon per nacht`} waarde={verblijf.extraNachtenVoor} max={gekozenAllotment.maxExtraNachten - verblijf.extraNachtenNa} onChange={(n) => zetVerblijf({ extraNachtenVoor: n })} />
                          <Teller label="Extra nachten erna" help={`Maximaal ${gekozenAllotment.maxExtraNachten} extra ${gekozenAllotment.maxExtraNachten === 1 ? "nacht" : "nachten"} in totaal`} waarde={verblijf.extraNachtenNa} max={gekozenAllotment.maxExtraNachten - verblijf.extraNachtenVoor} onChange={(n) => zetVerblijf({ extraNachtenNa: n })} />
                        </>
                      )}
                      {verdeling?.ok && <p className="text-sm text-muted-foreground">{kamersNodig(verdeling)} {kamersNodig(verdeling) === 1 ? "kamer" : "kamers"}: {[verdeling.twee > 0 && `${verdeling.twee} tweepersoons`, verdeling.een > 0 && `${verdeling.een} eenpersoons`, verdeling.delen > 0 && `${verdeling.delen} ${verdeling.delen === 1 ? "persoon deelt" : "personen delen"}`].filter(Boolean).join(", ")}.</p>}
                      {verblijfFout && <Notice tone="warning">{verblijfFout}</Notice>}
                      {!arrangement && <Button type="button" variant="ghost" size="sm" onClick={() => setVerblijf(null)}>Toch geen kamer</Button>}
                    </div>
                  )}
                  {fout && <Notice tone="danger">{fout}</Notice>}
                  <WizardFooter onBack={() => setStap("tickets")} nextLabel="Volgende: extra's" onNext={verder} />
                </div>
              )}

              {stap === "extras" && (
                <div className="space-y-6">
                  {opties.length > 0 ? (
                    <div className="space-y-3">
                      <h2 className="font-display text-display-md font-medium">Wilt u er iets bij?</h2>
                      {opties.map((o) => {
                        const n = optieAantallen[o.id] ?? 0;
                        const ruw = catalogus?.ruw.opties.find((x) => x.id === o.id) ?? code?.opties?.find((x) => x.id === o.id);
                        const gratis = kortingscode?.soort === "optie_gratis" && (kortingscode.geldigVoorOpties.length === 0 || kortingscode.geldigVoorOpties.includes(o.id));
                        const perPersoon = o.per === "persoon";
                        const max = perPersoon ? (berekening?.aantalPersonen ?? 0) : 1;
                        return (
                          <div key={o.id} className={`flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between ${n > 0 ? "border-primary bg-accent-soft/40" : "border-border bg-card"}`}>
                            <div>
                              <div className="font-medium">{o.naam}</div>
                              {ruw?.omschrijving && <p className="text-sm text-muted-foreground">{ruw.omschrijving}</p>}
                              <p className="mt-1 text-sm"><span className="font-medium tabular-nums">{gratis ? "Gratis met uw code" : formatEuro(o.prijs)}</span> <span className="text-muted-foreground">{perPersoon ? "per persoon" : "per bestelling"}</span></p>
                            </div>
                            {perPersoon ? (
                              <div className="flex items-center gap-2 self-start sm:self-center" role="group" aria-label={`Aantal ${o.naam}`}>
                                <Button type="button" variant="outline" size="icon" aria-label="Minder" disabled={n === 0} onClick={() => setOptieAantallen((a) => ({ ...a, [o.id]: Math.max(0, n - 1) }))}><Minus className="h-4 w-4" /></Button>
                                <span className="w-8 text-center tabular-nums">{n}</span>
                                <Button type="button" variant="outline" size="icon" aria-label="Meer" disabled={n >= max} onClick={() => setOptieAantallen((a) => ({ ...a, [o.id]: Math.min(max, n + 1) }))}><Plus className="h-4 w-4" /></Button>
                              </div>
                            ) : (
                              <Button type="button" variant={n > 0 ? "default" : "outline"} onClick={() => setOptieAantallen((a) => ({ ...a, [o.id]: n > 0 ? 0 : 1 }))}>{n > 0 ? "Toegevoegd" : "Toevoegen"}</Button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-muted-foreground">Voor deze editie zijn er geen extra's.</p>
                  )}
                  <div className="rounded-lg border border-border bg-card p-4">
                    <h2 className="font-medium flex items-center gap-2"><Tag className="h-4 w-4 text-primary" aria-hidden="true" />Heeft u een code?</h2>
                    <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                      <Input value={codeInvoer} onChange={(e) => { setCodeInvoer(e.target.value); if (code) setCode(null); }} placeholder="Kortingscode of toegangscode" aria-label="Code" className="sm:max-w-xs" />
                      <Button type="button" variant="outline" onClick={controleerCode} disabled={codeBezig || !codeInvoer.trim()}>Toepassen</Button>
                    </div>
                    {code && (code.ok
                      ? <Notice tone="success" className="mt-3">Code {code.code?.code} toegepast{code.code?.soort === "ticketsoort_zichtbaar" ? ". Ga terug naar de tickets om uw ticket te kiezen." : "."}</Notice>
                      : <Notice tone="warning" className="mt-3">{code.tekst}</Notice>)}
                  </div>
                  <WizardFooter onBack={() => setStap(toontVerblijf ? "verblijf" : "tickets")} nextLabel="Volgende: gegevens en betalen" onNext={verder} />
                </div>
              )}

              {stap === "gegevens" && (
                <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); plaats(); }}>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormField label="Uw naam" htmlFor="naam" required><Input value={gegevens.naam} onChange={(e) => setGegevens({ ...gegevens, naam: e.target.value })} autoComplete="name" /></FormField>
                    <FormField label="E-mailadres" htmlFor="email" required help="Hier sturen wij de tickets naartoe."><Input type="email" value={gegevens.email} onChange={(e) => setGegevens({ ...gegevens, email: e.target.value })} autoComplete="email" /></FormField>
                    <FormField label="Telefoon" htmlFor="telefoon" help="Voor als er iets verandert op de dag zelf."><Input type="tel" value={gegevens.telefoon} onChange={(e) => setGegevens({ ...gegevens, telefoon: e.target.value })} autoComplete="tel" /></FormField>
                    <FormField label="Dieetwensen" htmlFor="dieet"><Input value={gegevens.dieet} onChange={(e) => setGegevens({ ...gegevens, dieet: e.target.value })} placeholder="Bijvoorbeeld vegetarisch, geen noten" /></FormField>
                  </div>
                  {editie.vraag_boot && (
                    <fieldset>
                      <legend className="text-sm font-medium">Heeft u de boot al geboekt?</legend>
                      <p className="text-sm text-muted-foreground">De overtocht zit niet bij de prijs; na betaling krijgt u een kortingscode van Rederij Doeksen als die er is.</p>
                      <div className="mt-2 grid gap-2 sm:grid-cols-3">
                        {[["ja", "Ja, al geboekt"], ["nee", "Nee, nog niet"], ["nvt", "Ik woon op het eiland"]].map(([v, l]) => (
                          <OptionCard key={v} selected={gegevens.bootAntwoord === v} onSelect={() => setGegevens({ ...gegevens, bootAntwoord: v })} title={l} />
                        ))}
                      </div>
                    </fieldset>
                  )}
                  <FormField label="Opmerkingen" htmlFor="opmerkingen"><Textarea rows={3} value={gegevens.opmerkingen} onChange={(e) => setGegevens({ ...gegevens, opmerkingen: e.target.value })} /></FormField>

                  <fieldset>
                    <legend className="text-sm font-medium">Hoe wilt u betalen?</legend>
                    <div className="mt-2 grid gap-2 sm:grid-cols-2">
                      <OptionCard selected={betaalwijze === "mollie"} onSelect={() => setBetaalwijze("mollie")} title="Direct betalen" description="iDEAL, kaart of Bancontact. Uw tickets komen meteen." />
                      <OptionCard selected={betaalwijze === "overschrijving"} onSelect={() => setBetaalwijze("overschrijving")} title="Overmaken" description="U krijgt de bankgegevens per mail; wij houden uw plaatsen twee dagen vast." />
                    </div>
                  </fieldset>

                  <label className="flex items-start gap-3 text-sm">
                    <Checkbox checked={gegevens.akkoord} onCheckedChange={(c) => setGegevens({ ...gegevens, akkoord: !!c })} className="mt-0.5" />
                    <span>
                      Ik ga akkoord met de voorwaarden van {ev.organisator_naam}
                      {ev.organisator_slug !== "bureau-vlieland" && " en"} <a href="/algemene-voorwaarden" className="underline" target="_blank" rel="noreferrer">de voorwaarden van Bureau Vlieland</a>.
                      {ev.organisator_slug !== "bureau-vlieland" && ` De tickets koopt u van ${ev.organisator_naam}; Bureau Vlieland verzorgt de verkoop.`}
                    </span>
                  </label>
                  {fout && <Notice tone="danger">{fout}</Notice>}
                  <WizardFooter onBack={() => setStap("extras")} nextType="submit" nextLabel={betaalwijze === "mollie" ? "Naar betalen" : "Bestelling plaatsen"} nextLoading={bezig} nextLoadingLabel="Even geduld…" note={betaalwijze === "mollie" ? "U gaat naar de beveiligde betaalpagina van Mollie." : "U ontvangt direct een mail met de bankgegevens."} />
                </form>
              )}
            </div>
            <div>{samenvatting}</div>
          </div>
        </Container>
      </Section>
    </Schil>
  );
};

const Teller = ({ label, help, waarde, max, onChange }: { label: string; help?: string; waarde: number; max: number; onChange: (n: number) => void }) => (
  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
    <div><div className="text-sm font-medium">{label}</div>{help && <p className="text-xs text-muted-foreground">{help}</p>}</div>
    <div className="flex items-center gap-2" role="group" aria-label={label}>
      <Button type="button" variant="outline" size="icon" aria-label="Minder" disabled={waarde === 0} onClick={() => onChange(Math.max(0, waarde - 1))}><Minus className="h-4 w-4" /></Button>
      <span className="w-8 text-center tabular-nums" aria-live="polite">{waarde}</span>
      <Button type="button" variant="outline" size="icon" aria-label="Meer" disabled={waarde >= max} onClick={() => onChange(Math.min(max, waarde + 1))}><Plus className="h-4 w-4" /></Button>
    </div>
  </div>
);

const Schil = ({ children }: { children: React.ReactNode }) => (
  <>
    <Navigation />
    <main id="main-content">{children}</main>
    <Footer />
  </>
);

export default EvenementKassa;
