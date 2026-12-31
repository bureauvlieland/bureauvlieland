// @vitest-environment jsdom
//
// Schakelaar "Betaalbatches genereren" (Instellingen > Functies). Staat hij
// uit, dan maakt de admin geen SEPA-bestanden meer: het tabblad "Nieuwe
// batch" en de genereerknop verdwijnen en de melding verwijst naar
// SnelStart. De historie en het downloaden van oude batches blijven.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

let settingValue: unknown = false;

vi.mock("@/components/admin/AdminLayout", () => ({
  AdminLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

vi.mock("@/hooks/useAppSettings", () => ({
  useAppSettings: () => ({
    getSetting: (_id: string, fallback: unknown) => (settingValue === undefined ? fallback : settingValue),
  }),
}));

const batchRow = {
  id: "batch-1",
  batch_reference: "BATCH-2612-0001",
  created_at: "2026-12-07T12:56:31Z",
  requested_execution_date: "2026-12-08",
  transaction_count: 3,
  total_amount: 1234.56,
  status: "generated",
  xml_file_path: "batch-1/BureauVlieland_SEPA_BATCH-2612-0001_2026-12-08.xml",
};

const candidateRow = {
  id: "inv-1",
  invoice_number: "202610084",
  invoice_date: "2026-12-08",
  amount_incl_vat: 351,
  description: null,
  status: "forwarded",
  payment_batch_id: null,
  request_id: null,
  partners: { id: "p1", name: "Vliehors Expres", iban: "NL91ABNA0417164300", pays_by_direct_debit: false },
  program_requests: null,
};

const invoke = vi.fn();
const fromCalls: string[] = [];

function thenableQuery(table: string) {
  fromCalls.push(table);
  const rows = table === "payment_batches" ? [batchRow] : table === "partner_purchase_invoices" ? [candidateRow] : [];
  const q: Record<string, unknown> = {};
  const chain = () => q;
  for (const m of ["select", "eq", "is", "in", "order", "update", "insert"]) q[m] = chain;
  q.then = (resolve: (v: unknown) => void) => resolve({ data: rows, error: null });
  return q;
}

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: (table: string) => thenableQuery(table),
    functions: { invoke: (...args: unknown[]) => invoke(...args) },
    storage: { from: () => ({ download: vi.fn() }) },
  },
}));

import AdminPaymentBatches from "../AdminPaymentBatches";

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <AdminPaymentBatches />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  fromCalls.length = 0;
  invoke.mockReset();
});
afterEach(cleanup);

describe("AdminPaymentBatches: schakelaar uit (standaard)", () => {
  beforeEach(() => {
    settingValue = false;
  });

  it("toont de SnelStart-melding en verbergt tabblad en genereerknop", async () => {
    renderPage();
    expect(
      screen.getByText("Betaalbestanden maak je in SnelStart: Bankieren > Betaalopdrachten"),
    ).toBeTruthy();
    expect(screen.queryByRole("tab", { name: /Nieuwe batch/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /Genereer SEPA-bestand/ })).toBeNull();
    await waitFor(() => expect(screen.getByText("BATCH-2612-0001")).toBeTruthy());
  });

  it("laat de historie en de download van oude batches staan", async () => {
    renderPage();
    expect(screen.getByRole("tab", { name: /Historie/ })).toBeTruthy();
    await waitFor(() => expect(screen.getByText("BATCH-2612-0001")).toBeTruthy());
    expect(screen.getByTitle("Download XML")).toBeTruthy();
  });

  it("haalt geen kandidaten op en roept de edge function niet aan", async () => {
    renderPage();
    await waitFor(() => expect(fromCalls).toContain("payment_batches"));
    expect(fromCalls).not.toContain("partner_purchase_invoices");
    expect(invoke).not.toHaveBeenCalled();
  });

  it("behandelt een ontbrekende instelling als uit", () => {
    settingValue = undefined;
    renderPage();
    expect(screen.queryByRole("tab", { name: /Nieuwe batch/ })).toBeNull();
    expect(screen.getByTestId("payment-batches-disabled")).toBeTruthy();
  });
});

describe("AdminPaymentBatches: schakelaar aan", () => {
  beforeEach(() => {
    settingValue = true;
  });

  it("toont het tabblad Nieuwe batch en de genereerknop, zonder SnelStart-melding", async () => {
    renderPage();
    expect(screen.getByRole("tab", { name: /Nieuwe batch/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Genereer SEPA-bestand/ })).toBeTruthy();
    expect(screen.queryByTestId("payment-batches-disabled")).toBeNull();
    await waitFor(() => expect(screen.getByText("202610084")).toBeTruthy());
    expect(fromCalls).toContain("partner_purchase_invoices");
  });
});
