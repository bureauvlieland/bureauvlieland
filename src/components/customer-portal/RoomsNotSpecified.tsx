import { BedDouble } from "lucide-react";

/**
 * De accommodatie heeft de kamers niet uitgesplitst. Zeg dat eerlijk en toon
 * waarvoor is geoffreerd: het aantal personen en de gevraagde indeling.
 */
export const RoomsNotSpecified = ({ numberOfGuests, requestedRooms }: { numberOfGuests?: number | null; requestedRooms?: string | null }) => (
  <div className="text-sm space-y-0.5">
    <p className="flex items-center gap-1.5">
      <BedDouble className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      <span>Prijs voor {numberOfGuests ? `${numberOfGuests} personen` : "de hele groep"}{requestedRooms ? `, gevraagd: ${requestedRooms.toLowerCase()}` : ""}</span>
    </p>
    <p className="text-xs text-muted-foreground">De accommodatie heeft de kamers niet uitgesplitst. Vraag het na via "Vraag stellen" als u dit zeker wilt weten.</p>
  </div>
);
