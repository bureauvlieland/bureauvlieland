import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, Save, RotateCcw } from "lucide-react";
import {
  parseCommissionDefaults,
  type CommissionDefaultPeriod,
  type CommissionDefaults,
} from "@/lib/commissionDefaults";

interface CommissionDefaultsEditorProps {
  value: unknown;
  onSave: (next: CommissionDefaults) => void;
  isSaving?: boolean;
}

/** Bewerkbare regel: percentages als tekst, zodat een half getikt getal niet meteen verdwijnt. */
interface DraftPeriod {
  from: string;
  activity: string;
  lodging: string;
  fb: string;
}

const toDraft = (list: CommissionDefaults): DraftPeriod[] =>
  list.map((p) => ({ from: p.from, activity: String(p.activity), lodging: String(p.lodging), fb: String(p.fb) }));

const pct = (v: string): number | null => {
  const n = Number(v.replace(",", "."));
  return v.trim() !== "" && Number.isFinite(n) && n >= 0 && n <= 100 ? n : null;
};

/** Zet de concepten om; null als een regel niet klopt. */
export function draftToPeriods(draft: DraftPeriod[]): CommissionDefaults | null {
  const out: CommissionDefaultPeriod[] = [];
  for (const d of draft) {
    const activity = pct(d.activity);
    const lodging = pct(d.lodging);
    const fb = pct(d.fb);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d.from) || activity === null || lodging === null || fb === null) return null;
    out.push({ from: d.from, activity, lodging, fb });
  }
  const dates = new Set(out.map((p) => p.from));
  if (dates.size !== out.length) return null;
  return parseCommissionDefaults(out);
}

const PctInput = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => (
  <div className="flex items-center gap-1">
    <Input
      type="number"
      min={0}
      max={100}
      step={0.5}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-20"
    />
    <span className="text-xs text-muted-foreground">%</span>
  </div>
);

export const CommissionDefaultsEditor = ({ value, onSave, isSaving }: CommissionDefaultsEditorProps) => {
  const saved = parseCommissionDefaults(value);
  const [draft, setDraft] = useState<DraftPeriod[]>(toDraft(saved));

  const parsed = draftToPeriods(draft);
  const isDirty = JSON.stringify(parsed) !== JSON.stringify(saved);
  const today = new Date().toISOString().slice(0, 10);

  const update = (index: number, patch: Partial<DraftPeriod>) =>
    setDraft((prev) => prev.map((p, i) => (i === index ? { ...p, ...patch } : p)));

  const addPeriod = () => {
    const last = draft[draft.length - 1];
    const nextYear = `${new Date().getFullYear() + 1}-01-01`;
    setDraft((prev) => [...prev, { from: nextYear, activity: last?.activity ?? "20", lodging: last?.lodging ?? "15", fb: last?.fb ?? "8" }]);
  };

  const removePeriod = (index: number) => setDraft((prev) => prev.filter((_, i) => i !== index));

  const sorted = [...draft].map((p, index) => ({ ...p, index })).sort((a, b) => a.from.localeCompare(b.from));
  const current = parsed ? [...parsed].filter((p) => p.from <= today).pop() ?? parsed[0] : null;

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Per ingangsdatum het percentage voor activiteiten, logies en f&b. Het partnerprofiel gaat altijd voor; deze percentages gelden alleen voor
        partners zonder eigen percentage. De boekingsdatum van het onderdeel (klantakkoord, anders de aanvraag) bepaalt welke periode telt, niet de
        uitvoerings- of factuurdatum.
      </p>

      <div className="rounded-md border">
        <div className="grid grid-cols-[9rem_1fr_1fr_1fr_2.5rem] items-center gap-2 border-b bg-muted/40 px-3 py-2 text-xs font-medium text-muted-foreground">
          <span>Ingangsdatum</span>
          <span>Activiteiten</span>
          <span>Logies (kamer)</span>
          <span>F&amp;B logies</span>
          <span />
        </div>
        {sorted.map((p) => (
          <div
            key={p.index}
            className="grid grid-cols-[9rem_1fr_1fr_1fr_2.5rem] items-center gap-2 border-b px-3 py-2 last:border-b-0"
          >
            <div className="space-y-1">
              <Input
                type="date"
                value={p.from}
                onChange={(e) => update(p.index, { from: e.target.value })}
                className="w-36"
              />
              {current && current.from === p.from && (
                <Badge variant="secondary" className="text-[10px]">geldt nu</Badge>
              )}
            </div>
            <PctInput value={p.activity} onChange={(v) => update(p.index, { activity: v })} />
            <PctInput value={p.lodging} onChange={(v) => update(p.index, { lodging: v })} />
            <PctInput value={p.fb} onChange={(v) => update(p.index, { fb: v })} />
            <Button
              size="icon"
              variant="ghost"
              className="h-8 w-8 text-muted-foreground hover:text-destructive"
              onClick={() => removePeriod(p.index)}
              disabled={draft.length <= 1}
              title="Periode verwijderen"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-2">
        <Button size="sm" variant="outline" onClick={addPeriod}>
          <Plus className="h-4 w-4 mr-1" />
          Periode toevoegen
        </Button>
        <span className="text-[11px] text-muted-foreground">
          F&amp;b geldt voor eten en drinken bij logies (uit de definitieve rekening van de partner); overige extra's volgen het logiespercentage.
        </span>
      </div>

      {!parsed && (
        <p className="text-xs text-destructive">
          Controleer de regels: elke periode heeft een datum en percentages tussen 0 en 100, en geen twee periodes op dezelfde dag.
        </p>
      )}

      {isDirty && parsed && (
        <div className="flex items-center gap-2 pt-2 border-t">
          <Button size="sm" onClick={() => onSave(parsed)} disabled={isSaving}>
            <Save className="h-4 w-4 mr-1" />
            Opslaan
          </Button>
          <Button size="sm" variant="outline" onClick={() => setDraft(toDraft(saved))}>
            <RotateCcw className="h-4 w-4 mr-1" />
            Terugdraaien
          </Button>
          <span className="text-[11px] text-muted-foreground">Wijzigingen nog niet opgeslagen</span>
        </div>
      )}
    </div>
  );
};
