/**
 * Dunne laag om de Mollie Payments API (v2). Alleen wat de kassa nodig heeft:
 * betaling aanmaken, betaling ophalen, terugbetalen. De sleutel komt uit
 * `MOLLIE_API_KEY` (een `test_`-sleutel op previews, `live_` in productie;
 * docs/plan-thematische-reizen.md, "Betalen").
 */
import type { MollieStatus } from "./evenementen.ts";

const API = "https://api.mollie.com/v2";

export interface MolliePayment {
  id: string;
  status: MollieStatus;
  method?: string | null;
  amount: { currency: string; value: string };
  amountRefunded?: { currency: string; value: string } | null;
  paidAt?: string | null;
  metadata?: Record<string, unknown> | null;
  _links?: { checkout?: { href: string } | null } | null;
}

export class MollieFout extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

function apiKey(): string {
  const key = Deno.env.get("MOLLIE_API_KEY");
  if (!key) throw new MollieFout("MOLLIE_API_KEY ontbreekt", 500);
  return key;
}

export const mollieIsTest = (): boolean => (Deno.env.get("MOLLIE_API_KEY") ?? "").startsWith("test_");

async function call<T>(path: string, init: RequestInit = {}, fetcher: typeof fetch = fetch): Promise<T> {
  const res = await fetcher(`${API}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${apiKey()}`, "Content-Type": "application/json", ...(init.headers ?? {}) },
  });
  const text = await res.text();
  if (!res.ok) {
    let detail = text.slice(0, 300);
    try {
      const j = JSON.parse(text) as { detail?: string; title?: string };
      detail = j.detail || j.title || detail;
    } catch { /* ruwe tekst */ }
    throw new MollieFout(`Mollie ${res.status}: ${detail}`, res.status);
  }
  return JSON.parse(text) as T;
}

export interface NieuweBetaling {
  bedrag: number;
  omschrijving: string;
  redirectUrl: string;
  webhookUrl: string;
  metadata: Record<string, string>;
}

export async function maakBetaling(input: NieuweBetaling, fetcher: typeof fetch = fetch): Promise<MolliePayment> {
  return await call<MolliePayment>("/payments", {
    method: "POST",
    body: JSON.stringify({
      amount: { currency: "EUR", value: input.bedrag.toFixed(2) },
      description: input.omschrijving.slice(0, 255),
      redirectUrl: input.redirectUrl,
      webhookUrl: input.webhookUrl,
      locale: "nl_NL",
      metadata: input.metadata,
    }),
  }, fetcher);
}

export async function haalBetaling(id: string, fetcher: typeof fetch = fetch): Promise<MolliePayment> {
  return await call<MolliePayment>(`/payments/${encodeURIComponent(id)}`, {}, fetcher);
}

export async function terugbetalen(
  paymentId: string,
  bedrag: number,
  omschrijving: string,
  fetcher: typeof fetch = fetch,
): Promise<{ id: string; status: string }> {
  return await call(`/payments/${encodeURIComponent(paymentId)}/refunds`, {
    method: "POST",
    body: JSON.stringify({ amount: { currency: "EUR", value: bedrag.toFixed(2) }, description: omschrijving.slice(0, 140) }),
  }, fetcher);
}

/** Wat Mollie in de webhook stuurt: `id=tr_...` als formulier. Puur, testbaar. */
export function paymentIdUitWebhookBody(body: string, contentType: string | null): string | null {
  const ct = (contentType ?? "").toLowerCase();
  let id: string | null = null;
  if (ct.includes("application/json")) {
    try {
      const j = JSON.parse(body) as { id?: unknown };
      id = typeof j.id === "string" ? j.id : null;
    } catch {
      id = null;
    }
  } else {
    id = new URLSearchParams(body).get("id");
  }
  return id && /^(tr|ord)_[A-Za-z0-9]{6,}$/.test(id) ? id : null;
}

/** De checkout-link uit een Mollie-betaling, of null (bijvoorbeeld na betaling). */
export const checkoutUrl = (p: MolliePayment): string | null => p._links?.checkout?.href ?? null;

export const bedragUit = (a: { value: string } | null | undefined): number => (a ? Number(a.value) || 0 : 0);
