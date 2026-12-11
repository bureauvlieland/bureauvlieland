import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Notice } from "@/components/system";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

/**
 * Datums vastleggen bij een logiesaanvraag uit het korte formulier (december
 * 2026): de klant vult alleen een periode in eigen woorden in, het bureau
 * zet aankomst en vertrek hier vast voordat het offertes uitzet. Werkt ook
 * om bestaande datums aan te passen; het gekoppelde programma krijgt dezelfde
 * datums.
 */
interface EditAccommodationPeriodDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  requestId: string;
  linkedProgramId?: string | null;
  periodText?: string | null;
  nightsRequested?: number | null;
  arrivalDate?: string | null;
  departureDate?: string | null;
  onSaved?: () => void;
}

export const EditAccommodationPeriodDialog = ({
  open,
  onOpenChange,
  requestId,
  linkedProgramId,
  periodText,
  nightsRequested,
  arrivalDate,
  departureDate,
  onSaved,
}: EditAccommodationPeriodDialogProps) => {
  const { toast } = useToast();
  const [arrival, setArrival] = useState(arrivalDate ?? "");
  const [departure, setDeparture] = useState(departureDate ?? "");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setArrival(arrivalDate ?? "");
      setDeparture(departureDate ?? "");
    }
  }, [open, arrivalDate, departureDate]);

  // Vertrek automatisch invullen uit het gevraagde aantal nachten.
  const handleArrival = (value: string) => {
    setArrival(value);
    if (value && !departure && nightsRequested && nightsRequested > 0) {
      const d = new Date(`${value}T00:00:00`);
      d.setDate(d.getDate() + nightsRequested);
      setDeparture(d.toISOString().slice(0, 10));
    }
  };

  const valid = !!arrival && !!departure && departure > arrival;

  const handleSave = async () => {
    if (!valid) return;
    setSaving(true);
    try {
      const { error } = await supabase
        .from("accommodation_requests")
        .update({ arrival_date: arrival, departure_date: departure, updated_at: new Date().toISOString() })
        .eq("id", requestId);
      if (error) throw error;

      if (linkedProgramId) {
        const { error: programError } = await supabase
          .from("program_requests")
          .update({ selected_dates: [arrival, departure], updated_at: new Date().toISOString() })
          .eq("id", linkedProgramId);
        if (programError) console.error("Programma-datums niet bijgewerkt:", programError);
      }

      toast({ title: "Periode vastgelegd" });
      onOpenChange(false);
      onSaved?.();
    } catch (e) {
      console.error("Periode opslaan mislukt:", e);
      toast({ title: "Opslaan mislukt", description: "Probeer het opnieuw.", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Periode vastleggen</DialogTitle>
          <DialogDescription>
            De klant schreef: <q>{periodText?.trim() || "geen periode opgegeven"}</q>
            {nightsRequested ? `, ${nightsRequested} ${nightsRequested === 1 ? "nacht" : "nachten"}` : ""}. Leg aankomst en
            vertrek vast; daarna kunt u offertes uitzetten.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="periode-aankomst">Aankomst</Label>
            <Input id="periode-aankomst" type="date" value={arrival} onChange={(e) => handleArrival(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="periode-vertrek">Vertrek</Label>
            <Input id="periode-vertrek" type="date" value={departure} min={arrival || undefined} onChange={(e) => setDeparture(e.target.value)} />
          </div>
        </div>
        {arrival && departure && !valid && <Notice tone="warning">Vertrek moet na aankomst liggen.</Notice>}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Annuleren
          </Button>
          <Button onClick={handleSave} disabled={!valid || saving}>
            {saving ? "Opslaan…" : "Periode vastleggen"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
