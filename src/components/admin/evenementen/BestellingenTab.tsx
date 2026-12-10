/**
 * Bestellingen van een evenement: lijst met status, acties per bestelling
 * (betaling gezien, herinneren, annuleren, terugbetalen) en de export van
 * de deelnemerslijst.
 */
import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Download } from "lucide-react";
import { formatEuro } from "@/lib/formatEuro";
import { formatNL, FMT_DAY_SHORT_YEAR_TIME } from "@/lib/dateFormat";
import { deelnemersCsv, downloadTekst, useBestellingActie, useBestellingen, type BestellingMetRegels } from "@/hooks/useEvenementen";

export const BESTELLING_STATUS_LABEL: Record<string, string> = {
  gereserveerd: "Vastgehouden",
  wacht_op_betaling: "Wacht op betaling",
  betaald: "Betaald",
  geannuleerd: "Geannuleerd",
  terugbetaald: "Terugbetaald",
  vervallen: "Vervallen",
};

const kleur = (s: string) => (s === "betaald" ? "default" : s === "wacht_op_betaling" || s === "gereserveerd" ? "outline" : "secondary");

export function BestellingenTab({ evenementId, slug }: { evenementId: string; slug: string }) {
  const { data, isLoading } = useBestellingen(evenementId);
  const actie = useBestellingActie(evenementId);
  const [filter, setFilter] = useState<string>("alle");
  const [zoek, setZoek] = useState("");
  const [open, setOpen] = useState<string | null>(null);

  const lijst = useMemo(() => {
    let l = data ?? [];
    if (filter !== "alle") l = l.filter((b) => b.status === filter);
    const q = zoek.trim().toLowerCase();
    if (q) l = l.filter((b) => (b.nummer ?? "").toLowerCase().includes(q) || b.koper_naam.toLowerCase().includes(q) || b.koper_email.toLowerCase().includes(q));
    return l;
  }, [data, filter, zoek]);

  const totalen = useMemo(() => {
    const betaald = (data ?? []).filter((b) => b.status === "betaald");
    return { aantal: betaald.length, personen: betaald.reduce((s, b) => s + b.aantal_personen, 0), omzet: betaald.reduce((s, b) => s + Number(b.totaal), 0) };
  }, [data]);

  const exporteer = () => downloadTekst(`deelnemers-${slug}.csv`, deelnemersCsv(data ?? []));

  const doe = (b: BestellingMetRegels, a: "betaling_ontvangen" | "annuleren" | "terugbetalen" | "herinneren") => {
    if (a === "betaling_ontvangen") {
      const kenmerk = window.prompt(`Betaling van ${formatEuro(Number(b.totaal))} gezien op de bank? Eventueel kenmerk of datum:`, "");
      if (kenmerk === null) return;
      actie.mutate({ bestellingId: b.id, actie: a, kenmerk });
    } else if (a === "annuleren") {
      const reden = window.prompt("Reden van annulering (komt in de mail aan de gast):", "");
      if (reden === null) return;
      actie.mutate({ bestellingId: b.id, actie: a, reden });
    } else if (a === "terugbetalen") {
      const bedrag = window.prompt(`Bedrag om terug te betalen (maximaal ${Number(b.totaal).toFixed(2)}):`, Number(b.totaal).toFixed(2));
      if (bedrag === null) return;
      const n = Number(bedrag.replace(",", "."));
      if (!Number.isFinite(n) || n <= 0) return;
      const reden = window.prompt("Reden (voor de gast en de administratie):", "") ?? "";
      actie.mutate({ bestellingId: b.id, actie: a, bedrag: n, reden });
    } else {
      actie.mutate({ bestellingId: b.id, actie: a });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="text-sm text-muted-foreground">
          <strong className="text-foreground">{totalen.aantal}</strong> betaalde bestellingen · <strong className="text-foreground">{totalen.personen}</strong> personen · <strong className="text-foreground">{formatEuro(totalen.omzet)}</strong>
        </div>
        <div className="flex-1" />
        <Input placeholder="Zoek op nummer, naam of e-mail" value={zoek} onChange={(e) => setZoek(e.target.value)} className="w-64" />
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="alle">Alle statussen</SelectItem>
            {Object.entries(BESTELLING_STATUS_LABEL).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
          </SelectContent>
        </Select>
        <Button variant="outline" onClick={exporteer} disabled={!data?.length}><Download className="h-4 w-4 mr-1" /> Deelnemerslijst</Button>
      </div>

      <Card>
        {isLoading ? <div className="p-4 space-y-2">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-10 w-full" />)}</div> : lijst.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">Geen bestellingen.</div>
        ) : (
          <div className="divide-y">
            {lijst.map((b) => (
              <div key={b.id} className="px-4 py-3">
                <button type="button" className="w-full grid grid-cols-12 gap-2 items-center text-left text-sm" onClick={() => setOpen(open === b.id ? null : b.id)}>
                  <div className="col-span-2 font-mono text-xs">{b.nummer}</div>
                  <div className="col-span-3"><div className="font-medium">{b.koper_naam}</div><div className="text-xs text-muted-foreground">{b.koper_email}</div></div>
                  <div className="col-span-2 text-xs text-muted-foreground">{b.edities?.naam ?? b.edities?.begin_datum}</div>
                  <div className="col-span-1 text-right">{b.aantal_personen} p.</div>
                  <div className="col-span-2 text-right">{formatEuro(Number(b.totaal))}</div>
                  <div className="col-span-2 text-right"><Badge variant={kleur(b.status)}>{BESTELLING_STATUS_LABEL[b.status] ?? b.status}</Badge></div>
                </button>
                {open === b.id && (
                  <div className="mt-3 grid gap-4 md:grid-cols-2 text-sm">
                    <div className="space-y-1">
                      <div className="text-xs uppercase tracking-wide text-muted-foreground">Regels</div>
                      {b.bestelregels.sort((x, y) => x.sort_order - y.sort_order).map((r) => (
                        <div key={r.id} className="flex justify-between"><span>{r.omschrijving}{r.aantal > 1 ? ` × ${r.aantal}` : ""}</span><span>{formatEuro(Number(r.bedrag))}</span></div>
                      ))}
                      {b.tickets.length > 0 && (
                        <>
                          <div className="text-xs uppercase tracking-wide text-muted-foreground pt-2">Tickets</div>
                          {b.tickets.map((t) => <div key={t.id} className="font-mono text-xs">{t.code} {t.naam ? `· ${t.naam}` : ""} {t.status !== "geldig" ? `(${t.status})` : ""}</div>)}
                        </>
                      )}
                      {b.dieet && <p className="pt-2"><span className="text-muted-foreground">Dieet:</span> {b.dieet}</p>}
                      {b.opmerkingen && <p><span className="text-muted-foreground">Opmerkingen:</span> {b.opmerkingen}</p>}
                      {b.doeksen_code && <p><span className="text-muted-foreground">Doeksen-code:</span> {b.doeksen_code}</p>}
                    </div>
                    <div className="space-y-2">
                      <div className="text-xs text-muted-foreground">
                        Geplaatst {formatNL(new Date(b.created_at), FMT_DAY_SHORT_YEAR_TIME)}
                        {b.betaald_at && <> · betaald {formatNL(new Date(b.betaald_at), FMT_DAY_SHORT_YEAR_TIME)}</>}
                        {b.betaaltermijn_tot && b.status === "wacht_op_betaling" && <> · termijn tot {formatNL(new Date(b.betaaltermijn_tot), FMT_DAY_SHORT_YEAR_TIME)}</>}
                        {b.koper_telefoon && <> · {b.koper_telefoon}</>}
                      </div>
                      {b.betalingen.length > 0 && (
                        <div className="text-xs text-muted-foreground">
                          {b.betalingen.map((p) => <div key={p.id}>{p.provider} {p.methode ?? ""} {p.status} {formatEuro(Number(p.bedrag))}{p.provider_id ? ` (${p.provider_id})` : ""}</div>)}
                        </div>
                      )}
                      <div className="flex flex-wrap gap-2 pt-1">
                        {(b.status === "wacht_op_betaling" || b.status === "gereserveerd" || b.status === "vervallen") && (
                          <Button size="sm" onClick={() => doe(b, "betaling_ontvangen")} disabled={actie.isPending}>Betaling ontvangen</Button>
                        )}
                        {b.status === "wacht_op_betaling" && <Button size="sm" variant="outline" onClick={() => doe(b, "herinneren")} disabled={actie.isPending}>Herinneren</Button>}
                        {b.status === "betaald" && <Button size="sm" variant="outline" onClick={() => doe(b, "terugbetalen")} disabled={actie.isPending}>Terugbetalen</Button>}
                        {(b.status === "betaald" || b.status === "wacht_op_betaling" || b.status === "gereserveerd") && (
                          <Button size="sm" variant="ghost" className="text-destructive" onClick={() => doe(b, "annuleren")} disabled={actie.isPending}>Annuleren</Button>
                        )}
                        <a className="text-xs underline self-center" href={`/mijn-bestelling/${b.portaal_token}`} target="_blank" rel="noreferrer">Bestelpagina van de gast</a>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
