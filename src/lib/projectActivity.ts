/**
 * Project activity & cooldown — bepaalt of er recent contact is geweest in een
 * dossier, zodat de Werkbank-inbox kan dempen wat anders ruis wordt.
 *
 * Bronnen voor "laatste contact" (max van):
 *   - email_log.created_at  (uitgaande mails, al opgehaald in getProject.ts)
 *   - project_communications.created_at (inbound + outbound + chat-log)
 *   - program_request_items.updated_at  (partner/klant statuswijzigingen)
 *
 * De drempels zijn bewust constants en niet via app_settings; eerst valideren
 * in de praktijk.
 */

export const HOT_DAYS = 2;
export const WARM_DAYS = 7;

export type CooldownLevel = "hot" | "warm" | "cold";

export interface ProjectActivity {
  lastContactAt: string | null;
  daysSinceContact: number | null;
  cooldown: CooldownLevel;
}

export function getProjectActivityState(
  lastContactAt: string | null | undefined,
  now: Date = new Date(),
): ProjectActivity {
  if (!lastContactAt) {
    return { lastContactAt: null, daysSinceContact: null, cooldown: "cold" };
  }
  const t = new Date(lastContactAt).getTime();
  if (Number.isNaN(t)) {
    return { lastContactAt: null, daysSinceContact: null, cooldown: "cold" };
  }
  const days = (now.getTime() - t) / 86_400_000;
  const cooldown: CooldownLevel =
    days <= HOT_DAYS ? "hot" : days <= WARM_DAYS ? "warm" : "cold";
  return {
    lastContactAt: new Date(t).toISOString(),
    daysSinceContact: days,
    cooldown,
  };
}

/**
 * Cluster-mapping voor auto_types — DB blijft granulair, maar de inbox toont
 * per dossier maximaal 1 rij per cluster.
 */
export type TodoCluster =
  | "next_action_bureau"
  | "awaiting_partner"
  | "awaiting_customer"
  | "post_execution"
  | "inbound"
  | "other";

const CLUSTER_MAP: Record<string, TodoCluster> = {
  // bureau next action
  new_program_request: "next_action_bureau",
  new_accommodation_request: "next_action_bureau",
  quote_ready_to_send: "next_action_bureau",
  send_items_to_partners: "next_action_bureau",
  bureau_item_pricing: "next_action_bureau",
  book_ferry_tickets: "next_action_bureau",
  forward_accommodation_quote: "next_action_bureau",
  invoicing_ready: "next_action_bureau",
  bureau_invoice_pending: "next_action_bureau",
  lodging_board_missing: "next_action_bureau",
  stale_pending_change: "next_action_bureau",
  availability_conflict: "next_action_bureau",
  people_change_notify_failed: "next_action_bureau",
  customer_date_change_partner_notify: "next_action_bureau",
  customer_practical_info_updated: "next_action_bureau",
  customer_accommodation_setup_changed: "next_action_bureau",

  // awaiting partner
  quote_pending_partner: "awaiting_partner",
  quote_headcount_pending_partner: "awaiting_partner",
  partner_reminder: "awaiting_partner",
  quote_expiring_soon: "awaiting_partner",
  quote_expired: "awaiting_customer",
  quote_expired_partner: "awaiting_partner",
  accommodation_quote_declined: "awaiting_partner",
  accommodation_alternative_dates: "awaiting_partner",

  // awaiting customer
  quote_pending_customer: "awaiting_customer",
  terms_reminder: "awaiting_customer",
  request_no_response: "awaiting_customer",
  customer_inputs_missing: "awaiting_customer",
  customer_billing_missing: "awaiting_customer",
  customer_terms_missing: "awaiting_customer",
  customer_status_update_due: "awaiting_customer",
  customer_counter_proposal: "awaiting_customer",
  customer_cancellation: "awaiting_customer",

  // post execution
  customer_aftersales: "post_execution",
  commission_pending: "post_execution",
  commission_ready_to_invoice: "post_execution",
  accommodation_commission_ready: "post_execution",
  commission_missing_invoice: "post_execution",
  commission_unlinked_invoice: "post_execution",
  commission_invoice_lost: "post_execution",
  customer_review_low: "post_execution",
  reference_case_approved: "post_execution",
  reference_case_feedback: "post_execution",

  // inbound
  inbound_email: "inbound",
  sales_inbox: "inbound",
  purchase_invoice_inbox: "inbound",
  purchase_invoice_pending: "inbound",
  quote_review: "inbound",
  quote_headcount_review: "inbound",
  partner_status_update: "inbound",
  accommodation_selected: "inbound",
  all_partners_responded: "inbound",
  commission_invoice_reply: "inbound",
  // gebeurtenissen van buiten (plan-notificaties fase 2): partner markeert
  // uitgevoerd, klant geeft akkoord, klant tekent
  partner_item_executed: "inbound",
  customer_quote_accepted: "inbound",
  customer_terms_signed: "inbound",
  partner_post_charge: "inbound",
  partner_agreement_accepted: "inbound",
  commission_rate_review: "inbound",
  commission_agreement_mismatch: "inbound",
  wedding_referral_claim: "inbound",

  // systeem: geen dossier, eigen sectie in de Werkbank (SYSTEM_AUTO_TYPES)
  system_cron_failure: "other",
  email_webhook_silent: "other",
  email_undeliverable: "other",
  critical_selftest_failure: "other",

  // Niet meer aangemaakt sinds fase 3 (samengevoegd), maar nog bekend zodat
  // open exemplaren en de spiegel met REFERRAL_PAUSED_AUTO_TYPES in
  // supabase/functions/_shared/project-activity.ts kloppen.
  new_request_received: "next_action_bureau",
  customer_status_email_due: "awaiting_customer",
  post_execution_feedback: "post_execution",
  post_execution_invoice_check: "post_execution",
};

/**
 * Taaksoorten die in fase 3 een cluster kregen maar (nog) niet in
 * REFERRAL_PAUSED_AUTO_TYPES van de edge functions staan. Zolang de edge
 * functions ze bij een doorverwezen bruiloft niet sluiten, pauzeert de
 * frontend ze ook niet; anders lopen Werkbank en reconciler uiteen
 * (referralPause.test.ts bewaakt de spiegel). Wil je ze wél pauzeren: voeg
 * ze toe aan de Deno-lijst en haal ze hier weg.
 */
const NOT_YET_PAUSED_BY_REFERRAL = new Set<string>([
  "accommodation_alternative_dates",
  "availability_conflict",
  "book_ferry_tickets",
  "bureau_invoice_pending",
  "commission_invoice_lost",
  "commission_missing_invoice",
  "commission_unlinked_invoice",
  "customer_accommodation_setup_changed",
  "customer_billing_missing",
  "customer_date_change_partner_notify",
  "customer_practical_info_updated",
  "customer_review_low",
  "customer_terms_missing",
  "lodging_board_missing",
  "people_change_notify_failed",
  "reference_case_approved",
  "reference_case_feedback",
  "stale_pending_change",
]);

/**
 * Alle auto_types in cluster "Binnengekomen": gebeurtenissen van buiten die
 * het bureau wegklikt met "gezien". Afgeleid uit CLUSTER_MAP, zodat de teller
 * in de zijbalk (useInboundEventCount) en de Werkbank dezelfde set gebruiken.
 */
export const INBOUND_AUTO_TYPES: readonly string[] = Object.keys(CLUSTER_MAP)
  .filter((k) => CLUSTER_MAP[k] === "inbound")
  .sort();

export function clusterForAutoType(autoType: string | null | undefined): TodoCluster {
  if (!autoType) return "other";
  return CLUSTER_MAP[autoType] ?? "other";
}

/**
 * Is een bruiloft doorverwezen naar een partner, dan vervallen de automatische
 * taken die het bureau aan het project laten werken (volgende stap, wachten op
 * klant of partner, nazorg). Wat wél blijft: handmatige taken, binnengekomen
 * berichten (de klant kan op de doorverwijsmail antwoorden) en de taken van de
 * doorverwijzing zelf. Spiegelt REFERRAL_PAUSED_AUTO_TYPES in
 * supabase/functions/_shared/project-activity.ts.
 */
export function isTodoPausedByReferral(autoType: string | null | undefined): boolean {
  if (!autoType) return false;
  if (autoType.startsWith("wedding_referral")) return false;
  if (NOT_YET_PAUSED_BY_REFERRAL.has(autoType)) return false;
  const cluster = clusterForAutoType(autoType);
  return (
    cluster === "next_action_bureau" ||
    cluster === "awaiting_partner" ||
    cluster === "awaiting_customer" ||
    cluster === "post_execution"
  );
}

/** Alle auto_types die isTodoPausedByReferral pauzeert (voor de spiegeltest). */
export function referralPausedAutoTypes(): string[] {
  return Object.keys(CLUSTER_MAP).filter(isTodoPausedByReferral).sort();
}

export const CLUSTER_META: Record<
  TodoCluster,
  { label: string; tone: string; order: number }
> = {
  next_action_bureau: { label: "Aan zet",          tone: "text-blue-700",    order: 1 },
  awaiting_partner:   { label: "Wacht op partner", tone: "text-sky-700",     order: 3 },
  awaiting_customer:  { label: "Wacht op klant",   tone: "text-orange-700",  order: 4 },
  inbound:            { label: "Binnengekomen",    tone: "text-emerald-700", order: 2 },
  post_execution:     { label: "Na uitvoering",    tone: "text-violet-700",  order: 5 },
  other:              { label: "Overig",           tone: "text-muted-foreground", order: 6 },
};

/**
 * Mag deze todo door de cooldown-filter heen? Urgent / hoge prio + harde
 * deadlines blijven altijd zichtbaar, ook in "hot".
 */
export function shouldShowDuringCooldown(
  cooldown: CooldownLevel,
  todo: { priority?: string | null; auto_type?: string | null; due_date?: string | null },
  now: Date = new Date(),
): boolean {
  if (cooldown === "cold") return true;
  const prio = todo.priority ?? "normal";
  if (prio === "urgent") return true;

  // Binnengekomen gebeurtenissen nooit dempen: het recente contact ís de
  // gebeurtenis die hier gemeld wordt.
  if (clusterForAutoType(todo.auto_type) === "inbound") return true;

  // harde deadline-typen blijven altijd door
  const hardTypes = new Set([
    "quote_expired_partner",
    "customer_cancellation",
  ]);
  if (todo.auto_type && hardTypes.has(todo.auto_type)) return true;

  // due_date overschreden = altijd door
  if (todo.due_date) {
    const due = new Date(todo.due_date).getTime();
    if (!Number.isNaN(due) && due <= now.getTime()) return true;
  }

  if (cooldown === "hot") {
    // alleen high+ door in hot
    return prio === "high";
  }
  // warm: high blijft door, normal/low wordt onderdrukt
  return prio === "high";
}

/**
 * Projecten met deze completion_status worden gearchiveerd: hun chats en
 * inkomende e-mails verschijnen niet meer in het berichtencentrum / inbox.
 * Spiegelt supabase/functions/_shared/projectActivity.ts.
 */
export const TERMINAL_COMPLETION_STATUSES = new Set<string>([
  "ready_for_invoice",
  "invoiced",
  "completed",
  "feedback_received",
  "cancelled",
]);

