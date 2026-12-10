import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FIETSEN_HUREN, navItems } from "./MegaDropdown";
import { ScrollArea } from "@/components/ui/scroll-area";

interface MobileNavProps {
  onClose: () => void;
}

export const MobileNav = ({ onClose }: MobileNavProps) => {
  const [openDropdown, setOpenDropdown] = useState<string | null>("programmas");
  const { pathname } = useLocation();

  const toggle = (key: string) =>
    setOpenDropdown(openDropdown === key ? null : key);

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(href + "/");

  const isGroupActive = (hrefs: string[]) => hrefs.some((h) => isActive(h));

  const topLevelClass = (active: boolean) =>
    `text-base font-medium transition-colors ${active ? "text-primary" : "text-foreground"}`;

  const subItemClass = (href: string) =>
    `block py-2.5 text-sm transition-colors ${isActive(href) ? "text-primary font-medium" : "text-muted-foreground"}`;

  return (
    <ScrollArea className="h-[calc(100vh-4rem)]">
      <div className="flex flex-col gap-1 py-6 px-2">
        {/* Primary CTA */}
        <div className="px-2 mb-6">
          <Link to="/programma-op-maat" onClick={onClose}>
            <Button
              variant="default"
              className="w-full"
            >
              Start uw aanvraag
            </Button>
          </Link>
        </div>

        {/* Programma's */}
        <div className="px-2">
          <button
            onClick={() => toggle("programmas")}
            className={`flex items-center justify-between w-full py-3 ${topLevelClass(isGroupActive(navItems.programmasItems.map((i) => i.href)))}`}
          >
            <span>Programma's</span>
            <ChevronDown className={`h-4 w-4 transition-transform ${openDropdown === "programmas" ? "rotate-180" : ""}`} />
          </button>
          {openDropdown === "programmas" && (
            <div className="pl-4 pb-2">
              <p className="mb-1 text-[11px] text-muted-foreground">Voor groepen van 20 tot 150 personen</p>
              {navItems.programmasItems.map((item) => (
                <Link key={item.href} to={item.href} onClick={onClose} className={subItemClass(item.href)}>
                  {item.label}
                </Link>
              ))}
              <p className="mt-3 mb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                Inspiratie
              </p>
              {navItems.inspiratieItems.map((item) => (
                <Link key={item.href} to={item.href} onClick={onClose} className={subItemClass(item.href)}>
                  {item.label}
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Zelf regelen op Vlieland */}
        <div className="px-2">
          <button
            onClick={() => toggle("zelfregelen")}
            className={`flex items-center justify-between w-full py-3 ${topLevelClass(isGroupActive([...navItems.zelfRegelenItems, ...navItems.zelfRegelenTekstlinks].map((i) => i.href)))}`}
          >
            <span>Zelf regelen op Vlieland</span>
            <ChevronDown className={`h-4 w-4 transition-transform ${openDropdown === "zelfregelen" ? "rotate-180" : ""}`} />
          </button>
          {openDropdown === "zelfregelen" && (
            <div className="pl-4 pb-2">
              {navItems.zelfRegelenItems.map((item) => (
                <Link key={item.href} to={item.href} onClick={onClose} className={subItemClass(item.href)}>
                  {item.label}
                </Link>
              ))}
              <a
                href={FIETSEN_HUREN.href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={onClose}
                className="block py-2.5 text-sm text-muted-foreground"
              >
                {FIETSEN_HUREN.label}
              </a>
              {navItems.zelfRegelenTekstlinks.map((item) => (
                <Link key={item.href} to={item.href} onClick={onClose} className={`${subItemClass(item.href)} text-xs`}>
                  {item.label}
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Over ons */}
        <div className="px-2">
          <button
            onClick={() => toggle("overons")}
            className={`flex items-center justify-between w-full py-3 ${topLevelClass(isGroupActive(navItems.overOnsItems.map((i) => i.href)))}`}
          >
            <span>Over ons</span>
            <ChevronDown className={`h-4 w-4 transition-transform ${openDropdown === "overons" ? "rotate-180" : ""}`} />
          </button>
          {openDropdown === "overons" && (
            <div className="pl-4 pb-2">
              {navItems.overOnsItems.map((item) => (
                <Link key={item.href} to={item.href} onClick={onClose} className={subItemClass(item.href)}>
                  {item.label}
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Sitemap link */}
        <Link
          to="/sitemap"
          onClick={onClose}
          className="px-2 py-3 text-sm text-muted-foreground"
        >
          Sitemap
        </Link>
      </div>
    </ScrollArea>
  );
};
