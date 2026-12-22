import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Save } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAppSettings } from "@/hooks/useAppSettings";
import { nextCommissionPeriod } from "@/lib/commissionDefaults";
import { format } from "date-fns";
import { nl } from "date-fns/locale";
import { reportError } from "@/lib/errorReporting";
import { toast } from "sonner";
import { parsePct, rowUpdate, type CommissionGridDraft as Draft, type CommissionGridRow as Row } from "@/lib/partnerCommissionGrid";

/**
 * Commissie per partner in één raster (vraag Erwin 22 december 2026,
 * docs/plan-partnerafspraken-commissie.md). Dezelfde velden als het
 * partnerprofiel: activiteiten, normtarief bijlage A, logies, f&b, extra's.
 * Leeg = volgt de standaard; de placeholder toont de standaard van vandaag.
 * Opslaan per rij, alleen rijen die veranderd zijn.
 */

const NORM_OPTIONS = [
  { value: "default", label: "Algemeen" },
  { value: "15", label: "Boot, catering, vervoer 15%" },
  { value: "25", label: "Exclusiviteit 25%" },
];

const toDraft = (r: Row): Draft => ({
  commission_percentage: r.commission_percentage == null ? "" : String(r.commission_percentage),
  accommodation_commission_percentage: r.accommodation_commission_percentage == null ? "" : String(r.accommodation_commission_percentage),
  fb_commission_percentage: r.fb_commission_percentage == null ? "" : String(r.fb_commission_percentage),
  extras_commission_percentage: r.extras_commission_percentage == null ? "" : String(r.extras_commission_percentage),
  standard: r.standard_commission_percentage == null ? "default" : String(r.standard_commission_percentage),
});

const isActivity = (t: string | null) => t === "activity_provider" || t === "both" || !t;
const isAccommodation = (t: string | null) => t === "accommodation" || t === "both";

export function PartnerCommissionGrid() {
  const qc = useQueryClient();
  const { getDefaultCommissionRate, commissionDefaults } = useAppSettings();
  const vandaag = new Date().toISOString().slice(0, 10);
  const volgende = nextCommissionPeriod(commissionDefaults, vandaag);
  const standaard = (a: number, l: number, f: number) => `activiteiten ${a}%, logies ${l}%, f&b ${f}%`;

  const { data: rows = [], isLoading } = useQuery({
    queryKey: ["partner-commission-grid"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("partners")
        .select("id, name, partner_type, commission_percentage, accommodation_commission_percentage, fb_commission_percentage, extras_commission_percentage, standard_commission_percentage")
        .eq("is_active", true)
        .order("name");
      if (error) throw error;
      return (data ?? []) as Row[];
    },
  });

  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  useEffect(() => {
    setDrafts(Object.fromEntries(rows.map((r) => [r.id, toDraft(r)])));
  }, [rows]);

  const save = useMutation({
    mutationFn: async ({ id, update }: { id: string; update: Partial<Row> }) => {
      const { error } = await supabase.from("partners").update(update).eq("id", id);
      if (error) throw error;
    },
    onSuccess: (_d, v) => {
      toast.success(`Commissie opgeslagen voor ${rows.find((r) => r.id === v.id)?.name ?? v.id}`);
      void qc.invalidateQueries({ queryKey: ["partner-commission-grid"] });
      void qc.invalidateQueries({ queryKey: ["partners"] });
    },
    onError: (e) => {
      reportError(e, { where: "PartnerCommissionGrid: opslaan" });
      toast.error("Opslaan mislukt");
    },
  });

  const status = useMemo(() => {
    const out: Record<string, "clean" | "dirty" | "invalid"> = {};
    for (const r of rows) {
      const d = drafts[r.id];
      if (!d) continue;
      const u = rowUpdate(r, d);
      out[r.id] = u === undefined ? "invalid" : u === null ? "clean" : "dirty";
    }
    return out;
  }, [rows, drafts]);

  const update = (id: string, patch: Partial<Draft>) => setDrafts((d) => ({ ...d, [id]: { ...d[id], ...patch } }));

  const placeholder = (kind: "activity" | "lodging" | "fb", row: Row) => {
    if (kind === "fb") return String(row.extras_commission_percentage ?? row.accommodation_commission_percentage ?? getDefaultCommissionRate("fb"));
    return String(getDefaultCommissionRate(kind));
  };

  if (isLoading) return <p className="text-sm text-muted-foreground">Partners laden…</p>;

  const kolom = "grid grid-cols-[minmax(12rem,1.4fr)_5.5rem_11rem_5.5rem_5.5rem_5.5rem_5.5rem] items-center gap-2 px-3 py-2";

  return (
    <div className="space-y-3">
      <div>
        <p className="text-base font-medium">Commissie per partner</p>
        <p className="text-sm text-muted-foreground">
          Wat elke partner werkelijk betaalt; dit rekent mee.
          {volgende
            ? ` De norm vanaf ${format(new Date(volgende.from), "d MMMM yyyy", { locale: nl })} (bijlage A en B): activiteiten ${volgende.activity}%, boottochten, catering en vervoer 15%, logies ${volgende.lodging}%, extra's en f&b ${volgende.fb}%. Een leeg veld volgt die norm; tot die datum geldt voor een leeg veld ${standaard(getDefaultCommissionRate("activity"), getDefaultCommissionRate("lodging"), getDefaultCommissionRate("fb"))}.`
            : ` Een leeg veld volgt de standaard: ${standaard(getDefaultCommissionRate("activity"), getDefaultCommissionRate("lodging"), getDefaultCommissionRate("fb"))}.`}{" "}
          De kolom Normtarief zegt welke categorie uit bijlage A voor de partner geldt; het rekent niet mee. Het portaal toont bij Afspraken het verschil tussen de norm en wat is afgesproken.
        </p>
      </div>
      <div className="overflow-x-auto rounded-md border">
        <div className={`${kolom} border-b bg-muted/40 text-xs font-medium text-muted-foreground`}>
          <span>Partner</span>
          <span>Activiteiten</span>
          <span>Normtarief</span>
          <span>Logies</span>
          <span>F&amp;b</span>
          <span>Extra's</span>
          <span />
        </div>
        {rows.map((r) => {
          const d = drafts[r.id];
          if (!d) return null;
          const st = status[r.id];
          const act = isActivity(r.partner_type);
          const acc = isAccommodation(r.partner_type);
          return (
            <div key={r.id} className={`${kolom} border-b last:border-b-0 ${st === "dirty" ? "bg-amber-50/60" : ""}`}>
              <div className="min-w-0">
                <p className="truncate text-sm">{r.name}</p>
                <p className="text-[11px] text-muted-foreground">
                  {r.partner_type === "both" ? "Activiteiten en logies" : acc ? "Logies" : "Activiteiten"}
                </p>
              </div>
              <PctInput value={d.commission_percentage} placeholder={placeholder("activity", r)} disabled={!act} onChange={(v) => update(r.id, { commission_percentage: v })} />
              {act ? (
                <Select value={d.standard} onValueChange={(v) => update(r.id, { standard: v })}>
                  <SelectTrigger className="h-8 text-xs" aria-label={`Normtarief ${r.name}`}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {NORM_OPTIONS.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <span className="text-xs text-muted-foreground">–</span>
              )}
              <PctInput value={d.accommodation_commission_percentage} placeholder={placeholder("lodging", r)} disabled={!acc} onChange={(v) => update(r.id, { accommodation_commission_percentage: v })} />
              <PctInput value={d.fb_commission_percentage} placeholder={placeholder("fb", r)} disabled={!acc} onChange={(v) => update(r.id, { fb_commission_percentage: v })} />
              <PctInput value={d.extras_commission_percentage} placeholder={String(r.accommodation_commission_percentage ?? getDefaultCommissionRate("lodging"))} disabled={!acc} onChange={(v) => update(r.id, { extras_commission_percentage: v })} />
              <div className="flex justify-end">
                {st === "invalid" ? (
                  <Badge variant="destructive" className="text-[10px]">0 tot 100</Badge>
                ) : (
                  <Button
                    size="sm"
                    variant={st === "dirty" ? "default" : "ghost"}
                    disabled={st !== "dirty" || save.isPending}
                    aria-label={`Opslaan ${r.name}`}
                    onClick={() => {
                      const u = rowUpdate(r, d);
                      if (u) save.mutate({ id: r.id, update: u });
                    }}
                  >
                    {save.isPending && save.variables?.id === r.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function PctInput({ value, placeholder, disabled, onChange }: { value: string; placeholder: string; disabled?: boolean; onChange: (v: string) => void }) {
  return (
    <div className="flex items-center gap-1">
      <Input
        inputMode="decimal"
        value={disabled ? "" : value}
        placeholder={disabled ? "" : placeholder}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className="h-8 w-16 text-right text-sm"
      />
      <span className="text-xs text-muted-foreground">%</span>
    </div>
  );
}
