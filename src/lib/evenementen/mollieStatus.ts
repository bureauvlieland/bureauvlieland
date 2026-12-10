/**
 * Van een Mollie-betaalstatus naar wat er met bestelling en factuur gebeurt.
 * Idempotent: dezelfde status twee keer verwerken verandert niets meer.
 * Statussen van Mollie: open, pending, authorized, paid, canceled, expired,
 * failed. Terugbetalingen staan los van de status (amountRefunded).
 */
export type MollieStatus = "open" | "pending" | "authorized" | "paid" | "canceled" | "expired" | "failed";

export type Overgang =
  | { actie: "betaald" }
  | { actie: "mislukt"; nieuweStatus: "wacht_op_betaling" }
  | { actie: "terugbetaald"; bedrag: number; volledig: boolean }
  | { actie: "niets" };

export function overgangVoorMollie(
  bestellingStatus: string,
  betaling: { status: MollieStatus; bedrag: number; terugbetaald: number },
): Overgang {
  if (betaling.terugbetaald > 0 && bestellingStatus !== "terugbetaald") {
    return { actie: "terugbetaald", bedrag: betaling.terugbetaald, volledig: betaling.terugbetaald >= betaling.bedrag - 0.005 };
  }
  if (betaling.status === "paid") {
    return bestellingStatus === "betaald" || bestellingStatus === "terugbetaald" ? { actie: "niets" } : { actie: "betaald" };
  }
  if (betaling.status === "canceled" || betaling.status === "expired" || betaling.status === "failed") {
    // De gast kan opnieuw betalen (Mollie of overschrijving); de reservering blijft tot de termijn.
    return bestellingStatus === "gereserveerd" ? { actie: "mislukt", nieuweStatus: "wacht_op_betaling" } : { actie: "niets" };
  }
  return { actie: "niets" };
}
