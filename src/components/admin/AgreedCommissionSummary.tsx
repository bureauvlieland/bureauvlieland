import { format, parseISO } from "date-fns";
import { nl } from "date-fns/locale";
import { usePartnerAgreements } from "@/hooks/usePartnerAgreements";
import { compareAgreedCommission, type AgreedCommissionPartnerLike } from "@/lib/partnerAgreements";

interface Props {
  partner: AgreedCommissionPartnerLike;
  /** Tekst voor de partner (u-vorm) in plaats van voor het bureau. */
  forPartner?: boolean;
  className?: string;
}

/**
 * De geaccepteerde commissieafspraak onder de profielpercentages
 * (plan-partnerafspraken-commissie.md, fase 4). Het profiel blijft leidend;
 * dit laat zien wat de partner heeft geaccepteerd en of het profiel afwijkt.
 */
export function AgreedCommissionSummary({ partner, forPartner = false, className }: Props) {
  const { data: agreements = [] } = usePartnerAgreements();
  const lines = compareAgreedCommission(partner);
  if (lines.length === 0 || !partner.agreed_commission_at) return null;

  const agreement = agreements.find((a) => a.id === partner.agreed_commission_agreement_id);
  const datum = format(parseISO(partner.agreed_commission_at), "d MMMM yyyy", { locale: nl });
  const titel = agreement ? `${agreement.title}, versie ${agreement.version}` : "commissieafspraak";
  const afwijkend = lines.filter((l) => l.status === "deviates");

  return (
    <div className={className ?? "space-y-1 text-xs text-muted-foreground"}>
      <p>
        {forPartner ? "U gaf akkoord op " : "Akkoord op "}
        {titel} op {datum}: {lines.map((l) => `${l.label.toLowerCase()} ${l.agreed}%`).join(", ")}.
      </p>
      {!forPartner &&
        afwijkend.map((l) => (
          <p key={l.kind} className="text-amber-700">
            {l.label}: afspraak {l.agreed}%, profiel {l.profile}%. Het profiel gaat voor bij het rekenen.
          </p>
        ))}
      {forPartner && afwijkend.length > 0 && <p>Voor u geldt een aparte afspraak; het percentage in uw profiel gaat voor.</p>}
    </div>
  );
}
