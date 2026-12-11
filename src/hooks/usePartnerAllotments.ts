/**
 * Allotments van een logiespartner in het portaal (fase 2): ophalen en
 * beantwoorden via de edge function `partner-allotments`, op het partnertoken.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { usePartnerPortal } from "@/hooks/usePartnerPortal";
import { reportError } from "@/lib/errorReporting";

const FUNCTIONS_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1`;
const headers = { "Content-Type": "application/json", apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY };

export interface PartnerVerzoek {
  id: string;
  evenement_id: string;
  titel: string;
  bericht: string | null;
  releasedatum: string | null;
  status: string;
  berichten: Array<{ van: string; tekst: string; at: string }>;
  verzonden_at: string | null;
  beantwoord_at: string | null;
  created_at: string;
  evenementen: { id: string; titel: string; slug: string } | null;
}

export interface PartnerKamerlijstRij {
  bestelling_id: string;
  nummer: string;
  koper_naam: string;
  koper_email: string;
  koper_telefoon: string | null;
  personen: number;
  bezetting: string | null;
  kamers: number;
  aankomst: string | null;
  vertrek: string | null;
  nachten: number | null;
  dieet: string | null;
  opmerkingen: string | null;
  namen: string | null;
}

export interface PartnerAllotment {
  id: string;
  verzoek_id: string | null;
  editie_id: string;
  kamertype: string;
  max_bezetting: number;
  aantal_gevraagd: number;
  aantal: number;
  prijs_per_nacht: number | null;
  bijdrage_pp: number;
  toeslag_eenpersoons: number;
  verlenging_prijs_per_nacht: number | null;
  max_extra_nachten: number;
  verzorging: string;
  aankomst: string;
  vertrek: string;
  releasedatum: string | null;
  status: string;
  bericht_partner: string | null;
  beantwoord_at: string | null;
  kamerlijst_verzonden_at: string | null;
  edities: { id: string; naam: string | null; begin_datum: string; eind_datum: string; evenementen: { id: string; titel: string } | null } | null;
  stand: { verkocht: number; gereserveerd: number };
  kamerlijstZichtbaar: boolean;
  kamerlijst: PartnerKamerlijstRij[] | null;
}

export interface PartnerAllotmentsData {
  verzoeken: PartnerVerzoek[];
  allotments: PartnerAllotment[];
}

export interface AllotmentAntwoord {
  allotmentId: string;
  antwoord: "toezeggen" | "aanpassen" | "weigeren";
  aantal?: number | null;
  bijdragePp?: number | null;
  toeslagEenpersoons?: number | null;
  bericht?: string | null;
}

async function roep<T>(body: Record<string, unknown>): Promise<T> {
  const response = await fetch(`${FUNCTIONS_URL}/partner-allotments`, { method: "POST", headers, body: JSON.stringify(body) });
  const data = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) throw new Error(data.error ?? `Kon de allotments niet laden (${response.status})`);
  return data;
}

export const partnerAllotmentsKey = (token: string) => ["partner-allotments", token] as const;

export function usePartnerAllotments() {
  const { partnerToken, isDemo } = usePartnerPortal();
  const query = useQuery({
    queryKey: partnerAllotmentsKey(partnerToken),
    queryFn: () => roep<PartnerAllotmentsData>({ token: partnerToken, actie: "ophalen" }),
    enabled: !isDemo && Boolean(partnerToken),
    staleTime: 30_000,
  });
  if (query.error) reportError(query.error, { where: "usePartnerAllotments" });
  return { ...query, isDemo, data: isDemo ? { verzoeken: [], allotments: [] } : query.data };
}

export function useBeantwoordAllotment() {
  const { partnerToken } = usePartnerPortal();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (antwoord: AllotmentAntwoord) => roep<{ ok: true; status: string }>({ token: partnerToken, actie: "beantwoorden", ...antwoord }),
    onSuccess: () => qc.invalidateQueries({ queryKey: partnerAllotmentsKey(partnerToken) }),
  });
}
