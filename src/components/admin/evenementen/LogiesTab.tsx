/**
 * Logies en allotments van een evenement (docs/plan-thematische-reizen.md,
 * fase 2): allotments uitvragen bij een logiespartner voor één of meer
 * edities, de status per allotment volgen (uitgevraagd, toegezegd,
 * aangepast, geweigerd, vrijgegeven), de verkoopstand in kamers en de
 * kamerlijst per hotel met dieet en bijzonderheden, ook als csv.
 */
import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { BedDouble, Download, Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { formatEuro } from "@/lib/formatEuro";
import { formatNL, FMT_DAY_SHORT, FMT_DAY_SHORT_YEAR } from "@/lib/dateFormat";
import { BEZETTING_LABEL, VERZORGING_LABEL } from "@/lib/evenementen/logies";
import type { Bezetting, Verzorging } from "@/lib/evenementen/types";
import { usePartnerRoomTypes } from "@/hooks/usePartnerRoomTypes";
import {
  downloadTekst,
  kamerlijstCsv,
  useAllotmentActie,
  useAllotments,
  useEdities,
  useKamerlijst,
  useLogiespartners,
  type AllotmentMetStand,
  type EditieRow,
  type VerzoekMetPartner,
} from "@/hooks/useEvenementen";

export const ALLOTMENT_STATUS_LABEL: Record<string, string> = {
  uitgevraagd: "Uitgevraagd",
  toegezegd: "Toegezegd",
  aangepast: "Toegezegd, aangepast",
  geweigerd: "Geweigerd",
  vrijgegeven: "Vrijgegeven",
  afgerekend: "Afgerekend",
};

const statusKleur = (s: string) => (s === "toegezegd" || s === "aangepast" ? "default" : s === "uitgevraagd" ? "outline" : "secondary");
const editieNaam = (e: { naam: string | null; begin_datum: string; eind_datum: string } | null) =>
  e ? e.naam || `${formatNL(new Date(e.begin_datum), FMT_DAY_SHORT)}${e.eind_datum !== e.begin_datum ? ` tot ${formatNL(new Date(e.eind_datum), FMT_DAY_SHORT_YEAR)}` : ""}` : "";
const datum = (d: string | null) => (d ? formatNL(new Date(`${d}T12:00:00`), FMT_DAY_SHORT_YEAR) : "");

export function LogiesTab({ evenementId, slug }: { evenementId: string; slug: string }) {
  const { data, isLoading } = useAllotments(evenementId);
  const { data: edities } = useEdities(evenementId);
  const actie = useAllotmentActie(evenementId);
  const [uitvraag, setUitvraag] = useState(false);
  const [lijst, setLijst] = useState<string | null>(null);

  const perVerzoek = useMemo(() => {
    const m = new Map<string, AllotmentMetStand[]>();
    for (const a of data?.allotments ?? []) {
      const k = a.verzoek_id ?? "los";
      m.set(k, [...(m.get(k) ?? []), a]);
    }
    return m;
  }, [data]);

  const totalen = useMemo(() => {
    const actief = (data?.allotments ?? []).filter((a) => a.status === "toegezegd" || a.status === "aangepast" || a.status === "vrijgegeven");
    return { kamers: actief.reduce((s, a) => s + a.aantal, 0), verkocht: actief.reduce((s, a) => s + a.stand.verkocht, 0), hotels: new Set(actief.map((a) => a.partner_id)).size };
  }, [data]);

  const herinner = (v: VerzoekMetPartner) => actie.mutate({ actie: "herinneren", verzoekId: v.id }, { onSuccess: () => toast.success("Herinnering gestuurd") });
  const sluit = (v: VerzoekMetPartner) => {
    if (!window.confirm("Verzoek sluiten? Wat nog open staat wordt geweigerd; toegezegde kamers blijven staan.")) return;
    actie.mutate({ actie: "sluiten", verzoekId: v.id }, { onSuccess: () => toast.success("Verzoek gesloten") });
  };
  const stuurLijst = (a: AllotmentMetStand) => actie.mutate({ actie: "kamerlijst_sturen", allotmentId: a.id }, { onSuccess: () => toast.success("Kamerlijst gemaild aan het hotel") });
  const geefVrij = (a: AllotmentMetStand) => {
    if (!window.confirm(`${a.partners?.name ?? "Hotel"}, ${a.kamertype} nu vrijgeven? Het hotel krijgt de kamerlijst; onverkochte kamers gaan terug en zijn niet meer te boeken.`)) return;
    actie.mutate({ actie: "vrijgeven", allotmentId: a.id }, { onSuccess: () => toast.success("Vrijgegeven en kamerlijst gestuurd") });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {totalen.hotels} {totalen.hotels === 1 ? "hotel" : "hotels"} · {totalen.verkocht} van {totalen.kamers} kamers verkocht. Prijzen zijn de gewone kamerprijs van het hotel; de commissie factureert u achteraf via het project.
        </p>
        <Button onClick={() => setUitvraag(true)}><Plus className="h-4 w-4 mr-1" /> Allotment uitvragen</Button>
      </div>

      {isLoading || !data ? <Skeleton className="h-32 w-full" /> : data.verzoeken.length === 0 ? (
        <Card className="p-8 text-center text-muted-foreground">
          <BedDouble className="h-6 w-6 mx-auto mb-2" />
          Nog geen allotment. Vraag een logiespartner kamers voor een of meer edities; de partner zegt toe in het portaal en de kamers staan daarna in de kassa.
        </Card>
      ) : (
        data.verzoeken.map((v) => {
          const rijen = perVerzoek.get(v.id) ?? [];
          const open = rijen.some((a) => a.status === "uitgevraagd");
          return (
            <Card key={v.id} className="p-4 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold">{v.partners?.name ?? "Partner"}</h3>
                    <Badge variant={v.status === "open" ? "outline" : "secondary"}>{v.status === "open" ? "Wacht op antwoord" : v.status === "beantwoord" ? "Beantwoord" : "Gesloten"}</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {v.titel}{v.releasedatum ? ` · release ${datum(v.releasedatum)}` : ""}
                    {v.verzonden_at ? ` · verstuurd ${formatNL(new Date(v.verzonden_at), FMT_DAY_SHORT)}` : ""}
                    {v.herinnerd_op ? ` · herinnerd ${formatNL(new Date(v.herinnerd_op), FMT_DAY_SHORT)}` : ""}
                  </p>
                  {(v.berichten as Array<{ van: string; tekst: string }> | null)?.filter((b) => b.van === "partner").map((b, i) => (
                    <p key={i} className="text-sm mt-1"><span className="text-muted-foreground">Partner:</span> {b.tekst}</p>
                  ))}
                </div>
                {open && (
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => herinner(v)} disabled={actie.isPending}>Herinneren</Button>
                    <Button size="sm" variant="ghost" onClick={() => sluit(v)} disabled={actie.isPending}>Sluiten</Button>
                  </div>
                )}
              </div>
              <div className="divide-y rounded-md border">
                {rijen.map((a) => (
                  <div key={a.id} className="px-3 py-2 text-sm">
                    <div className="grid grid-cols-12 gap-2 items-center">
                      <div className="col-span-3">
                        <div className="font-medium">{editieNaam(a.edities)}</div>
                        <div className="text-xs text-muted-foreground">{datum(a.aankomst)} tot {datum(a.vertrek)}</div>
                      </div>
                      <div className="col-span-3">
                        <div>{a.kamertype}</div>
                        <div className="text-xs text-muted-foreground">{VERZORGING_LABEL[a.verzorging as Verzorging] ?? a.verzorging} · {formatEuro(Number(a.bijdrage_pp))} p.p.p.n.{Number(a.toeslag_eenpersoons) > 0 ? ` · alleen +${formatEuro(Number(a.toeslag_eenpersoons))}` : ""}</div>
                      </div>
                      <div className="col-span-2"><Badge variant={statusKleur(a.status)}>{ALLOTMENT_STATUS_LABEL[a.status] ?? a.status}</Badge></div>
                      <div className="col-span-2 text-xs text-muted-foreground">
                        {a.status === "uitgevraagd" ? `${a.aantal_gevraagd} gevraagd` : `${a.stand.verkocht} verkocht${a.stand.gereserveerd ? ` · ${a.stand.gereserveerd} vastgehouden` : ""} van ${a.aantal}${a.aantal !== a.aantal_gevraagd ? ` (gevraagd ${a.aantal_gevraagd})` : ""}`}
                      </div>
                      <div className="col-span-2 flex justify-end gap-1">
                        {(a.status === "toegezegd" || a.status === "aangepast" || a.status === "vrijgegeven") && (
                          <Button size="sm" variant="ghost" className="h-7 px-2" onClick={() => setLijst(lijst === a.id ? null : a.id)}>Kamerlijst</Button>
                        )}
                        {(a.status === "toegezegd" || a.status === "aangepast") && (
                          <Button size="sm" variant="ghost" className="h-7 px-2" onClick={() => geefVrij(a)} disabled={actie.isPending}>Vrijgeven</Button>
                        )}
                      </div>
                    </div>
                    {a.bericht_partner && <p className="mt-1 text-xs text-muted-foreground">Partner: {a.bericht_partner}</p>}
                    {lijst === a.id && <Kamerlijst allotment={a} slug={slug} onStuur={() => stuurLijst(a)} bezig={actie.isPending} />}
                  </div>
                ))}
              </div>
            </Card>
          );
        })
      )}

      {uitvraag && (
        <UitvraagSheet
          evenementId={evenementId}
          edities={edities ?? []}
          onClose={() => setUitvraag(false)}
          onVerstuur={(body) => actie.mutateAsync({ actie: "uitvragen", ...body }).then((r) => {
            toast.success(r.gemaild ? "Verzoek verstuurd aan de partner" : "Verzoek opgeslagen; de mail kon niet verstuurd worden");
            setUitvraag(false);
          })}
        />
      )}
    </div>
  );
}

function Kamerlijst({ allotment, slug, onStuur, bezig }: { allotment: AllotmentMetStand; slug: string; onStuur: () => void; bezig: boolean }) {
  const { data, isLoading } = useKamerlijst(allotment.id);
  const betaald = (data ?? []).filter((r) => r.status === "betaald");
  const dieet = betaald.filter((r) => r.dieet).length;
  return (
    <div className="mt-2 rounded-md bg-muted/40 p-3 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs text-muted-foreground">
          {betaald.length} {betaald.length === 1 ? "bestelling" : "bestellingen"} · {betaald.reduce((s, r) => s + r.personen, 0)} personen · {betaald.reduce((s, r) => s + r.kamers, 0)} kamers{dieet ? ` · ${dieet} met dieet` : ""}
          {allotment.kamerlijst_verzonden_at ? ` · laatst gestuurd ${formatNL(new Date(allotment.kamerlijst_verzonden_at), FMT_DAY_SHORT)}` : " · nog niet gestuurd"}
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" className="h-7" onClick={() => downloadTekst(`kamerlijst-${slug}-${allotment.kamertype.toLowerCase().replace(/\s+/g, "-")}.csv`, kamerlijstCsv(data ?? []))} disabled={!data?.length}><Download className="h-3.5 w-3.5 mr-1" /> Csv</Button>
          <Button size="sm" variant="outline" className="h-7" onClick={onStuur} disabled={bezig}>Mail aan het hotel</Button>
        </div>
      </div>
      {isLoading ? <Skeleton className="h-10 w-full" /> : !data?.length ? <p className="text-xs text-muted-foreground">Nog geen kamers verkocht.</p> : (
        <table className="w-full text-xs">
          <thead className="text-muted-foreground text-left"><tr><th className="py-1 pr-2">Gast</th><th className="py-1 pr-2">Kamer</th><th className="py-1 pr-2 text-right">Pers.</th><th className="py-1 pr-2">Verblijf</th><th className="py-1 pr-2">Dieet</th><th className="py-1">Status</th></tr></thead>
          <tbody>
            {data.map((r) => (
              <tr key={`${r.bestelling_id}-${r.bezetting}`} className={r.status !== "betaald" ? "opacity-60" : ""}>
                <td className="py-1 pr-2">{r.koper_naam}{r.namen ? <span className="text-muted-foreground"> ({r.namen})</span> : ""}</td>
                <td className="py-1 pr-2">{r.bezetting ? BEZETTING_LABEL[r.bezetting as Bezetting] : ""}</td>
                <td className="py-1 pr-2 text-right">{r.personen}</td>
                <td className="py-1 pr-2">{datum(r.aankomst)} tot {datum(r.vertrek)}</td>
                <td className="py-1 pr-2">{r.dieet ?? ""}{r.opmerkingen ? <span className="text-muted-foreground"> · {r.opmerkingen}</span> : ""}</td>
                <td className="py-1">{r.status === "betaald" ? r.nummer : `${r.nummer} (onbetaald)`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

const VERZORGING_OPTIES = Object.entries(VERZORGING_LABEL).map(([value, label]) => ({ value, label }));

function UitvraagSheet({ evenementId, edities, onClose, onVerstuur }: {
  evenementId: string;
  edities: EditieRow[];
  onClose: () => void;
  onVerstuur: (body: Record<string, unknown>) => Promise<void>;
}) {
  const { data: partners } = useLogiespartners();
  const [partnerId, setPartnerId] = useState("");
  const { data: kamertypes } = usePartnerRoomTypes(partnerId || undefined);
  const [gekozenEdities, setGekozenEdities] = useState<string[]>(edities.filter((e) => e.status !== "afgelast").map((e) => e.id));
  const [gekozenTypes, setGekozenTypes] = useState<string[]>([]);
  const [eigenType, setEigenType] = useState("");
  const [v, setV] = useState({ titel: "", bericht: "", releasedatum: "", aantal: "5", bijdragePp: "", toeslagEenpersoons: "", prijsPerNacht: "", verlengingPrijsPerNacht: "", maxExtraNachten: "1", verzorging: "logies_ontbijt", btwTarief: "9" });
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState<string | null>(null);
  const zet = (k: keyof typeof v, w: string) => setV((x) => ({ ...x, [k]: w }));
  const toggle = (lijst: string[], id: string) => (lijst.includes(id) ? lijst.filter((x) => x !== id) : [...lijst, id]);

  const verstuur = async () => {
    setFout(null);
    const types = [
      ...(kamertypes ?? []).filter((k) => gekozenTypes.includes(k.id)).map((k) => ({ roomTypeId: k.id, kamertype: k.name, maxBezetting: k.max_occupancy ?? 2, prijsPerNacht: k.price_per_night })),
      ...(eigenType.trim() ? [{ roomTypeId: null, kamertype: eigenType.trim(), maxBezetting: 2, prijsPerNacht: null }] : []),
    ];
    if (!partnerId) return setFout("Kies een logiespartner.");
    if (!gekozenEdities.length) return setFout("Kies minimaal één editie.");
    if (!types.length) return setFout("Kies minimaal één kamertype of vul er een in.");
    if (!v.bijdragePp) return setFout("Vul de prijs per persoon per nacht in.");
    const regels = gekozenEdities.flatMap((editieId) => {
      const e = edities.find((x) => x.id === editieId)!;
      const vertrek = e.eind_datum > e.begin_datum ? e.eind_datum : new Date(new Date(`${e.begin_datum}T12:00:00Z`).getTime() + 86_400_000).toISOString().slice(0, 10);
      return types.map((t) => ({
        editieId, ...t, aantal: Number(v.aantal), bijdragePp: Number(v.bijdragePp.replace(",", ".")), toeslagEenpersoons: Number((v.toeslagEenpersoons || "0").replace(",", ".")),
        prijsPerNacht: v.prijsPerNacht ? Number(v.prijsPerNacht.replace(",", ".")) : t.prijsPerNacht, verlengingPrijsPerNacht: v.verlengingPrijsPerNacht ? Number(v.verlengingPrijsPerNacht.replace(",", ".")) : null,
        maxExtraNachten: Number(v.maxExtraNachten || 0), btwTarief: Number(v.btwTarief), verzorging: v.verzorging, aankomst: e.begin_datum, vertrek,
      }));
    });
    setBezig(true);
    try {
      await onVerstuur({ partnerId, evenementId, titel: v.titel.trim() || `${regels.length} ${regels.length === 1 ? "allotment" : "allotments"}`, bericht: v.bericht.trim() || null, releasedatum: v.releasedatum || null, regels });
    } catch {
      /* de hook toont de fout */
    } finally {
      setBezig(false);
    }
  };

  return (
    <Sheet open onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Allotment uitvragen</SheetTitle>
          <SheetDescription>Eén verzoek aan één logiespartner, voor de edities en kamertypes die u aanvinkt. De partner zegt toe, past aan of weigert in het portaal; na zeven dagen volgt een herinnering.</SheetDescription>
        </SheetHeader>
        <div className="mt-6 space-y-4">
          <div className="space-y-1.5">
            <Label>Logiespartner</Label>
            <Select value={partnerId} onValueChange={(x) => { setPartnerId(x); setGekozenTypes([]); }}>
              <SelectTrigger><SelectValue placeholder="Kies een hotel of logiesaanbieder" /></SelectTrigger>
              <SelectContent>{(partners ?? []).map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Edities</Label>
            <div className="space-y-1">
              {edities.map((e) => (
                <label key={e.id} className="flex items-center gap-2 text-sm">
                  <Checkbox checked={gekozenEdities.includes(e.id)} onCheckedChange={() => setGekozenEdities((l) => toggle(l, e.id))} />
                  {editieNaam(e)} <span className="text-muted-foreground">({datum(e.begin_datum)}{e.eind_datum !== e.begin_datum ? ` tot ${datum(e.eind_datum)}` : ""})</span>
                </label>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">Aankomst en vertrek volgen de datums van de editie; een eendaagse editie krijgt één nacht.</p>
          </div>
          <div className="space-y-1.5">
            <Label>Kamertypes</Label>
            {partnerId && (kamertypes ?? []).length === 0 && <p className="text-xs text-muted-foreground">Deze partner heeft nog geen kamersoorten in het portaal; vul er hieronder een in.</p>}
            {(kamertypes ?? []).map((k) => (
              <label key={k.id} className="flex items-center gap-2 text-sm">
                <Checkbox checked={gekozenTypes.includes(k.id)} onCheckedChange={() => setGekozenTypes((l) => toggle(l, k.id))} />
                {k.name} <span className="text-muted-foreground">(max. {k.max_occupancy} pers.{k.price_per_night ? `, ${formatEuro(k.price_per_night)} per nacht` : ""})</span>
              </label>
            ))}
            <Input value={eigenType} onChange={(e) => setEigenType(e.target.value)} placeholder="Of een kamertype intypen, bijvoorbeeld 'Tweepersoonskamer'" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label htmlFor="aantal">Kamers per editie per type</Label><Input id="aantal" type="number" min={1} value={v.aantal} onChange={(e) => zet("aantal", e.target.value)} /></div>
            <div className="space-y-1.5"><Label htmlFor="bijdrage">Per persoon per nacht (incl. btw)</Label><Input id="bijdrage" inputMode="decimal" value={v.bijdragePp} onChange={(e) => zet("bijdragePp", e.target.value)} placeholder="60,00" /></div>
            <div className="space-y-1.5"><Label htmlFor="toeslag">Toeslag alleen, per nacht</Label><Input id="toeslag" inputMode="decimal" value={v.toeslagEenpersoons} onChange={(e) => zet("toeslagEenpersoons", e.target.value)} placeholder="0,00" /></div>
            <div className="space-y-1.5"><Label htmlFor="verlenging">Extra nacht p.p.p.n.</Label><Input id="verlenging" inputMode="decimal" value={v.verlengingPrijsPerNacht} onChange={(e) => zet("verlengingPrijsPerNacht", e.target.value)} placeholder="Leeg: zelfde prijs" /></div>
            <div className="space-y-1.5"><Label htmlFor="extra">Maximaal extra nachten</Label><Input id="extra" type="number" min={0} max={7} value={v.maxExtraNachten} onChange={(e) => zet("maxExtraNachten", e.target.value)} /></div>
            <div className="space-y-1.5"><Label htmlFor="kamerprijs">Kamerprijs per nacht (ter info)</Label><Input id="kamerprijs" inputMode="decimal" value={v.prijsPerNacht} onChange={(e) => zet("prijsPerNacht", e.target.value)} placeholder="Leeg: uit de kamersoort" /></div>
            <div className="space-y-1.5">
              <Label>Verzorging</Label>
              <Select value={v.verzorging} onValueChange={(x) => zet("verzorging", x)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{VERZORGING_OPTIES.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent></Select>
            </div>
            <div className="space-y-1.5">
              <Label>Btw</Label>
              <Select value={v.btwTarief} onValueChange={(x) => zet("btwTarief", x)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{["0", "9", "21"].map((o) => <SelectItem key={o} value={o}>{o}%</SelectItem>)}</SelectContent></Select>
            </div>
            <div className="space-y-1.5 col-span-2"><Label htmlFor="release">Releasedatum</Label><Input id="release" type="date" value={v.releasedatum} onChange={(e) => zet("releasedatum", e.target.value)} /><p className="text-xs text-muted-foreground">Op die dag gaan onverkochte kamers terug en krijgt het hotel de kamerlijst. Leeg: tot de aankomst te boeken, de lijst stuurt u zelf.</p></div>
          </div>
          <div className="space-y-1.5"><Label htmlFor="titel">Titel van het verzoek</Label><Input id="titel" value={v.titel} onChange={(e) => zet("titel", e.target.value)} placeholder="Bijvoorbeeld 'Fotografieweekenden 2027'" /></div>
          <div className="space-y-1.5"><Label htmlFor="bericht">Bericht aan de partner</Label><Textarea id="bericht" rows={3} value={v.bericht} onChange={(e) => zet("bericht", e.target.value)} placeholder="Wat het evenement is, wie de gasten zijn, wat u van het hotel verwacht." /></div>
          {fout && <p className="text-sm text-destructive">{fout}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={onClose}>Annuleren</Button>
            <Button onClick={verstuur} disabled={bezig}>{bezig && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}Verzoek versturen</Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
