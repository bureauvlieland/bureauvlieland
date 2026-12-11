import { describe, expect, it } from "vitest";
import { formatStayPeriod, formatStayPeriodWithNights, hasStayDates, stayNights, PERIOD_UNKNOWN_LABEL } from "@/lib/stayPeriod";

describe("stayPeriod", () => {
  const metDatums = { arrival_date: "2027-05-07", departure_date: "2027-05-09", period_text: "een weekend in mei" };
  const zonderDatums = { arrival_date: null, departure_date: null, period_text: "een weekend in mei, flexibel", nights_requested: 2 };

  it("toont de datums als die er zijn", () => {
    expect(hasStayDates(metDatums)).toBe(true);
    expect(formatStayPeriod(metDatums)).toMatch(/^vri? 7 mei tot zon? 9 mei 2027$/);
    expect(formatStayPeriod(metDatums, { style: "long" })).toBe("vrijdag 7 mei tot zondag 9 mei 2027");
    expect(stayNights(metDatums)).toBe(2);
  });

  it("valt terug op de tekst van de klant en het gevraagde aantal nachten", () => {
    expect(hasStayDates(zonderDatums)).toBe(false);
    expect(formatStayPeriod(zonderDatums)).toBe("een weekend in mei, flexibel");
    expect(stayNights(zonderDatums)).toBe(2);
    expect(formatStayPeriodWithNights(zonderDatums)).toBe("een weekend in mei, flexibel · 2 nachten");
  });

  it("geeft een vaste melding als er helemaal niets bekend is", () => {
    expect(formatStayPeriod({})).toBe(PERIOD_UNKNOWN_LABEL);
    expect(formatStayPeriod({ arrival_date: "onzin" }, { unknown: "nog open" })).toBe("nog open");
    expect(stayNights({})).toBeNull();
  });
});
