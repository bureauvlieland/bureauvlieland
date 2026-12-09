import { Link } from "react-router-dom";
import {
  ArrowRight,
  BedDouble,
  Bike,
  Briefcase,
  CalendarDays,
  Compass,
  ExternalLink,
  Gem,
  Heart,
  PartyPopper,
  Tent,
  UtensilsCrossed,
  Users,
  Zap,
} from "lucide-react";

interface NavItem {
  label: string;
  href: string;
  highlight?: boolean;
  description?: string;
  icon?: React.ComponentType<{ className?: string }>;
}

interface MegaDropdownProps {
  onNavigate?: () => void;
}

// Drie groepen (plan website 2027, fase 2): wat wij voor u regelen, wat u zelf
// op Vlieland regelt, en over ons. Geen eigen menu-ingang meer voor de
// programma-bouwer; die blijft als tekstlink onder "Zelf regelen".
const programmasItems: NavItem[] = [
  {
    label: "Meerdaags bedrijfsuitje",
    href: "/meerdaags-bedrijfsuitje-vlieland",
    description: "Twee of drie dagen met de hele organisatie op het eiland",
    icon: Compass,
    highlight: true,
  },
  {
    label: "Personeelsuitje",
    href: "/personeelsuitje-vlieland",
    description: "Met de hele club naar Vlieland, met of zonder overnachting",
    icon: Users,
  },
  {
    label: "Zakelijk evenement",
    href: "/zakelijk-evenement-vlieland",
    description: "Congres, nascholing of bestuursweekend op het eiland",
    icon: Briefcase,
  },
  {
    label: "Verenigings- en groepsweekend",
    href: "/groepsweekend-vlieland",
    description: "Een weekend weg met de vereniging, club of vriendengroep",
    icon: Tent,
  },
  {
    label: "Familieweekend",
    href: "/familieweekend-vlieland",
    description: "Drie generaties samen op het eiland",
    icon: Heart,
  },
  {
    label: "Jubileum vieren",
    href: "/jubileum-vlieland",
    description: "Een mijlpaal vieren met al uw gasten",
    icon: PartyPopper,
  },
  {
    label: "Trouwen op Vlieland",
    href: "/trouwen-op-vlieland",
    description: "Wij regelen het met onze partners op het eiland",
    icon: Gem,
  },
];

// Onder de programma's: kijken hoe anderen het deden.
const inspiratieItems: NavItem[] = [
  { label: "Voorbeeldprogramma's", href: "/voorbeeldprogrammas" },
  { label: "Referenties", href: "/referenties" },
  { label: "Alle doelgroepen", href: "/voor-wie" },
];

// "Zelf regelen op Vlieland": wat de klant zonder voorstel kan regelen.
const zelfRegelenItems: NavItem[] = [
  {
    label: "Activiteiten direct boeken",
    href: "/activiteiten-boeken",
    description: "Bekijk vertrektijden en boek losse activiteiten online",
    icon: Zap,
    highlight: true,
  },
  {
    label: "Alle activiteiten",
    href: "/bouwstenen",
    description: "De activiteiten van onze eilandpartners op een rij",
    icon: Compass,
  },
  {
    label: "Overnachten",
    href: "/logies-vlieland",
    description: "Hotel, groepsaccommodatie of camping voor uw groep",
    icon: BedDouble,
  },
  {
    label: "Samen eten",
    href: "/catering",
    description: "Groepsdiners op locatie en lunchpakketten voor onderweg",
    icon: UtensilsCrossed,
  },
  {
    label: "Agenda",
    href: "/evenementen",
    description: "Wat er op het eiland te doen is",
    icon: CalendarDays,
  },
];

/** Externe link: fietsen huren, buiten de site. */
export const FIETSEN_HUREN = {
  label: "Fietsen huren",
  href: "https://bureauvlieland.fietsreserveren.nl/",
};

// Tekstlinks onder "Zelf regelen": de programma-bouwer en snel aanvragen.
const zelfRegelenTekstlinks: NavItem[] = [
  { label: "Zelf een programma samenstellen", href: "/programma-samenstellen" },
  { label: "Snel aanvragen", href: "/snel-aanvragen" },
];

const overOnsItems: NavItem[] = [
  { label: "Onze werkwijze", href: "/onze-werkwijze" },
  { label: "Voor wie", href: "/voor-wie" },
  { label: "Over Bureau Vlieland", href: "/over-ons" },
  { label: "Aangesloten partners", href: "/partners" },
  { label: "Samenwerken", href: "/samenwerken" },
  { label: "Contact", href: "/contact" },
  { label: "Veelgestelde vragen", href: "/veelgestelde-vragen" },
];

const renderIconCard = (item: NavItem, onNavigate?: () => void) => {
  const Icon = item.icon;
  return (
    <Link
      key={item.href}
      to={item.href}
      onClick={onNavigate}
      className="group flex items-start gap-3 rounded-lg p-3 transition-all duration-150 hover:bg-primary/5 hover:translate-x-0.5"
    >
      {Icon && (
        <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
          <Icon className="h-4 w-4" />
        </span>
      )}
      <span className="flex-1 min-w-0">
        <span className="block text-sm font-semibold text-foreground leading-tight">
          {item.label}
        </span>
        {item.description && (
          <span className="block text-xs text-muted-foreground mt-0.5">
            {item.description}
          </span>
        )}
      </span>
      <ArrowRight className="h-4 w-4 mt-1 text-muted-foreground translate-x-0 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
    </Link>
  );
};

export const ProgrammasMega = ({ onNavigate }: MegaDropdownProps) => {
  return (
    <div className="bg-card p-6 w-[440px] rounded-lg">
      <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground mb-4">
        Programma's voor groepen van 20 tot 150 personen
      </h3>
      <div className="space-y-1.5">
        {programmasItems.map((item) => renderIconCard(item, onNavigate))}
      </div>

      <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground mt-5 mb-3 pt-4 border-t border-border">
        Inspiratie
      </h3>
      <div className="flex flex-wrap gap-2">
        {inspiratieItems.map((item) => (
          <Link
            key={item.href}
            to={item.href}
            onClick={onNavigate}
            className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground transition-colors hover:border-primary/50 hover:bg-primary/5 hover:text-primary"
          >
            {item.label}
          </Link>
        ))}
      </div>
    </div>
  );
};

export const ZelfRegelenMega = ({ onNavigate }: MegaDropdownProps) => {
  return (
    <div className="bg-card p-6 w-[420px] rounded-lg">
      <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground mb-4">
        Zelf regelen op Vlieland
      </h3>
      <div className="space-y-1.5">
        {zelfRegelenItems.map((item) => renderIconCard(item, onNavigate))}
        <a
          href={FIETSEN_HUREN.href}
          target="_blank"
          rel="noopener noreferrer"
          onClick={onNavigate}
          className="group flex items-start gap-3 rounded-lg p-3 transition-all duration-150 hover:bg-primary/5 hover:translate-x-0.5"
        >
          <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
            <Bike className="h-4 w-4" />
          </span>
          <span className="flex-1 min-w-0">
            <span className="block text-sm font-semibold text-foreground leading-tight">{FIETSEN_HUREN.label}</span>
            <span className="block text-xs text-muted-foreground mt-0.5">Reserveer uw fietsen online, u haalt ze op bij de boot</span>
          </span>
          <ExternalLink className="h-4 w-4 mt-1 text-muted-foreground" />
        </a>
      </div>

      <div className="mt-5 pt-4 border-t border-border flex flex-wrap gap-x-4 gap-y-1">
        {zelfRegelenTekstlinks.map((item) => (
          <Link
            key={item.href}
            to={item.href}
            onClick={onNavigate}
            className="text-xs text-muted-foreground underline-offset-4 hover:text-primary hover:underline"
          >
            {item.label}
          </Link>
        ))}
      </div>
    </div>
  );
};

export const OverOnsDropdown = ({ onNavigate }: MegaDropdownProps) => {
  return (
    <div className="p-2 min-w-[220px]">
      {overOnsItems.map((item) => (
        <Link
          key={item.href}
          to={item.href}
          onClick={onNavigate}
          className="block rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
        >
          {item.label}
        </Link>
      ))}
    </div>
  );
};

export const navItems = {
  programmasItems,
  inspiratieItems,
  zelfRegelenItems,
  zelfRegelenTekstlinks,
  overOnsItems,
};
