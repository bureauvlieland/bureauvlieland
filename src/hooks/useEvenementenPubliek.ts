/**
 * Publieke kant van de evenementenmodule: wat de site leest via de views
 * `evenementen_publiek`, `edities_publiek`, `ticketsoorten_publiek`,
 * `capaciteitspools_publiek`, `opties_publiek` en `allotments_publiek` (anon
 * leesbaar) en de verkoopstand via `editie_verkoopstand`. Bestellen loopt via
 * edge functions.
 */
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { standenUitRijen } from "@/lib/evenementen/standen";
import type { Allotment, Optie, Pool, Ticketsoort, Verzorging } from "@/lib/evenementen/types";

type V = Database["public"]["Views"];
export type EvenementPubliek = V["evenementen_publiek"]["Row"];
export type EditiePubliek = V["edities_publiek"]["Row"];
export type TicketsoortPubliek = V["ticketsoorten_publiek"]["Row"];
export type OptiePubliek = V["opties_publiek"]["Row"];
export type PoolPubliek = V["capaciteitspools_publiek"]["Row"];
export type AllotmentPubliek = V["allotments_publiek"]["Row"];

export function useEvenementenPubliek() {
  return useQuery({
    queryKey: ["evenementen-publiek"],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const [ev, ed] = await Promise.all([
        supabase.from("evenementen_publiek").select("*").order("sort_order").order("titel"),
        supabase.from("edities_publiek").select("*").order("begin_datum"),
      ]);
      if (ev.error) throw ev.error;
      if (ed.error) throw ed.error;
      const edities = (ed.data ?? []) as EditiePubliek[];
      return ((ev.data ?? []) as EvenementPubliek[]).map((e) => ({ ...e, edities: edities.filter((d) => d.evenement_id === e.id) }));
    },
  });
}

export function useEvenementPubliek(slug: string | undefined) {
  return useQuery({
    queryKey: ["evenement-publiek", slug],
    enabled: !!slug,
    queryFn: async () => {
      const { data, error } = await supabase.from("evenementen_publiek").select("*").eq("slug", slug!).maybeSingle();
      if (error) throw error;
      if (!data) return null;
      const ev = data as EvenementPubliek;
      const { data: edities, error: e2 } = await supabase.from("edities_publiek").select("*").eq("evenement_id", ev.id!).order("begin_datum");
      if (e2) throw e2;
      return { ...ev, edities: (edities ?? []) as EditiePubliek[] };
    },
  });
}

export interface EditieCatalogus {
  ticketsoorten: Ticketsoort[];
  opties: Optie[];
  pools: Pool[];
  allotments: Allotment[];
  standen: ReturnType<typeof standenUitRijen>;
  ruw: { ticketsoorten: TicketsoortPubliek[]; opties: OptiePubliek[]; allotments: AllotmentPubliek[] };
}

export const ticketsoortUitView = (t: TicketsoortPubliek): Ticketsoort => ({
  id: t.id!, naam: t.naam!, prijs: Number(t.prijs), btwTarief: Number(t.btw_tarief), poolId: t.pool_id, maximum: t.maximum,
  verkoopOpen: t.verkoop_open, verkoopSluit: t.verkoop_sluit, minPerBestelling: t.min_per_bestelling ?? 1, maxPerBestelling: t.max_per_bestelling ?? 10,
  zichtbaarheid: "openbaar", bevatLogies: !!t.bevat_logies, nachten: t.nachten,
});

export const optieUitView = (o: OptiePubliek): Optie => ({
  id: o.id!, naam: o.naam!, prijs: Number(o.prijs), btwTarief: Number(o.btw_tarief), per: o.per === "bestelling" ? "bestelling" : "persoon", poolId: o.pool_id, alleenMetCode: false,
});

const VERZORGINGEN: Verzorging[] = ["logies", "logies_ontbijt", "halfpension"];

export const allotmentUitView = (a: AllotmentPubliek): Allotment => ({
  id: a.id, partnerId: a.partner_id, partnerNaam: a.partner_naam, kamertype: a.kamertype, maxBezetting: a.max_bezetting, aantal: a.aantal,
  bijdragePp: Number(a.bijdrage_pp), toeslagEenpersoons: Number(a.toeslag_eenpersoons), verlengingPrijsPerNacht: a.verlenging_prijs_per_nacht === null ? null : Number(a.verlenging_prijs_per_nacht),
  maxExtraNachten: a.max_extra_nachten, btwTarief: Number(a.btw_tarief), verzorging: VERZORGINGEN.includes(a.verzorging as Verzorging) ? (a.verzorging as Verzorging) : "logies_ontbijt",
  aankomst: a.aankomst, vertrek: a.vertrek, releasedatum: a.releasedatum,
});

export function useEditieCatalogus(editieId: string | undefined) {
  return useQuery({
    queryKey: ["editie-catalogus", editieId],
    enabled: !!editieId,
    staleTime: 30_000,
    queryFn: async (): Promise<EditieCatalogus> => {
      const [soorten, opties, pools, allotments, standen] = await Promise.all([
        supabase.from("ticketsoorten_publiek").select("*").eq("editie_id", editieId!).order("sort_order"),
        supabase.from("opties_publiek").select("*").eq("editie_id", editieId!).order("sort_order"),
        supabase.from("capaciteitspools_publiek").select("*").eq("editie_id", editieId!),
        supabase.from("allotments_publiek").select("*").eq("editie_id", editieId!).order("partner_naam").order("bijdrage_pp"),
        supabase.rpc("editie_verkoopstand", { p_editie_id: editieId! }),
      ]);
      for (const r of [soorten, opties, pools, allotments, standen]) if (r.error) throw r.error;
      const ts = (soorten.data ?? []) as TicketsoortPubliek[];
      const op = (opties.data ?? []) as OptiePubliek[];
      const al = (allotments.data ?? []) as AllotmentPubliek[];
      return {
        ticketsoorten: ts.map(ticketsoortUitView),
        opties: op.map(optieUitView),
        pools: ((pools.data ?? []) as PoolPubliek[]).map((p) => ({ id: p.id!, naam: p.naam!, maximum: Number(p.maximum), buffer: Number(p.buffer) })),
        allotments: al.map(allotmentUitView),
        standen: standenUitRijen(standen.data ?? []),
        ruw: { ticketsoorten: ts, opties: op, allotments: al },
      };
    },
  });
}

/** Alle edities van alle evenementen met hun pools en standen, voor de statuspil in het overzicht. */
export function useEditieStanden(editieIds: string[]) {
  return useQuery({
    queryKey: ["editie-standen", editieIds.join(",")],
    enabled: editieIds.length > 0,
    staleTime: 60_000,
    queryFn: async () => {
      const { data: pools, error } = await supabase.from("capaciteitspools_publiek").select("*").in("editie_id", editieIds);
      if (error) throw error;
      const standen = await Promise.all(editieIds.map(async (id) => {
        const { data } = await supabase.rpc("editie_verkoopstand", { p_editie_id: id });
        return [id, standenUitRijen(data ?? [])] as const;
      }));
      return {
        pools: ((pools ?? []) as PoolPubliek[]).map((p) => ({ editieId: p.editie_id!, pool: { id: p.id!, naam: p.naam!, maximum: Number(p.maximum), buffer: Number(p.buffer) } })),
        standen: new Map(standen),
      };
    },
  });
}
