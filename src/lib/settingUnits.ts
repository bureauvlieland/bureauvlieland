/** Eenheden en opmaak van numerieke instellingen in Instellingen (admin). */
/** De eenheid van een numerieke instelling, afgeleid van id, label en categorie. */
export type SettingUnit = "eur" | "pct" | "days" | "none";

export function settingUnit(setting: { id: string; label?: string | null; category?: string | null }): SettingUnit {
  const id = setting.id;
  const label = setting.label ?? "";
  if (/_days$|_days_/.test(id) || /\(dagen\)/i.test(label)) return "days";
  if (/_count$/.test(id)) return "none";
  if (/_pct$|_rate$|_percentage$/.test(id) || setting.category === "vat") return "pct";
  if (/_eur$|_pp$|_pp_per_day$/.test(id) || /\(€\)/.test(label)) return "eur";
  return "none";
}

export const euro = new Intl.NumberFormat("nl-NL", { style: "currency", currency: "EUR", minimumFractionDigits: 2 });

export function formatSettingNumber(value: unknown, unit: SettingUnit): string {
  const n = Number(value);
  if (!Number.isFinite(n)) return String(value ?? "");
  switch (unit) {
    case "eur":
      return euro.format(n);
    case "pct":
      return `${n}%`;
    case "days":
      return n === 1 ? "1 dag" : `${n} dagen`;
    default:
      return String(n);
  }
}

