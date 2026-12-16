/**
 * Detailscherm van een evenement: inhoud van de pagina, edities met tickets
 * en capaciteit, logies en allotments (fase 2), kortingscodes en bestellingen
 * (docs/plan-thematische-reizen.md).
 */
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, ExternalLink, Plus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { formatEuro } from "@/lib/formatEuro";
import {
  begeleiderUitJson, faqNaarTekst, faqUitJson, faqUitTekst, lijstUitJson, lijstUitTekst, slugUitTitel, verhaalNaarTekst, verhaalUitJson, verhaalUitTekst,
} from "@/lib/evenementen/inhoud";
import { useEdities, useEvenement, useEvenementMutatie, useKortingscodes, useOrganisatoren, type EvenementRow, type KortingscodeRow } from "@/hooks/useEvenementen";
import { EditieKaart } from "@/components/admin/evenementen/EditieKaart";
import { BestellingenTab } from "@/components/admin/evenementen/BestellingenTab";
import { LogiesTab } from "@/components/admin/evenementen/LogiesTab";
import { FormulierSheet, naarLokaal, uitLokaal, type Waarden } from "@/components/admin/evenementen/FormulierSheet";
import { EVENEMENT_SOORTEN, EVENEMENT_STATUS_LABEL } from "./AdminEvenementen";
import { MediaPickerDialog } from "@/components/admin/MediaPickerDialog";

export default function AdminEvenementDetail() {
  const { id } = useParams<{ id: string }>();
  const { data: evenement, isLoading } = useEvenement(id);
  const { data: edities } = useEdities(id);
  const { data: codes } = useKortingscodes(id);
  const { data: organisatoren } = useOrganisatoren();
  const mutatie = useEvenementMutatie(id);
  const [nieuweEditie, setNieuweEditie] = useState(false);
  const [codeBewerk, setCodeBewerk] = useState<{ rij: KortingscodeRow | null } | null>(null);

  if (isLoading || !evenement) {
    return <AdminLayout><div className="p-6 space-y-4"><Skeleton className="h-8 w-64" /><Skeleton className="h-40 w-full" /></div></AdminLayout>;
  }

  const slaEditieNieuw = async (w: Waarden) => {
    await mutatie.mutateAsync(() => supabase.from("edities").insert({
      evenement_id: evenement.id, naam: (w.naam as string) || null, begin_datum: w.begin_datum as string, eind_datum: (w.eind_datum as string) || (w.begin_datum as string), status: "concept",
    }));
    setNieuweEditie(false);
  };

  const slaCode = async (w: Waarden) => {
    const geldigVoor = {
      ticketsoorten: String(w.ticketsoorten ?? "").split(",").map((s) => s.trim()).filter(Boolean),
      opties: String(w.opties ?? "").split(",").map((s) => s.trim()).filter(Boolean),
    };
    const data = {
      evenement_id: evenement.id, editie_id: (w.editie_id as string) || null, code: String(w.code).trim().toUpperCase(), soort: w.soort as string,
      waarde: w.waarde === null || w.waarde === "" ? null : Number(w.waarde), geldig_voor: geldigVoor, max_gebruik: w.max_gebruik === null || w.max_gebruik === "" ? null : Number(w.max_gebruik),
      geldig_van: uitLokaal(w.geldig_van as string), geldig_tot: uitLokaal(w.geldig_tot as string), actief: !!w.actief,
    };
    await mutatie.mutateAsync(() => (codeBewerk?.rij ? supabase.from("kortingscodes").update(data).eq("id", codeBewerk.rij.id) : supabase.from("kortingscodes").insert(data)));
    setCodeBewerk(null);
  };

  const geldigVoorRij = codeBewerk?.rij?.geldig_voor as { ticketsoorten?: string[]; opties?: string[] } | null;
  const codeSoortLabel: Record<string, string> = { percentage: "Percentage korting", bedrag: "Bedrag korting", ticketsoort_zichtbaar: "Ontgrendelt ticketsoort", optie_gratis: "Extra gratis" };

  return (
    <AdminLayout>
      <div className="p-6 space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <Link to="/admin/evenementen" className="text-sm text-muted-foreground inline-flex items-center gap-1 hover:underline"><ArrowLeft className="h-3.5 w-3.5" /> Alle evenementen</Link>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2 mt-1">
              {evenement.titel}
              <Badge variant={evenement.status === "gepubliceerd" ? "default" : "secondary"}>{EVENEMENT_STATUS_LABEL[evenement.status]}</Badge>
            </h1>
            <p className="text-slate-500 mt-1 text-sm">{evenement.organisatoren?.naam} · <a className="underline inline-flex items-center gap-1" href={`/evenementen/${evenement.slug}`} target="_blank" rel="noreferrer">/evenementen/{evenement.slug} <ExternalLink className="h-3 w-3" /></a></p>
          </div>
        </div>

        <Tabs defaultValue="edities">
          <TabsList>
            <TabsTrigger value="edities">Edities en tickets</TabsTrigger>
            <TabsTrigger value="inhoud">Pagina</TabsTrigger>
            <TabsTrigger value="logies">Logies</TabsTrigger>
            <TabsTrigger value="codes">Codes ({codes?.length ?? 0})</TabsTrigger>
            <TabsTrigger value="bestellingen">Bestellingen</TabsTrigger>
          </TabsList>

          <TabsContent value="edities" className="mt-4 space-y-4">
            <div className="flex justify-end">
              <Button onClick={() => setNieuweEditie(true)}><Plus className="h-4 w-4 mr-1" /> Nieuwe editie</Button>
            </div>
            {!edities?.length && <Card className="p-8 text-center text-muted-foreground">Nog geen editie. Een editie is één keer dat het evenement plaatsvindt, met eigen datums, capaciteit en tickets.</Card>}
            {edities?.map((e) => <EditieKaart key={e.id} editie={e} evenementId={evenement.id} />)}
          </TabsContent>

          <TabsContent value="inhoud" className="mt-4">
            <InhoudFormulier evenement={evenement} organisatoren={(organisatoren ?? []).map((o) => ({ value: o.id, label: o.naam }))} onOpslaan={(data) => mutatie.mutateAsync(() => supabase.from("evenementen").update(data).eq("id", evenement.id)).then(() => toast.success("Pagina opgeslagen"))} />
          </TabsContent>

          <TabsContent value="logies" className="mt-4">
            <LogiesTab evenementId={evenement.id} slug={evenement.slug} />
          </TabsContent>

          <TabsContent value="codes" className="mt-4 space-y-4">
            <div className="flex justify-between items-center">
              <p className="text-sm text-muted-foreground">Codes voor korting, voor verborgen ticketsoorten (bijvoorbeeld voor vrijwilligers of partners) of voor een gratis extra. Hoofdletters en spaties maken voor de gast niet uit.</p>
              <Button onClick={() => setCodeBewerk({ rij: null })}><Plus className="h-4 w-4 mr-1" /> Nieuwe code</Button>
            </div>
            <Card>
              {!codes?.length ? <div className="p-8 text-center text-muted-foreground">Geen codes.</div> : (
                <div className="divide-y">
                  {codes.map((c) => (
                    <button type="button" key={c.id} onClick={() => setCodeBewerk({ rij: c })} className={`w-full grid grid-cols-12 gap-2 px-4 py-3 text-left text-sm hover:bg-muted/40 ${c.actief ? "" : "opacity-50"}`}>
                      <div className="col-span-3 font-mono">{c.code}</div>
                      <div className="col-span-4">{codeSoortLabel[c.soort]}{c.soort === "percentage" ? ` ${c.waarde}%` : c.soort === "bedrag" ? ` ${formatEuro(Number(c.waarde))}` : ""}</div>
                      <div className="col-span-3 text-muted-foreground">{c.gebruikt} gebruikt{c.max_gebruik !== null ? ` van ${c.max_gebruik}` : ""}</div>
                      <div className="col-span-2 text-right text-muted-foreground text-xs">{c.editie_id ? "Eén editie" : "Alle edities"}</div>
                    </button>
                  ))}
                </div>
              )}
            </Card>
          </TabsContent>

          <TabsContent value="bestellingen" className="mt-4">
            <BestellingenTab evenementId={evenement.id} slug={evenement.slug} />
          </TabsContent>
        </Tabs>
      </div>

      <FormulierSheet open={nieuweEditie} onOpenChange={setNieuweEditie} titel="Nieuwe editie" omschrijving="Begint als concept; capaciteit en tickets stelt u daarna in."
        velden={[
          { naam: "naam", label: "Naam", type: "text", hulp: "Bijvoorbeeld 'Voorjaar 2027'. Leeg: de datum." },
          { naam: "begin_datum", label: "Begindatum", type: "date", verplicht: true },
          { naam: "eind_datum", label: "Einddatum", type: "date", hulp: "Leeg: één dag." },
        ]}
        waarden={{ naam: "", begin_datum: "", eind_datum: "" }} onOpslaan={slaEditieNieuw} bezig={mutatie.isPending} />

      {codeBewerk && (
        <FormulierSheet open onOpenChange={(o) => !o && setCodeBewerk(null)} titel={codeBewerk.rij ? "Code bewerken" : "Nieuwe code"}
          velden={[
            { naam: "code", label: "Code", type: "text", verplicht: true },
            { naam: "soort", label: "Wat doet de code", type: "select", verplicht: true, opties: Object.entries(codeSoortLabel).map(([value, label]) => ({ value, label })) },
            { naam: "waarde", label: "Waarde", type: "number", stap: "0.01", hulp: "Percentage (bijvoorbeeld 10) of bedrag in euro's; bij de andere soorten leeg." },
            { naam: "editie_id", label: "Alleen voor editie", type: "select", opties: (edities ?? []).map((e) => ({ value: e.id, label: e.naam || e.begin_datum })) },
            { naam: "ticketsoorten", label: "Alleen voor ticketsoorten (id's, komma's)", type: "text", hulp: "Leeg: alle ticketsoorten. Bij 'ontgrendelt ticketsoort' de verborgen soort(en)." },
            { naam: "opties", label: "Alleen voor extra's (id's, komma's)", type: "text", hulp: "Leeg: alle extra's." },
            { naam: "max_gebruik", label: "Maximaal aantal keer te gebruiken", type: "number" },
            { naam: "geldig_van", label: "Geldig vanaf", type: "datetime" },
            { naam: "geldig_tot", label: "Geldig tot", type: "datetime" },
            { naam: "actief", label: "Actief", type: "switch" },
          ]}
          waarden={{
            code: codeBewerk.rij?.code ?? "", soort: codeBewerk.rij?.soort ?? "percentage", waarde: codeBewerk.rij?.waarde === null || codeBewerk.rij?.waarde === undefined ? null : Number(codeBewerk.rij.waarde),
            editie_id: codeBewerk.rij?.editie_id ?? null, ticketsoorten: (geldigVoorRij?.ticketsoorten ?? []).join(", "), opties: (geldigVoorRij?.opties ?? []).join(", "),
            max_gebruik: codeBewerk.rij?.max_gebruik ?? null, geldig_van: naarLokaal(codeBewerk.rij?.geldig_van), geldig_tot: naarLokaal(codeBewerk.rij?.geldig_tot), actief: codeBewerk.rij?.actief ?? true,
          }}
          onOpslaan={slaCode}
          onVerwijderen={codeBewerk.rij ? async () => { await mutatie.mutateAsync(() => supabase.from("kortingscodes").delete().eq("id", codeBewerk.rij!.id)); setCodeBewerk(null); } : undefined}
          bezig={mutatie.isPending} />
      )}
    </AdminLayout>
  );
}

// Bewust buiten InhoudFormulier gedefinieerd: een component binnen een component krijgt bij elke render een
// nieuw type, waardoor React het veld remount en de focus na één teken kwijt is.
type InhoudVelden = {
  titel: string; slug: string; soort: EvenementRow["soort"]; thema: string; status: EvenementRow["status"]; organisator_id: EvenementRow["organisator_id"];
  korte_tekst: string; verhaal: string; quote: string; afbeelding_url: string; inbegrepen: string; niet_inbegrepen: string; faq: string;
  beg_naam: string; beg_rol: string; beg_tekst: string; beg_foto: string; sort_order: EvenementRow["sort_order"];
};

function Veld({ v, zet, k, label, hulp, rows }: { v: InhoudVelden; zet: (k: keyof InhoudVelden, val: string | number) => void; k: keyof InhoudVelden; label: string; hulp?: string; rows?: number }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={`inhoud-${k}`}>{label}</Label>
      {rows ? <Textarea id={`inhoud-${k}`} rows={rows} value={String(v[k] ?? "")} onChange={(e) => zet(k, e.target.value)} /> : <Input id={`inhoud-${k}`} value={String(v[k] ?? "")} onChange={(e) => zet(k, e.target.value)} />}
      {hulp && <p className="text-xs text-muted-foreground">{hulp}</p>}
    </div>
  );
}

function InhoudFormulier({ evenement, organisatoren, onOpslaan }: { evenement: EvenementRow; organisatoren: Array<{ value: string; label: string }>; onOpslaan: (data: Partial<EvenementRow>) => Promise<unknown> }) {
  const verhaal = verhaalUitJson(evenement.verhaal);
  const begeleider = begeleiderUitJson(evenement.begeleider);
  const [v, setV] = useState<InhoudVelden>({
    titel: evenement.titel, slug: evenement.slug, soort: evenement.soort, thema: evenement.thema ?? "", status: evenement.status, organisator_id: evenement.organisator_id,
    korte_tekst: evenement.korte_tekst ?? "", verhaal: verhaalNaarTekst(verhaal), quote: verhaal.quote ?? "", afbeelding_url: evenement.afbeelding_url ?? "",
    inbegrepen: lijstUitJson(evenement.inbegrepen).join("\n"), niet_inbegrepen: lijstUitJson(evenement.niet_inbegrepen).join("\n"), faq: faqNaarTekst(faqUitJson(evenement.faq)),
    beg_naam: begeleider?.naam ?? "", beg_rol: begeleider?.rol ?? "", beg_tekst: begeleider?.tekst ?? "", beg_foto: begeleider?.foto_url ?? "", sort_order: evenement.sort_order,
  });
  const [media, setMedia] = useState<"afbeelding" | "foto" | null>(null);
  const [bezig, setBezig] = useState(false);
  const zet = (k: keyof InhoudVelden, val: string | number) => setV((p) => ({ ...p, [k]: val }));

  const opslaan = async () => {
    setBezig(true);
    try {
      await onOpslaan({
        titel: v.titel.trim(), slug: slugUitTitel(v.slug || v.titel), soort: v.soort, thema: v.thema.trim() || null, status: v.status, organisator_id: v.organisator_id,
        korte_tekst: v.korte_tekst.trim() || null, verhaal: verhaalUitTekst(v.verhaal, v.quote) as unknown as EvenementRow["verhaal"], afbeelding_url: v.afbeelding_url.trim() || null,
        inbegrepen: lijstUitTekst(v.inbegrepen) as unknown as EvenementRow["inbegrepen"], niet_inbegrepen: lijstUitTekst(v.niet_inbegrepen) as unknown as EvenementRow["niet_inbegrepen"],
        faq: faqUitTekst(v.faq) as unknown as EvenementRow["faq"],
        begeleider: (v.beg_naam.trim() ? { naam: v.beg_naam.trim(), rol: v.beg_rol.trim(), tekst: v.beg_tekst.trim(), foto_url: v.beg_foto.trim() || null } : null) as unknown as EvenementRow["begeleider"],
        sort_order: Number(v.sort_order) || 0,
      });
    } finally {
      setBezig(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="p-4 space-y-4">
        <h3 className="font-semibold">Basis</h3>
        <Veld v={v} zet={zet} k="titel" label="Titel" />
        <Veld v={v} zet={zet} k="slug" label="Adres op de site" hulp="Alleen kleine letters, cijfers en koppeltekens. Verander dit niet meer als de pagina gedeeld is." />
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5"><Label>Soort</Label>
            <Select value={v.soort} onValueChange={(x) => zet("soort", x)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{EVENEMENT_SOORTEN.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent></Select></div>
          <div className="space-y-1.5"><Label>Status</Label>
            <Select value={v.status} onValueChange={(x) => zet("status", x)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{Object.entries(EVENEMENT_STATUS_LABEL).map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}</SelectContent></Select></div>
        </div>
        <div className="space-y-1.5"><Label>Organisator</Label>
          <Select value={v.organisator_id} onValueChange={(x) => zet("organisator_id", x)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{organisatoren.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent></Select></div>
        <Veld v={v} zet={zet} k="thema" label="Thema" hulp="Kort, bijvoorbeeld 'Film', 'Fotografie' of 'Hardlopen'." />
        <Veld v={v} zet={zet} k="korte_tekst" label="Korte tekst" rows={2} hulp="Voor het overzicht en het delen op sociale media." />
        <div className="space-y-1.5">
          <Label>Hoofdafbeelding</Label>
          <div className="flex gap-2"><Input value={v.afbeelding_url} onChange={(e) => zet("afbeelding_url", e.target.value)} placeholder="https://…" /><Button type="button" variant="outline" onClick={() => setMedia("afbeelding")}>Kiezen</Button></div>
        </div>
        <Veld v={v} zet={zet} k="sort_order" label="Volgorde in het overzicht" />
      </Card>
      <Card className="p-4 space-y-4">
        <h3 className="font-semibold">Verhaal</h3>
        <Veld v={v} zet={zet} k="verhaal" label="Verhaal" rows={10} hulp="De eerste alinea is de intro onder de kop. Lege regel tussen alinea's." />
        <Veld v={v} zet={zet} k="quote" label="Citaat" hulp="Eén zin van een gast of de begeleider, los uitgelicht." />
        <h3 className="font-semibold pt-2">Praktisch</h3>
        <Veld v={v} zet={zet} k="inbegrepen" label="Inbegrepen" rows={5} hulp="Eén punt per regel." />
        <Veld v={v} zet={zet} k="niet_inbegrepen" label="Niet inbegrepen" rows={3} hulp="Eén punt per regel. De boot staat er standaard al bij in de tekst." />
        <Veld v={v} zet={zet} k="faq" label="Veelgestelde vragen" rows={8} hulp="De vraag op één regel, het antwoord eronder; een lege regel tussen de vragen." />
        <h3 className="font-semibold pt-2">Het gezicht</h3>
        <div className="grid grid-cols-2 gap-4"><Veld v={v} zet={zet} k="beg_naam" label="Naam" /><Veld v={v} zet={zet} k="beg_rol" label="Rol" /></div>
        <Veld v={v} zet={zet} k="beg_tekst" label="Over" rows={3} />
        <div className="space-y-1.5">
          <Label>Foto</Label>
          <div className="flex gap-2"><Input value={v.beg_foto} onChange={(e) => zet("beg_foto", e.target.value)} placeholder="https://…" /><Button type="button" variant="outline" onClick={() => setMedia("foto")}>Kiezen</Button></div>
        </div>
        <div className="flex justify-end pt-2"><Button onClick={opslaan} disabled={bezig}>Pagina opslaan</Button></div>
      </Card>
      <MediaPickerDialog open={media !== null} onOpenChange={(o) => !o && setMedia(null)} onSelect={(url) => { zet(media === "foto" ? "beg_foto" : "afbeelding_url", url); setMedia(null); }} />
    </div>
  );
}
