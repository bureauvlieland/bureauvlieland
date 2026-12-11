/**
 * De bestelpagina van de gast: /mijn-bestelling/<token>. Toont de status,
 * de tickets met QR-code, de namen van de deelnemers (invulbaar), hoe te
 * betalen als dat nog moet, en de boot. Het token staat alleen in de mails;
 * daarom geen login en `noindex`.
 */
import { useCallback, useEffect, useState } from "react";
import { Helmet } from "react-helmet";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { BedDouble, Check, Copy, Ship, Ticket } from "lucide-react";
import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Container, LoadingState, Notice, PortalHead, Section, type PillTone } from "@/components/system";
import { supabase } from "@/integrations/supabase/client";
import { formatEuro } from "@/lib/formatEuro";
import { formatNL, FMT_DAY_LONG_YEAR_TIME } from "@/lib/dateFormat";
import { periodeTekst } from "@/components/evenementen/EvenementenUitDatabase";

interface PortaalView {
  nummer: string;
  status: string;
  koper: { naam: string; email: string };
  aantalPersonen: number;
  totaal: number;
  dieet: string | null;
  betaaldAt: string | null;
  betaaltermijnTot: string | null;
  evenement: { titel: string; slug: string; organisator: string | null; voorwaardenUrl: string | null } | null;
  editie: { naam: string | null; beginDatum: string; eindDatum: string; datumTekst: string } | null;
  regels: Array<{ soort: string; omschrijving: string; aantal: number; prijsPerStuk: number; bedrag: number }>;
  verblijf?: Array<{ omschrijving: string; personen: number; aankomst: string | null; vertrek: string | null }>;
  tickets: Array<{ id: string; code: string; naam: string | null; status: string; omschrijving: string }>;
  boot: { kop: string; tekst: string; code: string | null } | null;
  kanBetalen: boolean;
  overschrijving: { iban: string; begunstigde: string; bedrag: number; kenmerk: string; uiterlijk: string | null; epcPayload: string | null } | null;
  factuurnummer: string | null;
  laatsteBetaling: { status: string; aangemaakt_at: string } | null;
}

const STATUS: Record<string, { label: string; tone: PillTone }> = {
  gereserveerd: { label: "Wacht op betaling", tone: "warning" },
  wacht_op_betaling: { label: "Wacht op betaling", tone: "warning" },
  betaald: { label: "Betaald", tone: "success" },
  geannuleerd: { label: "Geannuleerd", tone: "neutral" },
  terugbetaald: { label: "Terugbetaald", tone: "neutral" },
  vervallen: { label: "Vervallen", tone: "neutral" },
};

const formatIban = (iban: string) => iban.replace(/\s+/g, "").replace(/(.{4})/g, "$1 ").trim();

const CopyRow = ({ label, value, copyValue }: { label: string; value: string; copyValue?: string }) => {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(copyValue ?? value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch { /* geen klembord */ }
  };
  return (
    <div className="flex items-center justify-between gap-3 py-2 border-b last:border-b-0">
      <div className="min-w-0"><div className="text-xs text-muted-foreground">{label}</div><div className="font-medium tabular-nums break-all">{value}</div></div>
      <Button variant="ghost" size="sm" onClick={copy} aria-label={`${label} kopiëren`}>{copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}</Button>
    </div>
  );
};

const MijnBestelling = () => {
  const { token } = useParams<{ token: string }>();
  const [params] = useSearchParams();
  const terug = params.get("betaling") === "terug";
  const nieuw = params.get("nieuw") === "1";
  const [view, setView] = useState<PortaalView | null>(null);
  const [state, setState] = useState<"loading" | "ok" | "notfound" | "error">("loading");
  const [namen, setNamen] = useState<Record<string, string>>({});
  const [dieet, setDieet] = useState("");
  const [opslaan, setOpslaan] = useState<"idle" | "bezig" | "klaar">("idle");
  const [betaalBezig, setBetaalBezig] = useState(false);
  const [fout, setFout] = useState<string | null>(null);

  const laad = useCallback(async () => {
    if (!token || !/^[0-9a-f]{32}$/i.test(token)) {
      setState("notfound");
      return null;
    }
    const { data, error } = await supabase.functions.invoke<PortaalView & { error?: string }>("bestelling-portaal", { body: { token, actie: "ophalen" } });
    if (error || !data || data.error) {
      setState(error?.message?.includes("404") ? "notfound" : "error");
      return null;
    }
    setView(data);
    setNamen(Object.fromEntries(data.tickets.map((t) => [t.id, t.naam ?? ""])));
    setDieet(data.dieet ?? "");
    setState("ok");
    return data;
  }, [token]);

  useEffect(() => { laad(); }, [laad]);

  // Terug van Mollie: de webhook kan een paar seconden achterlopen op de gast.
  const verwerken = terug && view && view.status !== "betaald" && view.laatsteBetaling && Date.now() - new Date(view.laatsteBetaling.aangemaakt_at).getTime() < 3 * 60_000 && !["canceled", "expired", "failed"].includes(view.laatsteBetaling.status);
  useEffect(() => {
    if (!verwerken) return;
    const t = setInterval(laad, 4000);
    const stop = setTimeout(() => clearInterval(t), 60_000);
    return () => { clearInterval(t); clearTimeout(stop); };
  }, [verwerken, laad]);

  const bewaarNamen = async () => {
    setOpslaan("bezig");
    const { data, error } = await supabase.functions.invoke<PortaalView & { error?: string }>("bestelling-portaal", { body: { token, actie: "namen", namen: Object.entries(namen).map(([ticketId, naam]) => ({ ticketId, naam })), dieet } });
    if (error || !data || data.error) {
      setOpslaan("idle");
      setFout("Opslaan is niet gelukt. Probeer het opnieuw.");
      return;
    }
    setView(data);
    setOpslaan("klaar");
    setTimeout(() => setOpslaan("idle"), 2000);
  };

  const betaal = async () => {
    setBetaalBezig(true);
    setFout(null);
    const { data, error } = await supabase.functions.invoke<{ checkoutUrl?: string; error?: string }>("bestelling-portaal", { body: { token, actie: "betalen" } });
    if (error || !data?.checkoutUrl) {
      setFout(data?.error ?? "Betalen is nu niet mogelijk. Probeer het later of maak het bedrag over.");
      setBetaalBezig(false);
      return;
    }
    window.location.assign(data.checkoutUrl);
  };

  const titel = view ? `Bestelling ${view.nummer}` : "Uw bestelling";
  const status = view ? STATUS[view.status] ?? { label: view.status, tone: "neutral" as PillTone } : null;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Helmet>
        <title>{titel} – Bureau Vlieland</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <Navigation />
      <main className="flex-1">
        <Section>
          <Container size="content" className="space-y-6">
            {state === "loading" && <LoadingState label="Bestelling ophalen…" />}
            {state === "notfound" && <Notice tone="warning" title="Bestelling niet gevonden">Deze link klopt niet of de bestelling bestaat niet meer. Gebruik de link uit uw mail of <Link to="/contact" className="underline">neem contact op</Link>.</Notice>}
            {state === "error" && <Notice tone="danger" title="Even geen verbinding">De bestelling kon niet worden opgehaald. Probeer het later opnieuw.</Notice>}
            {state === "ok" && view && status && (
              <>
                <PortalHead
                  eyebrow={view.evenement?.titel}
                  title={titel}
                  description={view.editie?.datumTekst}
                  facts={[{ label: `${view.aantalPersonen} ${view.aantalPersonen === 1 ? "persoon" : "personen"}` }, { label: formatEuro(view.totaal) }, ...(view.factuurnummer ? [{ label: `Factuur ${view.factuurnummer}` }] : [])]}
                  status={status}
                  icon={<Ticket />}
                />

                {verwerken && <Notice tone="info" title="Wij verwerken uw betaling">Dit duurt meestal een paar seconden. De pagina vernieuwt zichzelf; uw tickets komen ook per mail.</Notice>}
                {terug && !verwerken && view.status !== "betaald" && view.kanBetalen && <Notice tone="warning" title="De betaling is niet afgerond">Er is nog niet betaald. U kunt het hieronder opnieuw proberen of het bedrag overmaken; wij houden uw plaatsen vast tot {view.betaaltermijnTot ? formatNL(new Date(view.betaaltermijnTot), FMT_DAY_LONG_YEAR_TIME) : "de termijn verstrijkt"}.</Notice>}
                {nieuw && view.status === "betaald" && <Notice tone="success" title="Dank voor uw bestelling">Uw tickets staan hieronder en zijn ook per mail onderweg.</Notice>}
                {nieuw && view.status === "wacht_op_betaling" && !terug && <Notice tone="success" title="Uw bestelling is geplaatst">{params.get("mollie") === "mislukt" ? "De betaalpagina was even niet bereikbaar. " : ""}Maak het bedrag over met de gegevens hieronder, of betaal direct. Wij houden uw plaatsen vast tot {view.betaaltermijnTot ? formatNL(new Date(view.betaaltermijnTot), FMT_DAY_LONG_YEAR_TIME) : "de termijn verstrijkt"}.</Notice>}
                {view.status === "vervallen" && <Notice tone="warning" title="Deze bestelling is vervallen">Wij hebben geen betaling ontvangen; de plaatsen zijn weer vrijgegeven. {view.evenement && <Link className="underline" to={`/evenementen/${view.evenement.slug}`}>Opnieuw bestellen</Link>}.</Notice>}
                {(view.status === "geannuleerd" || view.status === "terugbetaald") && <Notice tone="info" title={view.status === "terugbetaald" ? "Deze bestelling is terugbetaald" : "Deze bestelling is geannuleerd"}>De tickets zijn niet meer geldig.</Notice>}
                {fout && <Notice tone="danger">{fout}</Notice>}

                {view.kanBetalen && view.overschrijving && (
                  <Card className="p-5 space-y-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div><h2 className="font-display text-display-md font-medium">Nog te betalen: {formatEuro(view.overschrijving.bedrag)}</h2>{view.overschrijving.uiterlijk && <p className="text-sm text-muted-foreground">Uiterlijk {formatNL(new Date(view.overschrijving.uiterlijk), FMT_DAY_LONG_YEAR_TIME)}</p>}</div>
                      <Button size="lg" onClick={betaal} disabled={betaalBezig}>{betaalBezig ? "Even geduld…" : "Direct betalen"}</Button>
                    </div>
                    <div className="grid gap-6 sm:grid-cols-[1fr_auto] items-start border-t pt-4">
                      <div>
                        <p className="text-sm text-muted-foreground mb-2">Of maak het bedrag over:</p>
                        <CopyRow label="IBAN" value={formatIban(view.overschrijving.iban)} copyValue={view.overschrijving.iban.replace(/\s+/g, "")} />
                        <CopyRow label="Op naam van" value={view.overschrijving.begunstigde} />
                        <CopyRow label="Omschrijving" value={view.overschrijving.kenmerk} />
                        <CopyRow label="Bedrag" value={formatEuro(view.overschrijving.bedrag)} copyValue={view.overschrijving.bedrag.toFixed(2).replace(".", ",")} />
                      </div>
                      {view.overschrijving.epcPayload && (
                        <div className="flex flex-col items-center gap-2">
                          <div className="rounded-md border overflow-hidden"><QRCodeSVG value={view.overschrijving.epcPayload} size={160} level="M" marginSize={3} bgColor="#ffffff" fgColor="#000000" aria-label="QR-code voor uw bank-app" /></div>
                          <p className="text-xs text-muted-foreground text-center max-w-[11rem]">Scan met uw bank-app.</p>
                        </div>
                      )}
                    </div>
                  </Card>
                )}

                {view.tickets.length > 0 && (
                  <Card className="p-5 space-y-4">
                    <div>
                      <h2 className="font-display text-display-md font-medium">Uw tickets</h2>
                      <p className="text-sm text-muted-foreground">Laat de code zien op uw telefoon of print deze pagina. Vul de naam van elke deelnemer in; dat helpt bij de ontvangst.</p>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      {view.tickets.map((t) => (
                        <div key={t.id} className={`flex gap-4 rounded-lg border border-border p-4 ${t.status !== "geldig" ? "opacity-50" : ""}`}>
                          <div className="rounded-md border overflow-hidden shrink-0"><QRCodeSVG value={t.code} size={96} level="M" marginSize={2} bgColor="#ffffff" fgColor="#000000" aria-label={`QR-code ticket ${t.code}`} /></div>
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-medium">{t.omschrijving}</div>
                            <div className="font-mono text-xs tracking-wider text-muted-foreground">{t.code}</div>
                            <Input className="mt-2" value={namen[t.id] ?? ""} onChange={(e) => setNamen({ ...namen, [t.id]: e.target.value })} placeholder="Naam deelnemer" aria-label={`Naam voor ticket ${t.code}`} disabled={t.status !== "geldig"} />
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                      <div className="flex-1"><label className="text-sm font-medium" htmlFor="dieet">Dieetwensen</label><Input id="dieet" value={dieet} onChange={(e) => setDieet(e.target.value)} className="mt-1" /></div>
                      <Button variant="outline" onClick={bewaarNamen} disabled={opslaan === "bezig"}>{opslaan === "klaar" ? "Opgeslagen" : "Namen opslaan"}</Button>
                    </div>
                  </Card>
                )}

                {view.verblijf && view.verblijf.length > 0 && (
                  <Card className="p-5">
                    <h2 className="font-display text-display-md font-medium flex items-center gap-2"><BedDouble className="h-5 w-5 text-primary" aria-hidden="true" />Uw verblijf</h2>
                    <ul className="mt-3 space-y-2 text-sm">
                      {view.verblijf.map((v, i) => (
                        <li key={i}>
                          <div className="font-medium">{v.omschrijving}</div>
                          <div className="text-muted-foreground">{v.personen} {v.personen === 1 ? "persoon" : "personen"}{v.aankomst && v.vertrek ? `, ${periodeTekst(v.aankomst, v.vertrek)}` : ""}</div>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-3 text-xs text-muted-foreground">{view.status === "betaald" ? "Het hotel krijgt uw naam en dieetwensen van ons; u hoeft niets te reserveren." : "Uw kamer is vastgelegd zodra de betaling binnen is."}</p>
                  </Card>
                )}

                {view.boot && (
                  <Card className="p-5">
                    <h2 className="font-display text-display-md font-medium flex items-center gap-2"><Ship className="h-5 w-5 text-primary" aria-hidden="true" />{view.boot.kop}</h2>
                    <p className="mt-2 text-muted-foreground">{view.boot.tekst}</p>
                    {view.boot.code && <p className="mt-3">Uw kortingscode: <span className="font-mono font-medium tracking-wider">{view.boot.code}</span></p>}
                  </Card>
                )}

                <Card className="p-5">
                  <h2 className="font-display text-display-md font-medium">Overzicht</h2>
                  <ul className="mt-3 space-y-1 text-sm">
                    {view.regels.map((r, i) => <li key={i} className="flex justify-between gap-4"><span>{r.omschrijving}{r.aantal > 1 && r.soort !== "korting" ? ` × ${r.aantal}` : ""}</span><span className="tabular-nums">{formatEuro(r.bedrag)}</span></li>)}
                  </ul>
                  <div className="mt-3 flex justify-between border-t pt-3 font-medium"><span>Totaal</span><span className="tabular-nums">{formatEuro(view.totaal)}</span></div>
                  <p className="mt-3 text-xs text-muted-foreground">Besteld door {view.koper.naam} ({view.koper.email}).{view.evenement?.organisator && view.evenement.organisator !== "Bureau Vlieland" ? ` De tickets koopt u van ${view.evenement.organisator}; Bureau Vlieland verzorgt de verkoop.` : ""} Vragen? Beantwoord de bevestigingsmail of <Link to="/contact" className="underline">neem contact op</Link>.</p>
                </Card>
              </>
            )}
          </Container>
        </Section>
      </main>
      <Footer />
    </div>
  );
};

export default MijnBestelling;
