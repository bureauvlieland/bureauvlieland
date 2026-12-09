import { describe, it, expect, vi, beforeEach } from "vitest";

const calls = {
  updates: [] as { table: string; payload: Record<string, unknown>; id: string }[],
  inserts: [] as { table: string; payload: Record<string, unknown> }[],
  invokes: [] as { name: string; body: unknown }[],
};
let invokeResult: { data: unknown; error: unknown } = { data: { success: true }, error: null };

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: vi.fn((table: string) => ({
      update: vi.fn((payload: Record<string, unknown>) => ({
        eq: vi.fn(async (_col: string, id: string) => {
          calls.updates.push({ table, payload, id });
          return { error: null };
        }),
      })),
      insert: vi.fn(async (payload: Record<string, unknown>) => {
        calls.inserts.push({ table, payload });
        return { error: null };
      }),
    })),
    storage: { from: vi.fn() },
    functions: {
      invoke: vi.fn(async (name: string, opts: { body: unknown }) => {
        calls.invokes.push({ name, body: opts.body });
        return invokeResult;
      }),
    },
  },
}));

const reportError = vi.fn();
vi.mock("@/lib/errorReporting", () => ({ reportError: (...args: unknown[]) => reportError(...args) }));

import { submitPartnerAccommodationQuote } from "@/lib/submitPartnerAccommodationQuote";

const quoteData = {
  accommodationName: "Zeezicht",
  description: "",
  priceTotal: 4650.12,
  pricePerPersonPerNight: 96.88,
  priceIncludesVat: true,
  vatRate: 9,
  includes: [],
  conditions: "",
  boardType: "",
  boardNotes: "",
  validUntil: "2026-12-21",
  partnerNotes: "",
  roomConfiguration: [],
  images: [],
  quoteExternalUrl: "",
};

const target = {
  quoteId: "quote-1",
  partnerId: "partner-1",
  partnerName: "Zeezicht Vlieland",
  requestId: "req-1",
  requestStatus: "processing",
  linkedProgramId: "program-1",
  existingAttachmentPath: null,
  existingAttachmentFilename: null,
};

beforeEach(() => {
  calls.updates.length = 0;
  calls.inserts.length = 0;
  calls.invokes.length = 0;
  reportError.mockClear();
  invokeResult = { data: { success: true }, error: null };
});

describe("submitPartnerAccommodationQuote", () => {
  it("slaat op, meldt bij het bureau (werkbanktaak + mail) en logt in de tijdlijn", async () => {
    await submitPartnerAccommodationQuote(target, quoteData);

    expect(calls.updates).toHaveLength(1);
    expect(calls.updates[0]).toMatchObject({ table: "accommodation_quotes", id: "quote-1" });
    expect(calls.updates[0].payload).toMatchObject({ status: "submitted", forwarded_at: null, reset_reason: null });

    // De bureau-melding loopt via de edge function; zonder deze aanroep
    // krijgt het bureau geen werkbanktaak en geen mail.
    expect(calls.invokes).toEqual([{ name: "create-quote-review-todo", body: { quoteId: "quote-1" } }]);

    expect(calls.inserts).toHaveLength(1);
    expect(calls.inserts[0]).toMatchObject({
      table: "program_request_history",
      payload: { request_id: "program-1", action: "accommodation_quote_submitted", actor: "partner", actor_name: "Zeezicht Vlieland" },
    });
    expect(reportError).not.toHaveBeenCalled();
  });

  it("zet een geaccepteerde aanvraag terug naar processing bij een herziene offerte", async () => {
    await submitPartnerAccommodationQuote({ ...target, requestStatus: "accepted" }, quoteData);
    expect(calls.updates.map((u) => u.table)).toEqual(["accommodation_quotes", "accommodation_requests"]);
    expect(calls.updates[1].payload).toEqual({ status: "processing" });
  });

  it("rapporteert een mislukte bureau-melding zonder de indiening te laten falen", async () => {
    invokeResult = { data: { error: "Offerte niet gevonden" }, error: null };
    await expect(submitPartnerAccommodationQuote(target, quoteData)).resolves.toBeUndefined();
    expect(reportError).toHaveBeenCalledTimes(1);
    expect(reportError.mock.calls[0][1]).toMatchObject({ where: expect.stringContaining("create-quote-review-todo") });
  });

  it("slaat de tijdlijn over zonder gekoppeld programma", async () => {
    await submitPartnerAccommodationQuote({ ...target, linkedProgramId: null }, quoteData);
    expect(calls.inserts).toHaveLength(0);
  });
});
