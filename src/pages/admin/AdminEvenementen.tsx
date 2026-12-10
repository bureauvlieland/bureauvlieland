/**
 * Overzicht van evenementen (docs/plan-thematische-reizen.md, fase 1). Per
 * evenement de organisator, de status en de edities; aanmaken opent het
 * detailscherm.
 */
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { PartyPopper, Plus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useEvenementen, useOrganisatoren, useEvenementMutatie } from "@/hooks/useEvenementen";
import { FormulierSheet, type Waarden } from "@/components/admin/evenementen/FormulierSheet";
import { slugUitTitel } from "@/lib/evenementen/inhoud";
import { formatNL, FMT_DAY_SHORT_YEAR } from "@/lib/dateFormat";

export const EVENEMENT_STATUS_LABEL: Record<string, string> = { concept: "Concept", gepubliceerd: "Gepubliceerd", gearchiveerd: "Gearchiveerd" };
export const EVENEMENT_SOORTEN = [
  { value: "festival", label: "Festival" },
  { value: "culinair", label: "Culinair" },
  { value: "sportief", label: "Sportief" },
  { value: "reis", label: "Reis of weekend" },
  { value: "workshop", label: "Workshop" },
  { value: "overig", label: "Overig" },
];

export default function AdminEvenementen() {
  const navigate = useNavigate();
  const { data: evenementen, isLoading } = useEvenementen();
  const { data: organisatoren } = useOrganisatoren();
  const mutatie = useEvenementMutatie(undefined);
  const [nieuw, setNieuw] = useState(false);

  const bureau = organisatoren?.find((o) => o.slug === "bureau-vlieland") ?? organisatoren?.[0];

  const aanmaken = async (w: Waarden) => {
    const titel = String(w.titel ?? "").trim();
    const slug = String(w.slug ?? "").trim() || slugUitTitel(titel);
    const { data, error } = await supabase
      .from("evenementen")
      .insert({ titel, slug, soort: String(w.soort ?? "overig"), organisator_id: String(w.organisator_id ?? bureau?.id), korte_tekst: (w.korte_tekst as string) || null })
      .select("id")
      .single();
    if (error) {
      toast.error("Aanmaken mislukt", { description: error.message });
      return;
    }
    await mutatie.mutateAsync(async () => ({ error: null }));
    setNieuw(false);
    navigate(`/admin/evenementen/${data.id}`);
  };

  return (
    <AdminLayout>
      <div className="p-6 space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <PartyPopper className="h-6 w-6" /> Evenementen
            </h1>
            <p className="text-slate-500 mt-1 text-sm">
              Evenementen met edities, tickets en extra's die gasten op de site bestellen. Een evenement staat pas op de site als het gepubliceerd is en een editie open staat.
            </p>
          </div>
          <Button onClick={() => setNieuw(true)}><Plus className="h-4 w-4 mr-1" /> Nieuw evenement</Button>
        </div>

        <Card>
          {isLoading ? (
            <div className="p-4 space-y-2">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
          ) : !evenementen?.length ? (
            <div className="p-8 text-center text-muted-foreground">Nog geen evenementen. Maak het eerste aan.</div>
          ) : (
            <div className="divide-y">
              <div className="grid grid-cols-12 gap-2 px-4 py-2 text-xs uppercase tracking-wide text-muted-foreground bg-muted/40">
                <div className="col-span-4">Evenement</div>
                <div className="col-span-2">Organisator</div>
                <div className="col-span-2">Status</div>
                <div className="col-span-4">Edities</div>
              </div>
              {evenementen.map((e) => {
                const edities = [...e.edities].sort((a, b) => a.begin_datum.localeCompare(b.begin_datum));
                return (
                  <Link key={e.id} to={`/admin/evenementen/${e.id}`} className="grid grid-cols-12 gap-2 px-4 py-3 hover:bg-muted/40 transition-colors items-center">
                    <div className="col-span-4">
                      <div className="font-medium">{e.titel}</div>
                      <div className="text-xs text-muted-foreground">/evenementen/{e.slug}</div>
                    </div>
                    <div className="col-span-2 text-sm">{e.organisatoren?.naam ?? "–"}</div>
                    <div className="col-span-2"><Badge variant={e.status === "gepubliceerd" ? "default" : "secondary"}>{EVENEMENT_STATUS_LABEL[e.status] ?? e.status}</Badge></div>
                    <div className="col-span-4 text-sm text-muted-foreground">
                      {edities.length === 0 ? "Geen edities" : edities.map((d) => `${formatNL(new Date(d.begin_datum), FMT_DAY_SHORT_YEAR)} (${d.status})`).join(", ")}
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      <FormulierSheet
        open={nieuw}
        onOpenChange={setNieuw}
        titel="Nieuw evenement"
        omschrijving="Titel en soort; de rest vult u in op het detailscherm."
        velden={[
          { naam: "titel", label: "Titel", type: "text", verplicht: true },
          { naam: "slug", label: "Adres op de site", type: "text", hulp: "Leeg laten om uit de titel af te leiden. Alleen kleine letters, cijfers en koppeltekens." },
          { naam: "soort", label: "Soort", type: "select", opties: EVENEMENT_SOORTEN, verplicht: true },
          { naam: "organisator_id", label: "Organisator", type: "select", verplicht: true, opties: (organisatoren ?? []).map((o) => ({ value: o.id, label: o.naam })) },
          { naam: "korte_tekst", label: "Korte tekst", type: "textarea", hulp: "Eén of twee zinnen voor het overzicht en het delen op sociale media." },
        ]}
        waarden={{ titel: "", slug: "", soort: "overig", organisator_id: bureau?.id ?? null, korte_tekst: "" }}
        onOpslaan={aanmaken}
      />
    </AdminLayout>
  );
}
