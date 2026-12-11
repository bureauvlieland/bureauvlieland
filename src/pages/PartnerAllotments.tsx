/**
 * Allotments in het partnerportaal (docs/plan-thematische-reizen.md, fase 2):
 * de kamers die Bureau Vlieland bij deze logiespartner vraagt voor een
 * evenement. Per verzoek één kaart; per kamertype en editie toezeggen,
 * aanpassen of weigeren; daarna de verkoopstand en, op de releasedatum, de
 * kamerlijst met namen, dieet en bijzonderheden.
 */
import { useMemo, useState } from "react";
import { BedDouble, Download, Loader2 } from "lucide-react";
import { PartnerLayout } from "@/components/partner-portal/PartnerLayout";
import { PartnerPage } from "@/components/partner-portal/PartnerPage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { EmptyState, Notice, OptionCard, Pill, PortalTabs, ResponsiveSheetContent, type PillTone, type PortalTab } from "@/components/system";
import { usePartnerAllotments, useBeantwoordAllotment, type PartnerAllotment, type PartnerVerzoek } from "@/hooks/usePartnerAllotments";
import { formatEuro } from "@/lib/formatEuro";
import { formatNL, FMT_DAY_SHORT, FMT_DAY_SHORT_YEAR } from "@/lib/dateFormat";
import { BEZETTING_LABEL, VERZORGING_LABEL, nachtenTussen } from "@/lib/evenementen/logies";
import type { Bezetting, Verzorging } from "@/lib/evenementen/types";
import { useToast } from "@/hooks/use-toast";

const STATUS: Record<string, { label: string; tone: PillTone }> = {
  uitgevraagd: { label: "Wacht op uw antwoord", tone: "warning" },
  toegezegd: { label: "Toegezegd", tone: "success" },
  aangepast: { label: "Toegezegd met aanpassing", tone: "success" },
  geweigerd: { label: "Geweigerd", tone: "neutral" },
  vrijgegeven: { label: "Vrijgegeven", tone: "neutral" },
  afgerekend: { label: "Afgerekend", tone: "neutral" },
};

type Tab = "open" | "lopend" | "afgerond";
const TABS: PortalTab[] = [{ key: "open", label: "Te beantwoorden" }, { key: "lopend", label: "In de verkoop" }, { key: "afgerond", label: "Afgerond" }];
const tabVan = (a: PartnerAllotment): Tab => (a.status === "uitgevraagd" ? "open" : a.status === "toegezegd" || a.status === "aangepast" ? "lopend" : "afgerond");

const datum = (d: string | null | undefined, jaar = true) => (d ? formatNL(new Date(`${d}T12:00:00`), jaar ? FMT_DAY_SHORT_YEAR : FMT_DAY_SHORT) : "");
const editieNaam = (a: PartnerAllotment) => a.edities?.naam || `${datum(a.edities?.begin_datum, false)}${a.edities && a.edities.eind_datum !== a.edities.begin_datum ? ` tot ${datum(a.edities.eind_datum)}` : ""}`;

const csv = (a: PartnerAllotment) => {
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rijen = [["Gast", "Namen", "Kamer", "Personen", "Kamers", "Aankomst", "Vertrek", "Dieet", "Bijzonderheden", "Bestelnummer"].map(esc).join(";")];
  for (const r of a.kamerlijst ?? []) rijen.push([r.koper_naam, r.namen, r.bezetting ? BEZETTING_LABEL[r.bezetting as Bezetting] : "", r.personen, r.kamers, r.aankomst, r.vertrek, r.dieet, r.opmerkingen, r.nummer].map(esc).join(";"));
  const blob = new Blob([`﻿${rijen.join("\r\n")}`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const el = document.createElement("a");
  el.href = url;
  el.download = `kamerlijst-${a.kamertype.toLowerCase().replace(/\s+/g, "-")}-${a.aankomst}.csv`;
  el.click();
  URL.revokeObjectURL(url);
};

const PartnerAllotmentsContent = () => {
  const { data, isLoading, error, isDemo } = usePartnerAllotments();
  const [tab, setTab] = useState<Tab>("open");
  const [antwoordOp, setAntwoordOp] = useState<PartnerAllotment | null>(null);
  const [lijstOpen, setLijstOpen] = useState<string | null>(null);

  const allotments = data?.allotments ?? [];
  const verzoeken = data?.verzoeken ?? [];
  const telling = useMemo(() => ({ open: allotments.filter((a) => tabVan(a) === "open").length, lopend: allotments.filter((a) => tabVan(a) === "lopend").length, afgerond: allotments.filter((a) => tabVan(a) === "afgerond").length }), [allotments]);
  const zichtbaar = allotments.filter((a) => tabVan(a) === tab);
  const perVerzoek = useMemo(() => {
    const m = new Map<string, PartnerAllotment[]>();
    for (const a of zichtbaar) m.set(a.verzoek_id ?? "los", [...(m.get(a.verzoek_id ?? "los") ?? []), a]);
    return m;
  }, [zichtbaar]);

  const nogOpen = telling.open;

  return (
    <PartnerPage
      title="Allotments"
      icon={<BedDouble />}
      description="Kamers die Bureau Vlieland bij u vasthoudt voor gasten van een evenement, tegen uw gewone kamerprijs. U zegt toe, past aan of weigert; op de releasedatum krijgt u de kamerlijst en gaan onverkochte kamers terug."
      status={nogOpen > 0 ? { label: `${nogOpen} te beantwoorden`, tone: "warning" } : null}
      loading={isLoading && !isDemo}
      error={error ? "De allotments konden niet geladen worden." : null}
    >
      {isDemo && <Notice tone="info">Op de referentiepagina staan geen allotments.</Notice>}
      <PortalTabs tabs={TABS.map((t) => ({ ...t, badge: telling[t.key as Tab] > 0 ? { label: String(telling[t.key as Tab]), tone: t.key === "open" ? "warning" : "neutral" } : null }))} current={tab} onChange={(key) => setTab(key as Tab)} label="Allotments" embedded />
      {zichtbaar.length === 0 ? (
        <EmptyState
          icon={<BedDouble />}
          title={tab === "open" ? "Niets te beantwoorden" : tab === "lopend" ? "Geen kamers in de verkoop" : "Nog niets afgerond"}
          description={tab === "open" ? "Nieuwe verzoeken van Bureau Vlieland verschijnen hier; u krijgt er ook een mail van." : tab === "lopend" ? "Toegezegde kamers staan hier met de verkoopstand." : "Vrijgegeven, geweigerde en afgerekende allotments komen hier."}
        />
      ) : (
        <div className="space-y-4">
          {[...perVerzoek.entries()].map(([verzoekId, rijen]) => {
            const v = verzoeken.find((x) => x.id === verzoekId) ?? null;
            return <VerzoekKaart key={verzoekId} verzoek={v} allotments={rijen} onAntwoord={setAntwoordOp} lijstOpen={lijstOpen} onLijst={(id) => setLijstOpen(lijstOpen === id ? null : id)} />;
          })}
        </div>
      )}
      {antwoordOp && <AntwoordSheet allotment={antwoordOp} onClose={() => setAntwoordOp(null)} />}
    </PartnerPage>
  );
};

function VerzoekKaart({ verzoek, allotments, onAntwoord, lijstOpen, onLijst }: { verzoek: PartnerVerzoek | null; allotments: PartnerAllotment[]; onAntwoord: (a: PartnerAllotment) => void; lijstOpen: string | null; onLijst: (id: string) => void }) {
  const titel = verzoek?.evenementen?.titel ?? allotments[0]?.edities?.evenementen?.titel ?? "Evenement";
  const bureauBericht = verzoek?.berichten?.find((b) => b.van === "bureau")?.tekst ?? verzoek?.bericht ?? null;
  return (
    <article className="rounded-lg border bg-card p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-base font-medium leading-snug">{titel}</h3>
          <p className="text-sm text-muted-foreground">{verzoek?.titel}{verzoek?.releasedatum ? ` · releasedatum ${datum(verzoek.releasedatum)}` : ""}{verzoek?.verzonden_at ? ` · gevraagd op ${formatNL(new Date(verzoek.verzonden_at), FMT_DAY_SHORT)}` : ""}</p>
        </div>
      </div>
      {bureauBericht && <p className="text-sm whitespace-pre-line rounded-md bg-muted/50 p-3">{bureauBericht}</p>}
      <ul className="divide-y rounded-md border">
        {allotments.map((a) => {
          const status = STATUS[a.status] ?? { label: a.status, tone: "neutral" as PillTone };
          const nachten = nachtenTussen(a.aankomst, a.vertrek);
          const vrij = Math.max(0, a.aantal - a.stand.verkocht - a.stand.gereserveerd);
          return (
            <li key={a.id} className="p-3 space-y-2">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 text-sm">
                  <div className="flex flex-wrap items-center gap-2"><span className="font-medium">{a.kamertype}</span><Pill tone={status.tone}>{status.label}</Pill></div>
                  <p className="text-muted-foreground">{editieNaam(a)} · {datum(a.aankomst, false)} tot {datum(a.vertrek)} ({nachten} {nachten === 1 ? "nacht" : "nachten"}) · {VERZORGING_LABEL[a.verzorging as Verzorging] ?? a.verzorging}</p>
                  <p className="text-muted-foreground">
                    {a.status === "uitgevraagd" ? `${a.aantal_gevraagd} kamers gevraagd` : `${a.aantal} kamers toegezegd`} · gastprijs {formatEuro(a.bijdrage_pp)} p.p. per nacht op een tweepersoonskamer{a.toeslag_eenpersoons > 0 ? `, alleen +${formatEuro(a.toeslag_eenpersoons)} per nacht` : ""}
                    {a.max_extra_nachten > 0 ? ` · tot ${a.max_extra_nachten} extra ${a.max_extra_nachten === 1 ? "nacht" : "nachten"}` : ""}
                  </p>
                  {(a.status === "toegezegd" || a.status === "aangepast" || a.status === "vrijgegeven") && (
                    <p className="mt-1"><strong>{a.stand.verkocht}</strong> van {a.aantal} kamers verkocht{a.stand.gereserveerd ? `, ${a.stand.gereserveerd} in afrekening` : ""}{a.status !== "vrijgegeven" ? `, ${vrij} vrij` : ""}.</p>
                  )}
                  {a.bericht_partner && <p className="text-muted-foreground">Uw bericht: {a.bericht_partner}</p>}
                </div>
                <div className="flex shrink-0 gap-2">
                  {a.status === "uitgevraagd" && <Button size="sm" onClick={() => onAntwoord(a)}>Beantwoorden</Button>}
                  {(a.status === "toegezegd" || a.status === "aangepast") && <Button size="sm" variant="outline" onClick={() => onAntwoord(a)}>Aanpassen</Button>}
                  {a.kamerlijstZichtbaar && a.kamerlijst && a.kamerlijst.length > 0 && <Button size="sm" variant="outline" onClick={() => onLijst(a.id)}>Kamerlijst</Button>}
                </div>
              </div>
              {!a.kamerlijstZichtbaar && a.stand.verkocht > 0 && <p className="text-xs text-muted-foreground">De kamerlijst met namen krijgt u op de releasedatum{a.releasedatum ? ` (${datum(a.releasedatum)})` : ""}; daarna sturen wij alleen wijzigingen.</p>}
              {lijstOpen === a.id && a.kamerlijst && (
                <div className="rounded-md bg-muted/40 p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs text-muted-foreground">{a.kamerlijst.reduce((s, r) => s + r.personen, 0)} personen in {a.kamerlijst.reduce((s, r) => s + r.kamers, 0)} kamers. Gasten die een kamer delen, deelt u in met een andere delende gast.</p>
                    <Button size="sm" variant="ghost" onClick={() => csv(a)}><Download className="h-3.5 w-3.5 mr-1" aria-hidden="true" />Csv</Button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead className="text-left text-muted-foreground"><tr><th className="py-1 pr-2">Gast</th><th className="py-1 pr-2">Kamer</th><th className="py-1 pr-2 text-right">Pers.</th><th className="py-1 pr-2">Verblijf</th><th className="py-1">Dieet en bijzonderheden</th></tr></thead>
                      <tbody>
                        {a.kamerlijst.map((r) => (
                          <tr key={`${r.bestelling_id}-${r.bezetting}`}>
                            <td className="py-1 pr-2">{r.koper_naam}{r.namen ? <span className="text-muted-foreground"> ({r.namen})</span> : ""}</td>
                            <td className="py-1 pr-2">{r.bezetting ? BEZETTING_LABEL[r.bezetting as Bezetting] : ""}</td>
                            <td className="py-1 pr-2 text-right">{r.personen}</td>
                            <td className="py-1 pr-2 whitespace-nowrap">{datum(r.aankomst, false)} tot {datum(r.vertrek, false)}</td>
                            <td className="py-1">{[r.dieet, r.opmerkingen].filter(Boolean).join(" · ")}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </article>
  );
}

function AntwoordSheet({ allotment: a, onClose }: { allotment: PartnerAllotment; onClose: () => void }) {
  const { toast } = useToast();
  const beantwoord = useBeantwoordAllotment();
  const [keuze, setKeuze] = useState<"toezeggen" | "aanpassen" | "weigeren">(a.status === "uitgevraagd" ? "toezeggen" : "aanpassen");
  const [aantal, setAantal] = useState(String(a.status === "uitgevraagd" ? a.aantal_gevraagd : a.aantal));
  const [prijs, setPrijs] = useState(String(a.bijdrage_pp).replace(".", ","));
  const [toeslag, setToeslag] = useState(String(a.toeslag_eenpersoons).replace(".", ","));
  const [bericht, setBericht] = useState("");
  const [fout, setFout] = useState<string | null>(null);
  const getal = (s: string) => Number(s.replace(",", "."));

  const verstuur = async () => {
    setFout(null);
    if (keuze === "aanpassen") {
      if (!Number.isInteger(getal(aantal)) || getal(aantal) < 0) return setFout("Vul een geldig aantal kamers in.");
      if (!Number.isFinite(getal(prijs)) || getal(prijs) < 0) return setFout("Vul een geldige prijs in.");
    }
    try {
      await beantwoord.mutateAsync({
        allotmentId: a.id,
        antwoord: keuze,
        aantal: keuze === "aanpassen" ? getal(aantal) : null,
        bijdragePp: keuze === "aanpassen" ? getal(prijs) : null,
        toeslagEenpersoons: keuze === "aanpassen" ? getal(toeslag || "0") : null,
        bericht: bericht.trim() || null,
      });
      toast({ title: keuze === "weigeren" ? "Geweigerd" : "Toegezegd", description: keuze === "weigeren" ? "Bureau Vlieland zoekt een ander hotel." : "De kamers staan nu in de kassa van Bureau Vlieland." });
      onClose();
    } catch (e) {
      setFout(e instanceof Error ? e.message : "Opslaan is niet gelukt.");
    }
  };

  const nachten = nachtenTussen(a.aankomst, a.vertrek);
  return (
    <Sheet open onOpenChange={(o) => !o && onClose()}>
      <ResponsiveSheetContent className="overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{a.kamertype}: {editieNaam(a)}</SheetTitle>
          <SheetDescription>{datum(a.aankomst, false)} tot {datum(a.vertrek)}, {nachten} {nachten === 1 ? "nacht" : "nachten"}, {(VERZORGING_LABEL[a.verzorging as Verzorging] ?? a.verzorging).toLowerCase()}. Gevraagd: {a.aantal_gevraagd} kamers voor {formatEuro(a.bijdrage_pp)} per persoon per nacht{a.toeslag_eenpersoons > 0 ? `, toeslag alleen ${formatEuro(a.toeslag_eenpersoons)} per nacht` : ""}.</SheetDescription>
        </SheetHeader>
        <div className="mt-6 space-y-4">
          <div className="grid gap-2">
            {a.status === "uitgevraagd" && <OptionCard selected={keuze === "toezeggen"} onSelect={() => setKeuze("toezeggen")} title="Toezeggen" description={`Alle ${a.aantal_gevraagd} kamers tegen de gevraagde prijs.`} />}
            <OptionCard selected={keuze === "aanpassen"} onSelect={() => setKeuze("aanpassen")} title={a.status === "uitgevraagd" ? "Aanpassen en toezeggen" : "Aantal of prijs aanpassen"} description="Minder kamers, of een andere prijs of toeslag." />
            <OptionCard selected={keuze === "weigeren"} onSelect={() => setKeuze("weigeren")} title="Weigeren" description="Geen kamers voor deze editie." />
          </div>
          {keuze === "aanpassen" && (
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5"><Label htmlFor="aantal">Kamers</Label><Input id="aantal" type="number" min={0} value={aantal} onChange={(e) => setAantal(e.target.value)} /></div>
              <div className="space-y-1.5"><Label htmlFor="prijs">P.p. per nacht</Label><Input id="prijs" inputMode="decimal" value={prijs} onChange={(e) => setPrijs(e.target.value)} /></div>
              <div className="space-y-1.5"><Label htmlFor="toeslag">Toeslag alleen</Label><Input id="toeslag" inputMode="decimal" value={toeslag} onChange={(e) => setToeslag(e.target.value)} /></div>
              <p className="col-span-3 text-xs text-muted-foreground">Prijzen inclusief btw, zoals de gast ze betaalt. Al verkochte kamers houden hun prijs.</p>
            </div>
          )}
          <div className="space-y-1.5"><Label htmlFor="bericht">Bericht aan Bureau Vlieland</Label><Textarea id="bericht" rows={3} value={bericht} onChange={(e) => setBericht(e.target.value)} placeholder="Bijvoorbeeld: alleen met ontbijt, of: tot de release houden wij er twee extra achter de hand." /></div>
          {fout && <Notice tone="danger">{fout}</Notice>}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>Annuleren</Button>
            <Button onClick={verstuur} disabled={beantwoord.isPending}>{beantwoord.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}Versturen</Button>
          </div>
        </div>
      </ResponsiveSheetContent>
    </Sheet>
  );
}

const PartnerAllotments = () => (
  <PartnerLayout>
    <PartnerAllotmentsContent />
  </PartnerLayout>
);

export default PartnerAllotments;
