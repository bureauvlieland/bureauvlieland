/**
 * Eén editie in het beheer: status, datums, verkoopstand per pool en de
 * onderdelen (pools, ticketsoorten, extra's) met bewerken en toevoegen.
 */
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Copy, FolderPlus, Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { formatEuro } from "@/lib/formatEuro";
import { formatNL, FMT_DAY_SHORT_YEAR } from "@/lib/dateFormat";
import { beschikbaar } from "@/lib/evenementen/capaciteit";
import { EDITIE_STATUS_LABEL, bepaalEditieStatus } from "@/lib/evenementen/editieStatus";
import { schemaNaarTekst, schemaUitJson, schemaUitTekst } from "@/lib/evenementen/inhoud";
import {
  kopieerEditie,
  useEditieOnderdelen,
  useEvenementMutatie,
  type EditieRow,
  type OptieRow,
  type PoolRow,
  type TicketsoortRow,
} from "@/hooks/useEvenementen";
import { FormulierSheet, naarLokaal, uitLokaal, type Veld, type Waarden } from "./FormulierSheet";

const BTW = [{ value: "0", label: "0%" }, { value: "9", label: "9%" }, { value: "21", label: "21%" }];

interface Props {
  editie: EditieRow;
  evenementId: string;
}

type Bewerk =
  | { soort: "editie" }
  | { soort: "pool"; rij: PoolRow | null }
  | { soort: "ticketsoort"; rij: TicketsoortRow | null }
  | { soort: "optie"; rij: OptieRow | null }
  | null;

export function EditieKaart({ editie, evenementId }: Props) {
  const { data: onderdelen, isLoading } = useEditieOnderdelen(editie.id);
  const mutatie = useEvenementMutatie(evenementId);
  const [bewerk, setBewerk] = useState<Bewerk>(null);
  const [bezig, setBezig] = useState(false);

  const pools = onderdelen?.pools ?? [];
  const poolOpties = pools.map((p) => ({ value: p.id, label: p.naam }));
  const afgeleid = onderdelen
    ? bepaalEditieStatus(
      { status: editie.status, verkoopOpen: editie.verkoop_open, verkoopSluit: editie.verkoop_sluit, begin: editie.begin_datum },
      pools.map((p) => ({ id: p.id, naam: p.naam, maximum: p.maximum, buffer: p.buffer })),
      [...onderdelen.standen.pools.values()],
      new Date(),
    )
    : null;

  const sla = async (fn: () => PromiseLike<{ error: { message: string } | null }>) => {
    setBezig(true);
    try {
      await mutatie.mutateAsync(fn);
      setBewerk(null);
    } finally {
      setBezig(false);
    }
  };

  const kopieer = async () => {
    const nieuw = window.prompt("Begindatum van de nieuwe editie (jjjj-mm-dd)", editie.begin_datum);
    if (!nieuw || !/^\d{4}-\d{2}-\d{2}$/.test(nieuw) || !onderdelen) return;
    setBezig(true);
    try {
      await kopieerEditie(editie, onderdelen, nieuw);
      await mutatie.mutateAsync(async () => ({ error: null }));
      toast.success("Editie gekopieerd als concept");
    } catch (e) {
      toast.error("Kopiëren mislukt", { description: e instanceof Error ? e.message : String(e) });
    } finally {
      setBezig(false);
    }
  };

  const maakProject = async () => {
    setBezig(true);
    try {
      const { error } = await supabase.rpc("maak_editie_project", { p_editie_id: editie.id });
      if (error) throw new Error(error.message);
      await mutatie.mutateAsync(async () => ({ error: null }));
      toast.success("Project aangemaakt", { description: "De editie staat nu als project in Projecten." });
    } catch (e) {
      toast.error("Project maken mislukt", { description: e instanceof Error ? e.message : String(e) });
    } finally {
      setBezig(false);
    }
  };

  // Veldspecificaties ----------------------------------------------------------------------
  const editieVelden: Veld[] = [
    { naam: "naam", label: "Naam van de editie", type: "text", hulp: "Bijvoorbeeld 'Voorjaar 2027'. Leeg: de datum." },
    { naam: "begin_datum", label: "Begindatum", type: "date", verplicht: true },
    { naam: "eind_datum", label: "Einddatum", type: "date", verplicht: true },
    { naam: "status", label: "Status", type: "select", verplicht: true, opties: [
      { value: "concept", label: "Concept (niet op de site)" }, { value: "open", label: "Open voor verkoop" }, { value: "gesloten", label: "Verkoop gesloten" }, { value: "afgelast", label: "Afgelast" },
    ] },
    { naam: "verkoop_open", label: "Verkoop open vanaf", type: "datetime" },
    { naam: "verkoop_sluit", label: "Verkoop sluit op", type: "datetime" },
    { naam: "min_deelnemers", label: "Minimum aantal deelnemers", type: "number", hulp: "Nul als het altijd doorgaat." },
    { naam: "besluitdatum", label: "Besluitdatum doorgaan", type: "date" },
    { naam: "programma_zichtbaar_vanaf", label: "Programma zichtbaar vanaf", type: "date", hulp: "Tot die dag toont de site alleen de datums, niet het dagprogramma." },
    { naam: "schema_tekst", label: "Dagprogramma", type: "textarea", hulp: "Een regel met de datum begint een dag; daaronder per regel '19:30 Titel: toelichting'." },
    { naam: "vraag_boot", label: "Vraag bij bestellen of de gast de boot al heeft", type: "switch" },
    { naam: "doeksen_code", label: "Algemene Doeksen-code", type: "text", hulp: "Leeg als Doeksen geen code gaf; dan alleen de verwijzing." },
    { naam: "doeksen_codes_tekst", label: "Persoonlijke Doeksen-codes", type: "textarea", hulp: "Eén code per regel; elke betaalde bestelling krijgt er één." },
    { naam: "doeksen_tekst", label: "Tekst over de boot", type: "textarea", hulp: "Leeg: de standaardtekst." },
  ];
  const poolVelden: Veld[] = [
    { naam: "naam", label: "Naam", type: "text", verplicht: true, hulp: "Bijvoorbeeld 'Zaal' of 'Tweepersoonskamers'." },
    { naam: "maximum", label: "Maximum", type: "number", verplicht: true },
    { naam: "buffer", label: "Buffer (niet verkopen)", type: "number", hulp: "Plaatsen voor afvallers en gasten aan de deur." },
    { naam: "sort_order", label: "Volgorde", type: "number" },
  ];
  const ticketsoortVelden: Veld[] = [
    { naam: "naam", label: "Naam", type: "text", verplicht: true },
    { naam: "omschrijving", label: "Omschrijving", type: "textarea" },
    { naam: "prijs", label: "Prijs per persoon (incl. btw)", type: "number", stap: "0.01", verplicht: true },
    { naam: "btw_tarief", label: "Btw", type: "select", opties: BTW, verplicht: true },
    { naam: "pool_id", label: "Telt mee in pool", type: "select", opties: poolOpties },
    { naam: "maximum", label: "Eigen maximum", type: "number", hulp: "Leeg: alleen de pool begrenst." },
    { naam: "min_per_bestelling", label: "Minimum per bestelling", type: "number", verplicht: true },
    { naam: "max_per_bestelling", label: "Maximum per bestelling", type: "number", verplicht: true },
    { naam: "verkoop_open", label: "Verkoop open vanaf", type: "datetime" },
    { naam: "verkoop_sluit", label: "Verkoop sluit op", type: "datetime" },
    { naam: "zichtbaarheid", label: "Zichtbaarheid", type: "select", verplicht: true, opties: [{ value: "openbaar", label: "Openbaar" }, { value: "met_code", label: "Alleen met code" }] },
    { naam: "actief", label: "Actief", type: "switch" },
    { naam: "sort_order", label: "Volgorde", type: "number" },
  ];
  const optieVelden: Veld[] = [
    { naam: "naam", label: "Naam", type: "text", verplicht: true },
    { naam: "omschrijving", label: "Omschrijving", type: "textarea" },
    { naam: "prijs", label: "Prijs (incl. btw)", type: "number", stap: "0.01", verplicht: true },
    { naam: "btw_tarief", label: "Btw", type: "select", opties: BTW, verplicht: true },
    { naam: "per", label: "Per", type: "select", verplicht: true, opties: [{ value: "persoon", label: "Per persoon" }, { value: "bestelling", label: "Per bestelling" }] },
    { naam: "pool_id", label: "Telt mee in pool", type: "select", opties: poolOpties },
    { naam: "dag", label: "Dag", type: "date" },
    { naam: "tijd", label: "Tijd", type: "time" },
    { naam: "alleen_met_code", label: "Alleen met code", type: "switch" },
    { naam: "actief", label: "Actief", type: "switch" },
    { naam: "sort_order", label: "Volgorde", type: "number" },
  ];

  const editieWaarden: Waarden = {
    naam: editie.naam ?? "", begin_datum: editie.begin_datum, eind_datum: editie.eind_datum, status: editie.status,
    verkoop_open: naarLokaal(editie.verkoop_open), verkoop_sluit: naarLokaal(editie.verkoop_sluit), min_deelnemers: editie.min_deelnemers,
    besluitdatum: editie.besluitdatum ?? "", programma_zichtbaar_vanaf: editie.programma_zichtbaar_vanaf ?? "",
    schema_tekst: schemaNaarTekst(schemaUitJson(editie.schema)), vraag_boot: editie.vraag_boot, doeksen_code: editie.doeksen_code ?? "",
    doeksen_codes_tekst: (editie.doeksen_codes ?? []).join("\n"), doeksen_tekst: editie.doeksen_tekst ?? "",
  };

  const slaEditie = (w: Waarden) =>
    sla(() => supabase.from("edities").update({
      naam: (w.naam as string) || null, begin_datum: w.begin_datum as string, eind_datum: w.eind_datum as string, status: w.status as string,
      verkoop_open: uitLokaal(w.verkoop_open as string), verkoop_sluit: uitLokaal(w.verkoop_sluit as string), min_deelnemers: Number(w.min_deelnemers ?? 0),
      besluitdatum: (w.besluitdatum as string) || null, programma_zichtbaar_vanaf: (w.programma_zichtbaar_vanaf as string) || null,
      schema: schemaUitTekst(String(w.schema_tekst ?? "")) as unknown as EditieRow["schema"], vraag_boot: !!w.vraag_boot,
      doeksen_code: (w.doeksen_code as string)?.trim() || null,
      doeksen_codes: String(w.doeksen_codes_tekst ?? "").split("\n").map((s) => s.trim()).filter(Boolean),
      doeksen_tekst: (w.doeksen_tekst as string)?.trim() || null,
    }).eq("id", editie.id));

  const slaPool = (rij: PoolRow | null) => (w: Waarden) => {
    const data = { editie_id: editie.id, naam: w.naam as string, maximum: Number(w.maximum), buffer: Number(w.buffer ?? 0), sort_order: Number(w.sort_order ?? 0) };
    return sla(() => (rij ? supabase.from("capaciteitspools").update(data).eq("id", rij.id) : supabase.from("capaciteitspools").insert(data)));
  };
  const slaTicketsoort = (rij: TicketsoortRow | null) => (w: Waarden) => {
    const data = {
      editie_id: editie.id, naam: w.naam as string, omschrijving: (w.omschrijving as string) || null, prijs: Number(w.prijs), btw_tarief: Number(w.btw_tarief),
      pool_id: (w.pool_id as string) || null, maximum: w.maximum === null || w.maximum === "" ? null : Number(w.maximum),
      min_per_bestelling: Number(w.min_per_bestelling), max_per_bestelling: Number(w.max_per_bestelling),
      verkoop_open: uitLokaal(w.verkoop_open as string), verkoop_sluit: uitLokaal(w.verkoop_sluit as string),
      zichtbaarheid: w.zichtbaarheid as string, actief: !!w.actief, sort_order: Number(w.sort_order ?? 0),
    };
    return sla(() => (rij ? supabase.from("ticketsoorten").update(data).eq("id", rij.id) : supabase.from("ticketsoorten").insert(data)));
  };
  const slaOptie = (rij: OptieRow | null) => (w: Waarden) => {
    const data = {
      editie_id: editie.id, naam: w.naam as string, omschrijving: (w.omschrijving as string) || null, prijs: Number(w.prijs), btw_tarief: Number(w.btw_tarief),
      per: w.per as string, pool_id: (w.pool_id as string) || null, dag: (w.dag as string) || null, tijd: (w.tijd as string) || null,
      alleen_met_code: !!w.alleen_met_code, actief: !!w.actief, sort_order: Number(w.sort_order ?? 0),
    };
    return sla(() => (rij ? supabase.from("opties").update(data).eq("id", rij.id) : supabase.from("opties").insert(data)));
  };
  const verwijder = (tabel: "capaciteitspools" | "ticketsoorten" | "opties", id: string) => () => {
    if (!window.confirm("Weet u het zeker? Bestaande bestellingen houden hun regels.")) return;
    return sla(() => supabase.from(tabel).delete().eq("id", id));
  };

  const datum = `${formatNL(new Date(editie.begin_datum), FMT_DAY_SHORT_YEAR)}${editie.eind_datum !== editie.begin_datum ? ` tot ${formatNL(new Date(editie.eind_datum), FMT_DAY_SHORT_YEAR)}` : ""}`;

  return (
    <Card className="p-4 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-lg">{editie.naam || datum}</h3>
            <Badge variant={editie.status === "open" ? "default" : "secondary"}>{afgeleid ? EDITIE_STATUS_LABEL[afgeleid] : editie.status}</Badge>
            {editie.project_id && <Badge variant="outline">Project gekoppeld</Badge>}
          </div>
          <p className="text-sm text-muted-foreground">{datum}{editie.min_deelnemers > 0 ? ` · minimaal ${editie.min_deelnemers} deelnemers` : ""}{editie.doeksen_code || (editie.doeksen_codes ?? []).length ? " · Doeksen-code" : ""}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => setBewerk({ soort: "editie" })}><Pencil className="h-4 w-4 mr-1" /> Bewerken</Button>
          <Button size="sm" variant="outline" onClick={kopieer} disabled={bezig || !onderdelen}><Copy className="h-4 w-4 mr-1" /> Kopiëren</Button>
          {!editie.project_id && <Button size="sm" variant="outline" onClick={maakProject} disabled={bezig}><FolderPlus className="h-4 w-4 mr-1" /> Project maken</Button>}
        </div>
      </div>

      {isLoading || !onderdelen ? <Skeleton className="h-24 w-full" /> : (
        <div className="grid gap-4 md:grid-cols-3">
          <Blok titel="Capaciteit" onNieuw={() => setBewerk({ soort: "pool", rij: null })}>
            {pools.length === 0 && <Leeg>Geen pool: onbeperkt, tenzij een ticketsoort een eigen maximum heeft.</Leeg>}
            {pools.map((p) => {
              const stand = onderdelen.standen.pools.get(p.id);
              const vrij = beschikbaar({ id: p.id, naam: p.naam, maximum: p.maximum, buffer: p.buffer }, stand);
              return (
                <Rij key={p.id} onClick={() => setBewerk({ soort: "pool", rij: p })}>
                  <span className="font-medium">{p.naam}</span>
                  <span className="text-muted-foreground text-xs">{stand?.verkocht ?? 0} verkocht · {stand?.gereserveerd ?? 0} vastgehouden · {vrij} vrij van {p.maximum - p.buffer}</span>
                </Rij>
              );
            })}
          </Blok>
          <Blok titel="Ticketsoorten" onNieuw={() => setBewerk({ soort: "ticketsoort", rij: null })}>
            {onderdelen.ticketsoorten.length === 0 && <Leeg>Nog geen ticketsoort. Zonder ticket valt er niets te bestellen.</Leeg>}
            {onderdelen.ticketsoorten.map((t) => (
              <Rij key={t.id} onClick={() => setBewerk({ soort: "ticketsoort", rij: t })} vaag={!t.actief}>
                <span className="font-medium">{t.naam}{t.zichtbaarheid === "met_code" ? " (met code)" : ""}</span>
                <span className="text-muted-foreground text-xs">{formatEuro(Number(t.prijs))} · {onderdelen.standen.soorten.get(t.id) ?? 0} besteld{t.maximum !== null ? ` van ${t.maximum}` : ""}</span>
              </Rij>
            ))}
          </Blok>
          <Blok titel="Extra's" onNieuw={() => setBewerk({ soort: "optie", rij: null })}>
            {onderdelen.opties.length === 0 && <Leeg>Geen extra's.</Leeg>}
            {onderdelen.opties.map((o) => (
              <Rij key={o.id} onClick={() => setBewerk({ soort: "optie", rij: o })} vaag={!o.actief}>
                <span className="font-medium">{o.naam}</span>
                <span className="text-muted-foreground text-xs">{formatEuro(Number(o.prijs))} per {o.per} · {onderdelen.standen.opties.get(o.id) ?? 0} besteld</span>
              </Rij>
            ))}
          </Blok>
        </div>
      )}

      <FormulierSheet open={bewerk?.soort === "editie"} onOpenChange={(o) => !o && setBewerk(null)} titel="Editie bewerken" velden={editieVelden} waarden={editieWaarden} onOpslaan={slaEditie} bezig={bezig} />
      {bewerk?.soort === "pool" && (
        <FormulierSheet open onOpenChange={(o) => !o && setBewerk(null)} titel={bewerk.rij ? "Pool bewerken" : "Nieuwe pool"} velden={poolVelden}
          waarden={{ naam: bewerk.rij?.naam ?? "", maximum: bewerk.rij?.maximum ?? null, buffer: bewerk.rij?.buffer ?? 0, sort_order: bewerk.rij?.sort_order ?? pools.length }}
          onOpslaan={slaPool(bewerk.rij)} onVerwijderen={bewerk.rij ? verwijder("capaciteitspools", bewerk.rij.id) : undefined} bezig={bezig} />
      )}
      {bewerk?.soort === "ticketsoort" && (
        <FormulierSheet open onOpenChange={(o) => !o && setBewerk(null)} titel={bewerk.rij ? "Ticketsoort bewerken" : "Nieuwe ticketsoort"} velden={ticketsoortVelden}
          waarden={{
            naam: bewerk.rij?.naam ?? "", omschrijving: bewerk.rij?.omschrijving ?? "", prijs: bewerk.rij ? Number(bewerk.rij.prijs) : null, btw_tarief: String(bewerk.rij?.btw_tarief ?? 9),
            pool_id: bewerk.rij?.pool_id ?? (pools[0]?.id ?? null), maximum: bewerk.rij?.maximum ?? null, min_per_bestelling: bewerk.rij?.min_per_bestelling ?? 1, max_per_bestelling: bewerk.rij?.max_per_bestelling ?? 10,
            verkoop_open: naarLokaal(bewerk.rij?.verkoop_open), verkoop_sluit: naarLokaal(bewerk.rij?.verkoop_sluit), zichtbaarheid: bewerk.rij?.zichtbaarheid ?? "openbaar",
            actief: bewerk.rij?.actief ?? true, sort_order: bewerk.rij?.sort_order ?? (onderdelen?.ticketsoorten.length ?? 0),
          }}
          onOpslaan={slaTicketsoort(bewerk.rij)} onVerwijderen={bewerk.rij ? verwijder("ticketsoorten", bewerk.rij.id) : undefined} bezig={bezig} />
      )}
      {bewerk?.soort === "optie" && (
        <FormulierSheet open onOpenChange={(o) => !o && setBewerk(null)} titel={bewerk.rij ? "Extra bewerken" : "Nieuwe extra"} velden={optieVelden}
          waarden={{
            naam: bewerk.rij?.naam ?? "", omschrijving: bewerk.rij?.omschrijving ?? "", prijs: bewerk.rij ? Number(bewerk.rij.prijs) : null, btw_tarief: String(bewerk.rij?.btw_tarief ?? 21),
            per: bewerk.rij?.per ?? "persoon", pool_id: bewerk.rij?.pool_id ?? null, dag: bewerk.rij?.dag ?? "", tijd: bewerk.rij?.tijd ?? "",
            alleen_met_code: bewerk.rij?.alleen_met_code ?? false, actief: bewerk.rij?.actief ?? true, sort_order: bewerk.rij?.sort_order ?? (onderdelen?.opties.length ?? 0),
          }}
          onOpslaan={slaOptie(bewerk.rij)} onVerwijderen={bewerk.rij ? verwijder("opties", bewerk.rij.id) : undefined} bezig={bezig} />
      )}
    </Card>
  );
}

function Blok({ titel, onNieuw, children }: { titel: string; onNieuw: () => void; children: React.ReactNode }) {
  return (
    <div className="rounded-md border">
      <div className="flex items-center justify-between px-3 py-2 bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
        <span>{titel}</span>
        <Button size="sm" variant="ghost" className="h-6 px-2" onClick={onNieuw}><Plus className="h-3.5 w-3.5" /></Button>
      </div>
      <div className="divide-y">{children}</div>
    </div>
  );
}

const Leeg = ({ children }: { children: React.ReactNode }) => <p className="px-3 py-3 text-xs text-muted-foreground">{children}</p>;

function Rij({ children, onClick, vaag }: { children: React.ReactNode; onClick: () => void; vaag?: boolean }) {
  return (
    <button type="button" onClick={onClick} className={`w-full flex flex-col items-start gap-0.5 px-3 py-2 text-left text-sm hover:bg-muted/40 ${vaag ? "opacity-50" : ""}`}>
      {children}
    </button>
  );
}
