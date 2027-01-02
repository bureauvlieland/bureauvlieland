// Purchase Invoice types for bureau_central invoicing mode
import type { InvoiceBilledTo } from "@/lib/invoiceBilledTo";

export type InvoicingMode = 'bureau_central';

export type PurchaseInvoiceStatus = 'pending' | 'pending_email_match' | 'forwarded' | 'paid';

export interface PurchaseInvoice {
  id: string;
  /** NULL bij een verzamelfactuur: de regels dragen dan elk hun eigen project. */
  request_id: string | null;
  /** Eén factuur voor meerdere projecten (Doeksen, Fortuna); de regels hebben elk een project. */
  is_collective?: boolean;
  item_id: string | null;
  partner_id: string;
  invoice_number: string;
  invoice_date: string;
  amount_excl_vat: number;
  vat_rate: number;
  vat_amount: number;
  amount_incl_vat: number;
  description: string | null;
  file_path: string | null;
  status: PurchaseInvoiceStatus;
  registered_by: string;
  created_at: string;
  updated_at: string;
  approved_at: string | null;
  paid_at: string | null;
  forwarded_to_accounting_at: string | null;
  forwarded_by: string | null;
  payment_batch_id: string | null;
  supplier_commission_excl_vat?: number | null;
  supplier_commission_vat?: number | null;
  refund_pending_at?: string | null;
  refund_reason?: string | null;
  /** Aan wie de partner factureerde: bureau (default) of customer (de gast betaalde rechtstreeks; alleen commissiegrondslag). */
  billed_to?: InvoiceBilledTo | string | null;
  /** Commissievrij gezet door admin (met reden); telt dan niet mee als commissiegrondslag. */
  commission_exempt?: boolean | null;
  commission_exempt_reason?: string | null;
  /** Losse inkoopfactuur (zonder onderdeel) op een commissiefactuur: de koppeling en het moment van definitief maken. */
  commission_invoice_id?: string | null;
  commission_invoiced_at?: string | null;
}

export interface PurchaseInvoiceWithRelations extends PurchaseInvoice {
  partner?: {
    id: string;
    name: string;
    email: string;
    /** Partner incasseert zelf (Rederij Doeksen): nooit in een betaalbatch, betaald via bankmatching. */
    pays_by_direct_debit?: boolean;
    /** Activiteitenpercentage; grondslag voor de commissie van een losse inkoopfactuur. */
    commission_percentage?: number | null;
    /** Voor de SnelStart-leverancierscontrole (src/lib/snelstartSupplier.ts). */
    kvk_number?: string | null;
    iban?: string | null;
    snelstart_relatiecode?: number | null;
    snelstart_iban?: string | null;
  };
  /** De commissiefactuur waar deze losse inkoopfactuur op staat. */
  commission_invoice?: { id: string; status: string | null } | null;
  program_request?: {
    id: string;
    reference_number: string | null;
    customer_name: string;
    customer_company: string | null;
  };
  program_request_item?: {
    id: string;
    block_name: string;
    commission_amount?: number | null;
    commission_status?: string | null;
    commission_percentage?: number | null;
  };
  /** Verdeling over onderdelen (verzamelfactuur); leeg bij een enkelvoudige koppeling via item_id. */
  allocations?: Array<{
    item_id: string;
    amount_excl_vat: number;
    program_request_item?: {
      id: string;
      block_name: string;
      commission_amount?: number | null;
      commission_status?: string | null;
      commission_percentage?: number | null;
    } | null;
  }>;
  accommodation_quote?: {
    id: string;
    partner_id: string;
    commission_amount: number | null;
    commission_status: string | null;
    invoiced_number: string | null;
    invoiced_amount: number | null;
  } | null;
  payment_batch?: {
    id: string;
    batch_reference: string;
    requested_execution_date: string;
  } | null;
  /** Projecten van de regels (verzamelfactuur): referentie per project. */
  line_projects?: Array<{ id: string; reference_number: string | null }>;
}

export interface PurchaseInvoiceLine {
  id?: string;
  invoice_id?: string;
  description: string;
  quantity: number;
  unit_price: number;
  amount_excl_vat: number;
  vat_rate: number;
  vat_amount: number;
  amount_incl_vat: number;
  sort_order: number;
}

export interface PurchaseInvoiceAllocation {
  id?: string;
  invoice_id?: string;
  item_id: string;
  amount_excl_vat: number;
  vat_rate: number;
  vat_amount: number;
  amount_incl_vat: number;
  notes?: string | null;
  sort_order: number;
}

export interface PurchaseInvoiceInsert {
  request_id: string;
  item_id?: string | null;
  partner_id: string;
  invoice_number: string;
  invoice_date: string;
  amount_excl_vat: number;
  vat_rate: number;
  vat_amount: number;
  amount_incl_vat: number;
  description?: string | null;
  file_path?: string | null;
  registered_by?: string;
  lines?: PurchaseInvoiceLine[];
  allocations?: PurchaseInvoiceAllocation[];
  /** When true, skip the duplicate (partner_id + invoice_number) check. */
  allowDuplicate?: boolean;
  /** Uitgelezen totaalbedrag incl. BTW van de originele PDF, voor verificatie tegen line-rows. */
  pdf_total_incl_vat?: number | null;
  /** Reden waarom een afwijking tussen onze berekening en het PDF-totaal geaccepteerd is. */
  amount_mismatch_reason?: string | null;
  /** `customer`: de gast betaalde deze factuur rechtstreeks aan de partner. */
  billed_to?: InvoiceBilledTo;
}


export interface PurchaseInvoiceUpdate {
  status?: PurchaseInvoiceStatus;
  billed_to?: InvoiceBilledTo;
  paid_at?: string | null;
  forwarded_to_accounting_at?: string | null;
  forwarded_by?: string | null;
  file_path?: string | null;
}

export interface PurchaseInvoiceFilters {
  requestId?: string;
  partnerId?: string;
  /** Een status, of het zicht `customer_billed` (door de gast betaalde facturen). */
  status?: PurchaseInvoiceStatus | 'customer_billed' | 'all';
  search?: string;
}

export interface PurchaseInvoiceStats {
  pending: number;
  /** Facturen die de gast rechtstreeks betaalde (alleen commissiegrondslag). */
  customerBilled: number;
  awaitingPdf: number;
  forwarded: number;
  paid: number;
  totalAmount: number;
}
