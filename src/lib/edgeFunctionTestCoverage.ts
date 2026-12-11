/**
 * Statisch overzicht van edge functions + hun testdekking.
 *
 * Waarom statisch? Deno-tests draaien buiten Vite en zijn niet runtime-
 * queryable vanuit de client. Dit bestand is de bron van waarheid voor
 * `/admin/email-health` en moet bijgewerkt worden zodra een nieuwe test
 * verschijnt onder `supabase/functions/*_test.ts` / `*.test.ts` — of een
 * nieuwe edge function wordt toegevoegd.
 *
 * `critical` markeert functies waar het ontbreken van tests direct
 * facturatie- of communicatie-risico oplevert (mail-verzenders,
 * webhooks, factuur- en workflow-mutaties).
 */

export type EdgeFunctionCategory =
  | "invoicing"
  | "customer_email"
  | "partner_email"
  | "webhook"
  | "workflow"
  | "utility"
  | "internal";

export interface EdgeFunctionCoverage {
  name: string;
  category: EdgeFunctionCategory;
  critical: boolean;
  tested: boolean;
  testKind?: "deno" | "e2e" | "contract";
}

/**
 * Functies met een Deno- of E2E-test in de repo. Herzie deze lijst wanneer
 * je een nieuw `*_test.ts` / `*.test.ts` bestand toevoegt onder
 * `supabase/functions/**` of een nieuwe `tests/e2e/*.spec.ts` de functie
 * end-to-end afdekt.
 */
const TESTED: Record<string, "deno" | "e2e"> = {
  "send-terms-request": "deno",
  "auto-close-past-execution": "deno",
  "cancel-program-request": "deno",
  "flag-missing-partner-invoices": "deno",
  "inbound-purchase-invoice": "e2e",
  "mailjet-event-webhook": "deno",
  "notify-partner-cancellation": "deno",
  "register-accommodation-invoice": "deno",
  "register-partner-invoice": "deno",
  "send-accommodation-quote-request": "deno",
  "send-bureau-invoice-to-customer": "deno",
  "send-commission-invoice-to-partner": "deno",
  "get-partner-commission-invoices": "deno",
  "get-invoice-payment": "deno",
  "attach-accommodation-invoice-pdf": "deno",
  "send-customer-aftersales": "deno",
  "send-review-reminder": "deno",
  "customer-review": "deno",
  "reference-case": "deno",
  "send-reference-approval": "deno",
  "draft-reference-case": "deno",
  "send-guest-details-reminder": "deno",
  "send-items-to-partners": "deno",
  "send-quote-offer": "deno",
  "send-ticket-email": "deno",
  "check-pending-items": "deno",
  "cron-watchdog": "deno",
  "email-webhook-heartbeat": "deno",
  "map-payment-selftest": "deno",
  "reopen-program-request": "deno",
  "map-sync-blocks": "deno",
  "send-partner-mailing": "deno",
  "send-agreement-reminders": "deno",
  "set-project-completion": "deno",
  "update-partner-item-status": "deno",
  "send-program-request": "deno",
  "send-wedding-referral": "deno",
  "wedding-referral-claim": "deno",
  "bestelling-plaatsen": "deno",
  "bestelling-portaal": "deno",
  "allotment-beheren": "deno",
  "partner-allotments": "deno",
  "notify-headcount-change-bulk": "deno",
  "confirm-accommodation-headcount": "deno",
  "inbound-email": "deno",
  "publish-program-changes": "deno",
  "select-accommodation-quote": "deno",
  "send-partner-headsup-t3": "deno",
  "update-customer-program": "deno",
  "send-change-digest": "deno",
  "send-bureau-daily-digest": "deno",
  "send-template-test-batch": "deno",
  "auto-close-monitor": "deno",
  "critical-selftest": "deno",
  "finalize-collective-invoice": "deno",
  "notify-new-chat": "deno",
  "notify-new-chat-reply": "deno",
  "send-catering-request": "deno",
  "approve-accommodation-headcount": "deno",
};

type Row = { name: string; category: EdgeFunctionCategory; critical: boolean };

const REGISTRY: Row[] = [
  // ── Invoicing ───────────────────────────────────────────────────────────
  { name: "send-bureau-invoice-to-customer", category: "invoicing", critical: true },
  { name: "send-commission-invoice-to-partner", category: "invoicing", critical: true },
  { name: "register-accommodation-invoice", category: "invoicing", critical: true },
  { name: "register-partner-invoice", category: "invoicing", critical: true },
  { name: "forward-bureau-invoice", category: "invoicing", critical: true },
  { name: "forward-commission-invoice", category: "invoicing", critical: true },
  { name: "forward-purchase-invoice", category: "invoicing", critical: true },
  { name: "apply-purchase-invoice-to-lodging", category: "invoicing", critical: true },
  { name: "parse-collective-invoice", category: "invoicing", critical: true },
  { name: "finalize-collective-invoice", category: "invoicing", critical: true },
  { name: "classify-lodging-invoice-lines", category: "invoicing", critical: true },
  { name: "scan-purchase-invoice", category: "invoicing", critical: true },
  { name: "scan-purchase-invoice-internal", category: "invoicing", critical: false },
  { name: "rescan-inbox-invoices", category: "invoicing", critical: false },
  { name: "generate-payment-batch", category: "invoicing", critical: true },
  { name: "match-bank-lines", category: "invoicing", critical: true },
  { name: "parse-bank-statement", category: "invoicing", critical: false },
  { name: "notify-partners-missing-invoice-pdf", category: "invoicing", critical: false },

  // ── Webhooks / inbound ──────────────────────────────────────────────────
  { name: "mailjet-event-webhook", category: "webhook", critical: true },
  { name: "inbound-email", category: "webhook", critical: true },
  { name: "inbound-purchase-invoice", category: "webhook", critical: true },
  { name: "whatsapp-webhook", category: "webhook", critical: false },

  // ── Customer email flows ────────────────────────────────────────────────
  { name: "send-quote-offer", category: "customer_email", critical: true },
  { name: "send-program-request", category: "customer_email", critical: true },
  { name: "send-project-email", category: "customer_email", critical: true },
  { name: "send-wedding-referral", category: "customer_email", critical: true },
  { name: "wedding-referral-claim", category: "workflow", critical: false },
  { name: "send-customer-aftersales", category: "customer_email", critical: true },
  { name: "send-review-reminder", category: "customer_email", critical: false },
  { name: "send-customer-accommodation-message", category: "customer_email", critical: true },
  { name: "send-arrival-reminder", category: "customer_email", critical: true },
  { name: "send-terms-request", category: "customer_email", critical: true },
  { name: "send-guest-details-reminder", category: "customer_email", critical: true },
  { name: "send-ticket-email", category: "customer_email", critical: true },
  { name: "resend-customer-link", category: "customer_email", critical: false },
  { name: "resend-email", category: "customer_email", critical: false },
  
  { name: "notify-new-chat", category: "customer_email", critical: false },
  { name: "notify-new-chat-reply", category: "customer_email", critical: false },

  // ── Partner email flows ─────────────────────────────────────────────────
  { name: "send-items-to-partners", category: "partner_email", critical: true },
  { name: "send-accommodation-quote-request", category: "partner_email", critical: true },
  { name: "send-accommodation-request", category: "partner_email", critical: true },
  { name: "send-catering-request", category: "partner_email", critical: true },
  { name: "send-partner-customer-message", category: "partner_email", critical: true },
  { name: "send-partner-headsup-t3", category: "partner_email", critical: false },
  { name: "send-partner-mailing", category: "partner_email", critical: false },
  { name: "send-agreement-reminders", category: "partner_email", critical: false },
  { name: "send-partner-reset-email", category: "partner_email", critical: true },
  { name: "notify-accommodation-quote", category: "partner_email", critical: true },
  { name: "notify-partner-cancellation", category: "partner_email", critical: true },
  { name: "notify-partner-headcount-change", category: "partner_email", critical: true },
  { name: "notify-headcount-change-bulk", category: "partner_email", critical: false },
  { name: "notify-date-change", category: "partner_email", critical: false },
  { name: "invite-partner", category: "partner_email", critical: true },
  { name: "bulk-invite-partners", category: "partner_email", critical: false },
  { name: "bulk-resend-unconfirmed", category: "partner_email", critical: false },
  { name: "resend-partner-invitation", category: "partner_email", critical: false },
  { name: "admin-reset-partner-password", category: "partner_email", critical: true },

  // ── Workflow / project mutaties ────────────────────────────────────────
  { name: "accept-quote-proposal", category: "workflow", critical: true },
  { name: "approve-quote-item", category: "workflow", critical: true },
  { name: "override-item-status", category: "workflow", critical: true },
  { name: "select-accommodation-quote", category: "workflow", critical: true },
  { name: "withdraw-accommodation-quote", category: "workflow", critical: true },
  { name: "cancel-program-request", category: "workflow", critical: true },
  { name: "publish-program-changes", category: "workflow", critical: true },
  { name: "customer-add-optional-component", category: "workflow", critical: true },
  { name: "update-customer-program", category: "workflow", critical: true },
  { name: "send-change-digest", category: "customer_email", critical: true },
  { name: "update-partner-item-status", category: "workflow", critical: true },
  { name: "update-partner-email", category: "workflow", critical: false },
  { name: "update-partner-password-set", category: "workflow", critical: false },
  { name: "set-project-completion", category: "workflow", critical: true },
  { name: "set-project-ready-for-invoice", category: "workflow", critical: true },
  { name: "auto-close-past-execution", category: "workflow", critical: true },
  { name: "reconcile-admin-todos", category: "workflow", critical: false },
  { name: "cleanup-stale-todos", category: "workflow", critical: false },
  { name: "create-quote-review-todo", category: "workflow", critical: false },
  { name: "decline-accommodation-quote", category: "workflow", critical: false },
  { name: "confirm-accommodation-headcount", category: "workflow", critical: true },
  { name: "approve-accommodation-headcount", category: "workflow", critical: true },
  { name: "create-request-from-sales-inbox", category: "workflow", critical: true },
  { name: "resolve-customer-token", category: "workflow", critical: true },
  { name: "check-pending-items", category: "workflow", critical: false },
  { name: "send-bureau-daily-digest", category: "workflow", critical: false },
  { name: "send-template-test-batch", category: "utility", critical: false },
  { name: "chat-visitor-send", category: "workflow", critical: false },

  { name: "customer-review", category: "workflow", critical: false },
  { name: "reference-case", category: "workflow", critical: false },
  { name: "send-reference-approval", category: "customer_email", critical: false },
  { name: "draft-reference-case", category: "utility", critical: false },

  // ── Utility / read-only ─────────────────────────────────────────────────
  { name: "get-accommodation-portal", category: "utility", critical: false },
  { name: "storage-export", category: "utility", critical: false }, // tijdelijk, verhuizing (docs/migratie-supabase.md)
  { name: "secrets-export", category: "utility", critical: false }, // tijdelijk, verhuizing (docs/migratie-supabase.md)
  { name: "get-customer-accommodation-thread", category: "utility", critical: false },
  { name: "get-customer-program", category: "utility", critical: false },
  { name: "get-ferry-departures", category: "utility", critical: false },
  { name: "get-partner-dashboard", category: "utility", critical: false },
  { name: "get-partner-project-log", category: "utility", critical: false },
  { name: "get-program-draft", category: "utility", critical: false },
  { name: "save-program-draft", category: "utility", critical: false },
  { name: "chat-visitor-thread", category: "utility", critical: false },
  { name: "geocode-address", category: "utility", critical: false },
  { name: "import-map-image", category: "utility", critical: false },
  { name: "map-create-booking", category: "utility", critical: false },
  { name: "map-proxy", category: "utility", critical: false },
  { name: "map-sync-blocks", category: "utility", critical: false },
  { name: "project-documents", category: "utility", critical: false },
  { name: "generate-program-docx", category: "utility", critical: false },
  { name: "generate-program-suggestion", category: "utility", critical: false },
  { name: "render-email-template", category: "utility", critical: false },
  { name: "fetch-google-reviews", category: "utility", critical: false },
  { name: "compose-followup-email", category: "utility", critical: false },
  { name: "scan-sales-lead", category: "utility", critical: false },
  { name: "whatsapp-send", category: "utility", critical: false },
  { name: "send-participant-broadcast", category: "utility", critical: false },

  // ── Interne / operations ────────────────────────────────────────────────
  { name: "mint-ci-admin-jwt", category: "internal", critical: false },
  { name: "backfill-all-responded-todos", category: "internal", critical: false },
  { name: "backfill-email-log-metadata", category: "internal", critical: false },
  { name: "reset-partner-connections", category: "internal", critical: false },
  { name: "create-test-partner-user", category: "internal", critical: false },

  // ── Aanvullingen (gesynchroniseerd met supabase/functions) ─────────────
  { name: "auto-close-monitor", category: "workflow", critical: false },
  { name: "critical-selftest", category: "internal", critical: false },
  { name: "dismiss-partner-invoice-item", category: "invoicing", critical: false },
  { name: "cron-watchdog", category: "internal", critical: true },
  { name: "email-webhook-heartbeat", category: "webhook", critical: true },
  { name: "flag-missing-partner-invoices", category: "invoicing", critical: false },
  { name: "get-commission-reconciliation", category: "invoicing", critical: false },
  { name: "get-partner-commission-invoices", category: "invoicing", critical: false },
  { name: "get-invoice-payment", category: "invoicing", critical: false }, // publieke betaalpagina /betalen/<id>
  { name: "attach-accommodation-invoice-pdf", category: "invoicing", critical: false },
  { name: "mailjet-webhook-status", category: "webhook", critical: false },
  { name: "map-book", category: "utility", critical: false },
  { name: "map-key-import", category: "internal", critical: false },
  { name: "map-payment-selftest", category: "internal", critical: false },
  { name: "map-payment-status", category: "utility", critical: false },
  { name: "reopen-program-request", category: "workflow", critical: true },
  { name: "set-commission-exempt", category: "invoicing", critical: true },
  { name: "temp-invoice-pdf-audit", category: "internal", critical: false },
  { name: "whatsapp-diagnostics", category: "internal", critical: false },
  // Evenementen en tickets (fase 1): kassa, Mollie, portaal, beheer.
  { name: "kortingscode-controleren", category: "utility", critical: false },
  { name: "bestelling-plaatsen", category: "workflow", critical: true },
  { name: "mollie-webhook", category: "webhook", critical: true },
  { name: "bestellingen-controle", category: "workflow", critical: true },
  { name: "bestelling-portaal", category: "customer_email", critical: false },
  { name: "bestelling-beheren", category: "invoicing", critical: true },
  // Fase 2: logies en allotments.
  { name: "allotment-beheren", category: "partner_email", critical: false },
  { name: "partner-allotments", category: "partner_email", critical: false },
];

/**
 * Elke edge function wordt afgedekt door de generieke contract-suite
 * (`tests/edge-function-contracts.test.ts`): handler aanwezig, CORS/OPTIONS,
 * geen hardgecodeerde secrets, geen service-role lek. Functies met een eigen
 * Deno- of E2E-test hebben daarbovenop gedragsdekking.
 */
export const CONTRACT_TESTED_KINDS = ["deno", "e2e", "contract"] as const;

export const EDGE_FUNCTION_COVERAGE: EdgeFunctionCoverage[] = REGISTRY.map((r) => ({
  ...r,
  tested: r.name in TESTED,
  testKind: TESTED[r.name] ?? ("contract" as const),
})).sort((a, b) => a.name.localeCompare(b.name));

export const CATEGORY_LABELS: Record<EdgeFunctionCategory, string> = {
  invoicing: "Facturatie",
  customer_email: "Klant-mail",
  partner_email: "Partner-mail",
  webhook: "Webhooks",
  workflow: "Workflow",
  utility: "Utility",
  internal: "Intern",
};

export interface CoverageStats {
  total: number;
  tested: number;
  critical: number;
  criticalTested: number;
  /** Kritieke functies die alleen door de generieke contract-suite gedekt zijn. */
  criticalContractOnly: EdgeFunctionCoverage[];
  /** Functies zonder enige dekking (zou leeg moeten zijn). */
  criticalMissing: EdgeFunctionCoverage[];
  contractOnly: number;
}

export function computeCoverageStats(
  rows: EdgeFunctionCoverage[] = EDGE_FUNCTION_COVERAGE,
): CoverageStats {
  const deep = (r: EdgeFunctionCoverage) => r.testKind === "deno" || r.testKind === "e2e";
  const contract = (r: EdgeFunctionCoverage) => r.testKind === "contract";
  const tested = rows.filter(deep).length;
  const critical = rows.filter((r) => r.critical);
  const criticalTested = critical.filter(deep).length;
  const byName = (a: EdgeFunctionCoverage, b: EdgeFunctionCoverage) =>
    a.name.localeCompare(b.name);
  return {
    total: rows.length,
    tested,
    critical: critical.length,
    criticalTested,
    criticalContractOnly: critical.filter(contract).sort(byName),
    criticalMissing: critical.filter((r) => !deep(r) && !contract(r)).sort(byName),
    contractOnly: rows.filter(contract).length,
  };
}
