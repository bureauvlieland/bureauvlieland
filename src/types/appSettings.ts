// App Settings types
import type { CommissionDefaults } from "@/lib/commissionDefaults";

export interface FeeTier {
  maxPeople: number;
  fee: number;
}

export type SettingValueType = "number" | "text" | "json" | "boolean";

/** Threshold (in days) at which a todo's age chip switches from neutral → amber → red. */
export interface TodoAgeThreshold {
  /** Days from anchor at which color turns amber (warning). */
  amber: number;
  /** Days from anchor at which color turns red (critical). */
  red: number;
}

/** Configurable color escalation drempels per todo type, with a global default. */
export interface TodoAgeThresholdsConfig {
  default: TodoAgeThreshold;
  /** Optional overrides keyed by `auto_type`. Missing entries fall back to `default`. */
  byType: Record<string, TodoAgeThreshold>;
}

export interface AppSetting {
  id: string;
  category: string;
  label: string;
  description: string | null;
  value_type: SettingValueType;
  value: unknown;
  updated_at: string;
  updated_by: string | null;
}

export interface AppSettingsMap {
  coordination_fee_tiers: FeeTier[];
  default_vat_rate: number;
  accommodation_vat_rate: number;
  /**
   * Standaardcommissiepercentages per ingangsdatum (plan-partnerafspraken-commissie.md, fase 5).
   * Geldt alleen voor partners zonder eigen percentage in het profiel.
   */
  commission_defaults: CommissionDefaults;
  request_expiry_days: number;
  customer_portal_enabled: boolean;
  /** Noodrem: de oude registratiedialogen in het partnerportaal weer tonen (plan-inkoopfacturen-via-inbox.md). */
  partner_invoice_registration_enabled: boolean;
  /** Mogen ING-betaalbatches gegenereerd worden? Standaard uit: betaalbestanden maak je in SnelStart. */
  payment_batches_enabled: boolean;
  reminder_days_partner_quote: number;
  reminder_days_customer_quote: number;
  reminder_days_customer_request: number;
  reminder_email_enabled: boolean;
  bureau_central_surcharge_pp: number;
  tourist_tax_pp_per_day: number;
  nature_contribution_pp: number;
  // Bureau company details (used on invoices)
  bureau_legal_name: string;
  bureau_company_name: string;
  bureau_street: string;
  bureau_postal_code: string;
  bureau_city: string;
  bureau_phone: string;
  bureau_website: string;
  bureau_admin_email: string;
  bureau_iban: string;
  bureau_kvk_number: string;
  bureau_vat_number: string;
  bureau_payment_term_days: number;
  // Todo color escalation
  todo_age_thresholds: TodoAgeThresholdsConfig;
  /** Aantal dagen vóór deadline waarop een todo als "actie nodig" / due-soon wordt gemarkeerd. */
  todo_due_soon_days: number;
  /**
   * Minimale procentuele prijsstijging (t.o.v. laatst goedgekeurde `quoted_price`)
   * waarboven de klant opnieuw akkoord moet geven na een admin-prijswijziging.
   * Wijzigingen onder zowel dit percentage als de absolute drempel gaan stil door.
   */
  price_change_reapproval_pct: number;
  /**
   * Minimale absolute prijsstijging (in EUR, totaalbedrag) waarboven de klant
   * opnieuw akkoord moet geven na een admin-prijswijziging.
   */
  price_change_reapproval_abs_eur: number;
}

// Setting categories for grouping in admin UI
export const SETTING_CATEGORIES = {
  features: "Functies",
  bureau: "Bedrijfsgegevens",
  pricing: "Prijzen",
  vat: "BTW Tarieven",
  commission: "Commissies",
  reminders: "Herinneringen",
  system: "Systeem",
} as const;

export type SettingCategory = keyof typeof SETTING_CATEGORIES;
