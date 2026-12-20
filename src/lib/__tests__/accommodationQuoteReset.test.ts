import { describe, it, expect } from "vitest";
import { buildReRequestEmail, describeCurrentSetup, describeSetupChange, isResettableQuoteStatus } from "@/lib/accommodationQuoteReset";

describe("describeSetupChange", () => {
  it("benoemt een gewijzigde kamerindeling van oud naar nieuw", () => {
    const reason = describeSetupChange(
      { room_count: 8, room_types: ["double"], board_preference: "breakfast" },
      { room_count: 16, room_types: ["single"], board_preference: "breakfast" },
    );
    expect(reason).toBe("Kamerindeling gewijzigd: 8 kamers · tweepersoonskamer → 16 kamers · eenpersoonskamer");
  });

  it("benoemt ook een gewijzigde verzorging", () => {
    const reason = describeSetupChange({ room_count: 8, board_preference: "breakfast" }, { room_count: 8, board_preference: "room_only" });
    expect(reason).toMatch(/^Verzorging gewijzigd: logies & ontbijt → /);
    expect(reason).not.toMatch(/Kamerindeling/);
  });

  it("geeft null als er niets is veranderd", () => {
    expect(describeSetupChange({ room_count: 8, room_types: ["double"] }, { room_count: 8, room_types: ["double"] })).toBeNull();
  });

  it("valt terug op 'niet opgegeven' bij lege waarden", () => {
    expect(describeSetupChange({}, { room_count: 4 })).toBe("Kamerindeling gewijzigd: niet opgegeven → 4 kamers");
  });
});

describe("describeCurrentSetup", () => {
  it("vat de huidige uitvraag samen", () => {
    expect(describeCurrentSetup({ room_count: 16, room_types: ["single"], board_preference: "breakfast" })).toBe("Uitvraag gewijzigd: 16 kamers · eenpersoonskamer · logies & ontbijt");
  });
});

describe("buildReRequestEmail", () => {
  it("zet reden en nieuwe uitvraag in de mail", () => {
    const { subject, body } = buildReRequestEmail({
      customerName: "Suzan Kooij",
      customerCompany: "BCE",
      periodLine: "1 t/m 4 juli 2027",
      nights: 3,
      numberOfGuests: 16,
      setup: { room_count: 16, room_types: ["single"], board_preference: "breakfast" },
      reason: "Kamerindeling gewijzigd: 8 kamers → 16 kamers",
    });
    expect(subject).toBe("Gewijzigde uitvraag logies — Suzan Kooij (16 gasten)");
    expect(body).toContain("**Suzan Kooij (BCE)**");
    expect(body).toContain("Kamerindeling gewijzigd: 8 kamers → 16 kamers");
    expect(body).toContain("- Gewenste kamers: 16 kamers · Eenpersoonskamer");
    expect(body).toContain("- Gewenste verzorging: Logies & ontbijt");
    expect(body).toContain("(3 nachten)");
  });
});

describe("isResettableQuoteStatus", () => {
  it("laat alleen lopende offertes opnieuw uitvragen", () => {
    expect(isResettableQuoteStatus("submitted")).toBe(true);
    expect(isResettableQuoteStatus("pending")).toBe(true);
    expect(isResettableQuoteStatus("declined")).toBe(false);
    expect(isResettableQuoteStatus(null)).toBe(false);
  });
});
