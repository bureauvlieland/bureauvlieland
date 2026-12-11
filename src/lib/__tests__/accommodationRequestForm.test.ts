import { describe, expect, it } from "vitest";
import {
  EMPTY_ACCOMMODATION_REQUEST_FORM,
  buildAccommodationRequestInsert,
  isAccommodationRequestFormValid,
  validateAccommodationRequestForm,
  type AccommodationRequestFormData,
} from "@/lib/accommodationRequestForm";

/**
 * Het korte logiesformulier (11 december 2026): alleen naam, e-mailadres,
 * periode en aantal personen zijn verplicht. Telefoon, organisatie, nachten,
 * type en opmerkingen zijn optioneel en mogen leeg naar de database.
 */
const geldig: AccommodationRequestFormData = {
  ...EMPTY_ACCOMMODATION_REQUEST_FORM,
  customer_name: "  Anna de Vries ",
  customer_email: " Anna@Voorbeeld.NL ",
  period_text: " een weekend in mei, flexibel ",
  number_of_guests: "40",
};

describe("validateAccommodationRequestForm", () => {
  it("accepteert een aanvraag met alleen de vier verplichte velden", () => {
    expect(validateAccommodationRequestForm(geldig)).toEqual({});
    expect(isAccommodationRequestFormValid(geldig)).toBe(true);
  });

  it("eist naam, e-mailadres, periode en aantal personen", () => {
    const errors = validateAccommodationRequestForm(EMPTY_ACCOMMODATION_REQUEST_FORM);
    expect(Object.keys(errors).sort()).toEqual(["customer_email", "customer_name", "number_of_guests", "period_text"]);
  });

  it("laat telefoon, organisatie, nachten, type en opmerkingen leeg", () => {
    const errors = validateAccommodationRequestForm({ ...geldig, customer_phone: "", nights_requested: "", accommodation_type: "" });
    expect(errors).toEqual({});
  });

  it("controleert het e-mailadres op vorm", () => {
    expect(validateAccommodationRequestForm({ ...geldig, customer_email: "anna@voorbeeld" }).customer_email).toMatch(/e-mailadres/);
    expect(validateAccommodationRequestForm({ ...geldig, customer_email: "anna@voorbeeld.nl" })).toEqual({});
  });

  it("eist een heel aantal personen van minimaal 1", () => {
    expect(validateAccommodationRequestForm({ ...geldig, number_of_guests: "0" }).number_of_guests).toBeTruthy();
    expect(validateAccommodationRequestForm({ ...geldig, number_of_guests: "veel" }).number_of_guests).toBeTruthy();
    expect(validateAccommodationRequestForm({ ...geldig, number_of_guests: "12,5" }).number_of_guests).toBeTruthy();
    expect(validateAccommodationRequestForm({ ...geldig, number_of_guests: "1" })).toEqual({});
  });

  it("controleert het aantal nachten alleen als het is ingevuld", () => {
    expect(validateAccommodationRequestForm({ ...geldig, nights_requested: "0" }).nights_requested).toBeTruthy();
    expect(validateAccommodationRequestForm({ ...geldig, nights_requested: "twee" }).nights_requested).toBeTruthy();
    expect(validateAccommodationRequestForm({ ...geldig, nights_requested: "2" })).toEqual({});
  });
});

describe("buildAccommodationRequestInsert", () => {
  it("trimt, normaliseert het e-mailadres en zet lege optionele velden op null", () => {
    const row = buildAccommodationRequestInsert(geldig);
    expect(row).toEqual({
      customer_name: "Anna de Vries",
      customer_email: "anna@voorbeeld.nl",
      customer_phone: null,
      customer_company: null,
      period_text: "een weekend in mei, flexibel",
      nights_requested: null,
      arrival_date: null,
      departure_date: null,
      number_of_guests: 40,
      accommodation_type: "no_preference",
      special_requests: null,
      wants_activities: false,
      status: "submitted",
    });
  });

  it("neemt de optionele velden mee als ze zijn ingevuld", () => {
    const row = buildAccommodationRequestInsert({
      ...geldig,
      customer_phone: " 0612345678 ",
      customer_company: "Vereniging Zeewind",
      nights_requested: "2",
      accommodation_type: "group_accommodation",
      special_requests: " Budget rond 75 euro per persoon. ",
    });
    expect(row.customer_phone).toBe("0612345678");
    expect(row.customer_company).toBe("Vereniging Zeewind");
    expect(row.nights_requested).toBe(2);
    expect(row.accommodation_type).toBe("group_accommodation");
    expect(row.special_requests).toBe("Budget rond 75 euro per persoon.");
  });

  it("laat de optie wants_activities het formulier overschrijven (gekoppeld programma)", () => {
    expect(buildAccommodationRequestInsert(geldig, { wantsActivities: true }).wants_activities).toBe(true);
  });

  it("weigert een ongeldig formulier", () => {
    expect(() => buildAccommodationRequestInsert({ ...geldig, period_text: "" })).toThrow(/period_text/);
  });
});
