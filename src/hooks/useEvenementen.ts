/**
 * Beheer van evenementen, edities en bestellingen
 * (docs/plan-thematische-reizen.md, fase 1). Alles achter `is_admin`-RLS;
 * acties op een bestelling lopen via de edge function `bestelling-beheren`.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { standenUitRijen } from "@/lib/evenementen/standen";

type T = Database["public"]["Tables"];
export type OrganisatorRow = T["organisatoren"]["Row"];
export type EvenementRow = T["evenementen"]["Row"];
export type EvenementInsert = T["evenementen"]["Insert"];
export type EditieRow = T["edities"]["Row"];
export type EditieInsert = T["edities"]["Insert"];
export type PoolRow = T["capaciteitspools"]["Row"];
export type TicketsoortRow = T["ticketsoorten"]["Row"];
export type OptieRow = T["opties"]["Row"];
export type KortingscodeRow = T["kortingscodes"]["Row"];
export type BestellingRow = T["bestellingen"]["Row"];
export type BestelregelRow = T["bestelregels"]["Row"];
export type TicketRow = T["tickets"]["Row"];
export type BetalingRow = T["betalingen"]["Row"];
export type AllotmentRow = T["allotments"]["Row"];
export type AllotmentverzoekRow = T["allotmentverzoeken"]["Row"];
export type KamerlijstRij = Database["public"]["Functions"]["allotment_kamerlijst"]["Returns"][number];

export const EVENEMENTEN_KEY = ["evenementen"];
const editiesKey = (evenementId: string) => ["edities", evenementId];
const onderdelenKey = (editieId: string) => ["editie-onderdelen", editieId];
const codesKey = (evenementId: string) => ["kortingscodes", evenementId];
const bestellingenKey = (evenementId: string) => ["bestellingen", evenementId];
const allotmentsKey = (evenementId: string) => ["allotments", evenementId];

export function useOrganisatoren() {
  return useQuery({
    queryKey: ["organisatoren"],
    queryFn: async () => {
      const { data, error } = await supabase.from("organisatoren").select("*").order("naam");
      if (error) throw error;
      return (data ?? []) as OrganisatorRow[];
    },
  });
}

export function useEvenementen() {
  return useQuery({
    queryKey: EVENEMENTEN_KEY,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("evenementen")
        .select("*, organisatoren(naam), edities(id, status, begin_datum, eind_datum)")
        .order("sort_order")
        .order("titel");
      if (error) throw error;
      return (data ?? []) as Array<EvenementRow & { organisatoren: { naam: string } | null; edities: Array<Pick<EditieRow, "id" | "status" | "begin_datum" | "eind_datum">> }>;
    },
  });
}

export function useEvenement(id: string | undefined) {
  return useQuery({
    queryKey: [...EVENEMENTEN_KEY, id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase.from("evenementen").select("*, organisatoren(*)").eq("id", id!).maybeSingle();
      if (error) throw error;
      return data as (EvenementRow & { organisatoren: OrganisatorRow | null }) | null;
    },
  });
}

export function useEdities(evenementId: string | undefined) {
  return useQuery({
    queryKey: editiesKey(evenementId ?? ""),
    enabled: !!evenementId,
    queryFn: async () => {
      const { data, error } = await supabase.from("edities").select("*").eq("evenement_id", evenementId!).order("begin_datum", { ascending: false });
      if (error) throw error;
      return (data ?? []) as EditieRow[];
    },
  });
}

export interface EditieOnderdelen {
  pools: PoolRow[];
  ticketsoorten: TicketsoortRow[];
  opties: OptieRow[];
  standen: ReturnType<typeof standenUitRijen>;
}

export function useEditieOnderdelen(editieId: string | undefined) {
  return useQuery({
    queryKey: onderdelenKey(editieId ?? ""),
    enabled: !!editieId,
    queryFn: async (): Promise<EditieOnderdelen> => {
      const [pools, soorten, opties, standen] = await Promise.all([
        supabase.from("capaciteitspools").select("*").eq("editie_id", editieId!).order("sort_order"),
        supabase.from("ticketsoorten").select("*").eq("editie_id", editieId!).order("sort_order"),
        supabase.from("opties").select("*").eq("editie_id", editieId!).order("sort_order"),
        supabase.rpc("editie_verkoopstand", { p_editie_id: editieId! }),
      ]);
      for (const r of [pools, soorten, opties, standen]) if (r.error) throw r.error;
      return {
        pools: (pools.data ?? []) as PoolRow[],
        ticketsoorten: (soorten.data ?? []) as TicketsoortRow[],
        opties: (opties.data ?? []) as OptieRow[],
        standen: standenUitRijen(standen.data ?? []),
      };
    },
  });
}

export function useKortingscodes(evenementId: string | undefined) {
  return useQuery({
    queryKey: codesKey(evenementId ?? ""),
    enabled: !!evenementId,
    queryFn: async () => {
      const { data, error } = await supabase.from("kortingscodes").select("*").eq("evenement_id", evenementId!).order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as KortingscodeRow[];
    },
  });
}

export type BestellingMetRegels = BestellingRow & {
  bestelregels: BestelregelRow[];
  tickets: TicketRow[];
  betalingen: BetalingRow[];
  edities: { naam: string | null; begin_datum: string } | null;
};

export function useBestellingen(evenementId: string | undefined) {
  return useQuery({
    queryKey: bestellingenKey(evenementId ?? ""),
    enabled: !!evenementId,
    queryFn: async () => {
      const { data: edities, error: e1 } = await supabase.from("edities").select("id").eq("evenement_id", evenementId!);
      if (e1) throw e1;
      const ids = (edities ?? []).map((e) => e.id);
      if (!ids.length) return [] as BestellingMetRegels[];
      const { data, error } = await supabase
        .from("bestellingen")
        .select("*, bestelregels(*), tickets(*), betalingen(*), edities(naam, begin_datum)")
        .in("editie_id", ids)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as BestellingMetRegels[];
    },
  });
}

/** Generieke opslag voor de kleine tabellen van een editie; ongeldigt alles van het evenement. */
export function useEvenementMutatie(evenementId: string | undefined) {
  const qc = useQueryClient();
  const ongeldig = () => {
    qc.invalidateQueries({ queryKey: EVENEMENTEN_KEY });
    if (evenementId) {
      qc.invalidateQueries({ queryKey: editiesKey(evenementId) });
      qc.invalidateQueries({ queryKey: codesKey(evenementId) });
      qc.invalidateQueries({ queryKey: bestellingenKey(evenementId) });
      qc.invalidateQueries({ queryKey: allotmentsKey(evenementId) });
    }
    qc.invalidateQueries({ queryKey: ["editie-onderdelen"] });
  };
  return useMutation({
    mutationFn: async (fn: () => PromiseLike<{ error: { message: string } | null }>) => {
      const { error } = await fn();
      if (error) throw new Error(error.message);
    },
    onSuccess: ongeldig,
    onError: (e: Error) => toast.error("Opslaan mislukt", { description: e.message }),
  });
}

/** Een editie kopiëren met pools, ticketsoorten en opties; bestellingen en codes niet. */
export async function kopieerEditie(bron: EditieRow, onderdelen: EditieOnderdelen, nieuweBegin: string): Promise<string> {
  const dagen = Math.round((new Date(nieuweBegin).getTime() - new Date(bron.begin_datum).getTime()) / 86_400_000);
  const schuif = (d: string | null) => {
    if (!d) return null;
    const x = new Date(`${d}T12:00:00Z`);
    x.setUTCDate(x.getUTCDate() + dagen);
    return x.toISOString().slice(0, 10);
  };
  const { data: editie, error } = await supabase
    .from("edities")
    .insert({
      evenement_id: bron.evenement_id,
      naam: bron.naam,
      begin_datum: nieuweBegin,
      eind_datum: schuif(bron.eind_datum)!,
      status: "concept",
      min_deelnemers: bron.min_deelnemers,
      schema: [],
      doeksen_tekst: bron.doeksen_tekst,
      vraag_boot: bron.vraag_boot,
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  const poolMap = new Map<string, string>();
  for (const p of onderdelen.pools) {
    const { data, error: e } = await supabase.from("capaciteitspools").insert({ editie_id: editie.id, naam: p.naam, maximum: p.maximum, buffer: p.buffer, sort_order: p.sort_order }).select("id").single();
    if (e) throw new Error(e.message);
    poolMap.set(p.id, data.id);
  }
  if (onderdelen.ticketsoorten.length) {
    const { error: e } = await supabase.from("ticketsoorten").insert(onderdelen.ticketsoorten.map((t) => ({
      editie_id: editie.id, naam: t.naam, omschrijving: t.omschrijving, prijs: t.prijs, btw_tarief: t.btw_tarief,
      pool_id: t.pool_id ? poolMap.get(t.pool_id) ?? null : null, maximum: t.maximum, min_per_bestelling: t.min_per_bestelling, max_per_bestelling: t.max_per_bestelling,
      zichtbaarheid: t.zichtbaarheid, bevat_logies: t.bevat_logies, nachten: t.nachten, aankomst_standaard: schuif(t.aankomst_standaard), vertrek_standaard: schuif(t.vertrek_standaard),
      annuleringsregels: t.annuleringsregels, actief: t.actief, sort_order: t.sort_order,
    })));
    if (e) throw new Error(e.message);
  }
  if (onderdelen.opties.length) {
    const { error: e } = await supabase.from("opties").insert(onderdelen.opties.map((o) => ({
      editie_id: editie.id, naam: o.naam, omschrijving: o.omschrijving, prijs: o.prijs, btw_tarief: o.btw_tarief, per: o.per,
      pool_id: o.pool_id ? poolMap.get(o.pool_id) ?? null : null, block_id: o.block_id, dag: schuif(o.dag), tijd: o.tijd, alleen_met_code: o.alleen_met_code, actief: o.actief, sort_order: o.sort_order,
    })));
    if (e) throw new Error(e.message);
  }
  return editie.id;
}

export type BestellingActie = "betaling_ontvangen" | "annuleren" | "terugbetalen" | "herinneren";

export function useBestellingActie(evenementId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { bestellingId: string; actie: BestellingActie; reden?: string; bedrag?: number; kenmerk?: string }) => {
      const { data, error } = await supabase.functions.invoke("bestelling-beheren", { body: input });
      if (error) throw new Error(error.message);
      if (data?.error) throw new Error(data.error);
      return data as { ok: true; via?: string; bedrag?: number };
    },
    onSuccess: () => {
      if (evenementId) qc.invalidateQueries({ queryKey: bestellingenKey(evenementId) });
      qc.invalidateQueries({ queryKey: ["editie-onderdelen"] });
      toast.success("Verwerkt");
    },
    onError: (e: Error) => toast.error("Actie mislukt", { description: e.message }),
  });
}

/** Deelnemerslijst als csv (puntkomma, Excel-vriendelijk): één regel per ticket. */
export function deelnemersCsv(bestellingen: BestellingMetRegels[]): string {
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const kop = ["Bestelnummer", "Editie", "Status", "Koper", "E-mail", "Telefoon", "Ticket", "Deelnemer", "Ticketcode", "Dieet", "Opmerkingen", "Doeksen-code"];
  const rijen: string[] = [kop.map(esc).join(";")];
  for (const b of bestellingen) {
    if (b.status !== "betaald") continue;
    for (const t of b.tickets) {
      const regel = b.bestelregels.find((r) => r.id === t.bestelregel_id);
      rijen.push([b.nummer, b.edities?.naam ?? b.edities?.begin_datum ?? "", b.status, b.koper_naam, b.koper_email, b.koper_telefoon, regel?.omschrijving, t.naam, t.code, b.dieet, b.opmerkingen, b.doeksen_code].map(esc).join(";"));
    }
  }
  return `﻿${rijen.join("\r\n")}`;
}

export function downloadTekst(naam: string, inhoud: string, type = "text/csv;charset=utf-8") {
  const blob = new Blob([inhoud], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = naam;
  a.click();
  URL.revokeObjectURL(url);
}

// Logies en allotments (fase 2) -------------------------------------------------------------

export type AllotmentMetStand = AllotmentRow & {
  partners: { name: string } | null;
  edities: { naam: string | null; begin_datum: string; eind_datum: string } | null;
  stand: { verkocht: number; gereserveerd: number };
};

export type VerzoekMetPartner = AllotmentverzoekRow & { partners: { name: string; email: string } | null };

export interface LogiesOverzicht {
  verzoeken: VerzoekMetPartner[];
  allotments: AllotmentMetStand[];
}

/** Alle allotmentverzoeken en allotments van een evenement, met de verkoopstand in kamers. */
export function useAllotments(evenementId: string | undefined) {
  return useQuery({
    queryKey: allotmentsKey(evenementId ?? ""),
    enabled: !!evenementId,
    queryFn: async (): Promise<LogiesOverzicht> => {
      const [verzoeken, edities] = await Promise.all([
        supabase.from("allotmentverzoeken").select("*, partners(name, email)").eq("evenement_id", evenementId!).order("created_at", { ascending: false }),
        supabase.from("edities").select("id").eq("evenement_id", evenementId!),
      ]);
      if (verzoeken.error) throw verzoeken.error;
      if (edities.error) throw edities.error;
      const ids = (edities.data ?? []).map((e) => e.id);
      if (!ids.length) return { verzoeken: (verzoeken.data ?? []) as VerzoekMetPartner[], allotments: [] };
      const { data, error } = await supabase.from("allotments").select("*, partners(name), edities(naam, begin_datum, eind_datum)").in("editie_id", ids).order("aankomst");
      if (error) throw error;
      const standen = new Map<string, { verkocht: number; gereserveerd: number }>();
      await Promise.all(ids.map(async (id) => {
        const { data: rijen } = await supabase.rpc("editie_verkoopstand", { p_editie_id: id });
        for (const [k, v] of standenUitRijen(rijen ?? []).allotments) standen.set(k, { verkocht: v.verkocht, gereserveerd: v.gereserveerd });
      }));
      return {
        verzoeken: (verzoeken.data ?? []) as VerzoekMetPartner[],
        allotments: ((data ?? []) as unknown as Array<Omit<AllotmentMetStand, "stand">>).map((a) => ({ ...a, stand: standen.get(a.id) ?? { verkocht: 0, gereserveerd: 0 } })),
      };
    },
  });
}

/** Actieve logiespartners, om een allotment bij uit te vragen. */
export function useLogiespartners() {
  return useQuery({
    queryKey: ["logiespartners"],
    queryFn: async () => {
      const { data, error } = await supabase.from("partners").select("id, name, partner_type").eq("is_active", true).in("partner_type", ["accommodation", "both"]).order("name");
      if (error) throw error;
      return (data ?? []) as Array<{ id: string; name: string; partner_type: string | null }>;
    },
  });
}

export function useKamerlijst(allotmentId: string | null) {
  return useQuery({
    queryKey: ["kamerlijst", allotmentId],
    enabled: !!allotmentId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("allotment_kamerlijst", { p_allotment_id: allotmentId! });
      if (error) throw error;
      return (data ?? []) as KamerlijstRij[];
    },
  });
}

export type AllotmentActie = "uitvragen" | "herinneren" | "vrijgeven" | "kamerlijst_sturen" | "sluiten";

export function useAllotmentActie(evenementId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { actie: AllotmentActie } & Record<string, unknown>) => {
      const { data, error } = await supabase.functions.invoke("allotment-beheren", { body: input });
      if (error) {
        let tekst = error.message;
        try {
          const ctx = (error as { context?: Response }).context;
          if (ctx && typeof ctx.json === "function") tekst = ((await ctx.json()) as { error?: string }).error ?? tekst;
        } catch { /* standaardtekst */ }
        throw new Error(tekst);
      }
      if (data?.error) throw new Error(data.error);
      return data as { ok: true; verzoekId?: string; gemaild?: boolean; kamers?: number };
    },
    onSuccess: () => {
      if (evenementId) qc.invalidateQueries({ queryKey: allotmentsKey(evenementId) });
      qc.invalidateQueries({ queryKey: ["kamerlijst"] });
      qc.invalidateQueries({ queryKey: ["editie-onderdelen"] });
    },
    onError: (e: Error) => toast.error("Actie mislukt", { description: e.message }),
  });
}

/** Kamerlijst als csv voor het hotel: één regel per kamerregel van een betaalde bestelling. */
export function kamerlijstCsv(rijen: KamerlijstRij[]): string {
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const kop = ["Bestelnummer", "Gast", "Namen", "E-mail", "Telefoon", "Kamer", "Personen", "Kamers", "Aankomst", "Vertrek", "Nachten", "Dieet", "Bijzonderheden", "Status"];
  const uit = [kop.map(esc).join(";")];
  for (const r of rijen) {
    uit.push([r.nummer, r.koper_naam, r.namen, r.koper_email, r.koper_telefoon, r.omschrijving, r.personen, r.kamers, r.aankomst, r.vertrek, r.nachten, r.dieet, r.opmerkingen, r.status].map(esc).join(";"));
  }
  return `\ufeff${uit.join("\r\n")}`;
}
