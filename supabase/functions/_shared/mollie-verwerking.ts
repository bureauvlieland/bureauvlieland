/**
 * Een Mollie-betaling verwerken tot bestelling, tickets en mails. Gedeeld
 * door de webhook en de uurlijkse controle (die open betalingen naloopt
 * voor het geval een webhook niet aankwam). Idempotent.
 */
import { bedragUit, haalBetaling, type MolliePayment } from "./mollie.ts";
import { overgangVoorMollie, betaaltermijnTot } from "./evenementen.ts";
import { type Db, laadBestelling, stuurBestelmail, verwerkBetaald } from "./bestelling.ts";

export interface BetalingRij {
  id: string;
  bestelling_id: string;
  provider_id: string;
  status: string;
  bedrag: number | string;
  terugbetaald_bedrag: number | string;
}

export type MollieVerwerking = "betaald" | "al_betaald" | "mislukt" | "terugbetaald" | "niets";

export async function verwerkMollieBetaling(
  db: Db,
  rij: BetalingRij,
  payment?: MolliePayment,
  fetcher: typeof fetch = fetch,
): Promise<MollieVerwerking> {
  const p = payment ?? await haalBetaling(rij.provider_id, fetcher);
  const terugbetaald = bedragUit(p.amountRefunded);
  const nu = new Date().toISOString();

  await db
    .from("betalingen")
    .update({
      status: p.status,
      methode: p.method ?? null,
      ruwe_status: { status: p.status, method: p.method ?? null, amountRefunded: p.amountRefunded ?? null, paidAt: p.paidAt ?? null },
      laatste_webhook_at: nu,
      betaald_at: p.status === "paid" ? (p.paidAt ?? nu) : null,
      terugbetaald_bedrag: terugbetaald,
    })
    .eq("id", rij.id);

  const b = await laadBestelling(db, { id: rij.bestelling_id });
  if (!b) return "niets";

  // Een terugbetaling die we al verwerkt hebben, niet nog eens melden.
  const eerderTerugbetaald = Number(rij.terugbetaald_bedrag) || 0;
  const overgang = overgangVoorMollie(b.status, {
    status: p.status,
    bedrag: bedragUit(p.amount),
    terugbetaald: terugbetaald > eerderTerugbetaald ? terugbetaald : 0,
  });

  switch (overgang.actie) {
    case "betaald": {
      const r = await verwerkBetaald(db, b.id, { provider: "mollie", betaaldAt: p.paidAt ?? nu });
      return r.alBetaald ? "al_betaald" : "betaald";
    }
    case "mislukt": {
      // Afgebroken of mislukt in de checkout: de gast krijgt twee dagen om
      // alsnog te betalen (opnieuw via Mollie of per overschrijving).
      const { data } = await db
        .from("bestellingen")
        .update({ status: overgang.nieuweStatus, betaaltermijn_tot: betaaltermijnTot(new Date()).toISOString(), gereserveerd_tot: null })
        .eq("id", b.id)
        .eq("status", "gereserveerd")
        .select("id");
      if (data?.length) {
        const vers = await laadBestelling(db, { id: b.id });
        if (vers) {
          try {
            await stuurBestelmail(db, vers, "wacht_op_betaling", {});
          } catch (e) {
            console.error("[mollie] mail wacht_op_betaling mislukt:", e instanceof Error ? e.message : String(e));
          }
        }
      }
      return "mislukt";
    }
    case "terugbetaald": {
      if (overgang.volledig) {
        await db.from("bestellingen").update({ status: "terugbetaald" }).eq("id", b.id);
        await db.from("tickets").update({ status: "geannuleerd" }).eq("bestelling_id", b.id);
      }
      try {
        await stuurBestelmail(db, { ...b, status: overgang.volledig ? "terugbetaald" : b.status }, "terugbetaald", { terugbetaald: overgang.bedrag - eerderTerugbetaald });
      } catch (e) {
        console.error("[mollie] mail terugbetaald mislukt:", e instanceof Error ? e.message : String(e));
      }
      return "terugbetaald";
    }
    default:
      return "niets";
  }
}
