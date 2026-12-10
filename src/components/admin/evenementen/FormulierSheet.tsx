/**
 * Klein formulier in een Sheet voor de beheertabellen van de evenementen-
 * module (pools, ticketsoorten, opties, codes, edities). Eén veldspecificatie
 * per tabel, zodat de schermen op elkaar lijken en snel te bouwen zijn.
 */
import { useEffect, useState } from "react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Trash2 } from "lucide-react";

export type VeldType = "text" | "textarea" | "number" | "date" | "datetime" | "time" | "switch" | "select";

export interface Veld {
  naam: string;
  label: string;
  type: VeldType;
  hulp?: string;
  opties?: Array<{ value: string; label: string }>;
  verplicht?: boolean;
  stap?: string;
  placeholder?: string;
}

export type Waarden = Record<string, string | number | boolean | null>;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  titel: string;
  omschrijving?: string;
  velden: Veld[];
  waarden: Waarden;
  onOpslaan: (w: Waarden) => Promise<void> | void;
  onVerwijderen?: () => Promise<void> | void;
  bezig?: boolean;
}

/** Waarde uit een datetime-local veld naar ISO, en terug. */
export const naarLokaal = (iso: string | null | undefined): string => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
export const uitLokaal = (s: string | null | undefined): string | null => (s ? new Date(s).toISOString() : null);

export function FormulierSheet({ open, onOpenChange, titel, omschrijving, velden, waarden, onOpslaan, onVerwijderen, bezig }: Props) {
  const [w, setW] = useState<Waarden>(waarden);
  const [fout, setFout] = useState<string | null>(null);
  useEffect(() => {
    if (open) {
      setW(waarden);
      setFout(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const zet = (naam: string, v: string | number | boolean | null) => setW((prev) => ({ ...prev, [naam]: v }));

  const opslaan = async () => {
    for (const v of velden) {
      if (v.verplicht && (w[v.naam] === null || w[v.naam] === undefined || w[v.naam] === "")) {
        setFout(`${v.label} is verplicht.`);
        return;
      }
    }
    setFout(null);
    await onOpslaan(w);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{titel}</SheetTitle>
          {omschrijving && <SheetDescription>{omschrijving}</SheetDescription>}
        </SheetHeader>
        <div className="mt-6 space-y-4">
          {velden.map((v) => {
            const id = `veld-${v.naam}`;
            const waarde = w[v.naam];
            return (
              <div key={v.naam} className={v.type === "switch" ? "flex items-center justify-between gap-4" : "space-y-1.5"}>
                <Label htmlFor={id}>{v.label}{v.verplicht ? " *" : ""}</Label>
                {v.type === "switch" ? (
                  <Switch id={id} checked={!!waarde} onCheckedChange={(c) => zet(v.naam, c)} />
                ) : v.type === "textarea" ? (
                  <Textarea id={id} value={String(waarde ?? "")} placeholder={v.placeholder} onChange={(e) => zet(v.naam, e.target.value)} rows={4} />
                ) : v.type === "select" ? (
                  <Select value={String(waarde ?? "")} onValueChange={(val) => zet(v.naam, val === "__leeg" ? null : val)}>
                    <SelectTrigger id={id}><SelectValue placeholder="Kies" /></SelectTrigger>
                    <SelectContent>
                      {!v.verplicht && <SelectItem value="__leeg">Geen</SelectItem>}
                      {(v.opties ?? []).map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                ) : v.type === "number" ? (
                  <Input id={id} type="number" step={v.stap ?? "1"} value={waarde === null || waarde === undefined ? "" : String(waarde)} placeholder={v.placeholder}
                    onChange={(e) => zet(v.naam, e.target.value === "" ? null : Number(e.target.value))} />
                ) : (
                  <Input id={id} type={v.type === "datetime" ? "datetime-local" : v.type} value={String(waarde ?? "")} placeholder={v.placeholder} onChange={(e) => zet(v.naam, e.target.value)} />
                )}
                {v.hulp && <p className="text-xs text-muted-foreground">{v.hulp}</p>}
              </div>
            );
          })}
          {fout && <p className="text-sm text-destructive">{fout}</p>}
          <div className="flex items-center justify-between gap-2 pt-4">
            {onVerwijderen ? (
              <Button type="button" variant="ghost" className="text-destructive" onClick={() => onVerwijderen()} disabled={bezig}>
                <Trash2 className="h-4 w-4 mr-1" /> Verwijderen
              </Button>
            ) : <span />}
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Annuleren</Button>
              <Button type="button" onClick={opslaan} disabled={bezig}>
                {bezig && <Loader2 className="h-4 w-4 mr-1 animate-spin" />} Opslaan
              </Button>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
