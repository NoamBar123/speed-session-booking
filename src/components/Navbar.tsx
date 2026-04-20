import { Link, useLocation } from "react-router-dom";
import { ShoppingCart, User as UserIcon, LogOut } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import LanguageToggle from "@/components/LanguageToggle";
import drsLogo from "@/assets/drs-logo-light.png";

const Navbar = () => {
  const { items } = useCart();
  const { user } = useAuth();
  const { t } = useTranslation();
  const loc = useLocation();

  const navItem = (href: string, label: string) => {
    const active = loc.hash === href || (href === "#book" && loc.pathname === "/book");
    return (
      <a
        href={href}
        className={`text-sm font-racing font-semibold uppercase tracking-widest transition-colors ${
          active ? "text-primary" : "text-foreground/80 hover:text-primary"
        }`}
      >
        {label}
      </a>
    );
  };

  return (
    <header className="sticky top-0 z-50 backdrop-blur-xl bg-background/80 border-b border-border">
      <div className="container flex h-16 items-center justify-between gap-2">
        <Link to="/" className="flex items-center group shrink-0" aria-label="DRS - Drive & Ride Simulation">
          <img
            src={drsLogo}
            alt="DRS - Drive & Ride Simulation"
            className="h-8 md:h-12 w-auto max-w-[120px] md:max-w-none object-contain drop-shadow-[0_0_12px_hsl(var(--primary)/0.25)] transition-transform group-hover:scale-105"
          />
        </Link>

        <nav className="hidden md:flex items-center gap-8">
          {navItem("/#about", t("nav.about"))}
          {navItem("/#gallery", t("nav.gallery"))}
          {navItem("/#events", t("nav.events"))}
          {navItem("/#reviews", t("nav.reviews"))}
          {navItem("/#contact", t("nav.contact"))}
          <Link
            to="/book"
            className="text-sm font-racing font-semibold uppercase tracking-widest text-foreground/80 hover:text-primary"
          >
            {t("nav.booking")}
          </Link>
        </nav>

        <div className="flex items-center gap-1 md:gap-2">
          <LanguageToggle />
          <Link to="/cart" className="relative">
            <Button variant="ghostDark" size="icon" aria-label={t("common.cart")}>
              <ShoppingCart className="h-5 w-5" />
            </Button>
            {items.length > 0 && (
              <Badge className="absolute -top-1 -right-1 h-5 min-w-5 px-1 bg-primary text-primary-foreground border-2 border-background">
                {items.length}
              </Badge>
            )}
          </Link>
          {user ? (
            <Button
              variant="ghostDark"
              size="icon"
              onClick={() => supabase.auth.signOut()}
              aria-label={t("common.logout")}
            >
              <LogOut className="h-5 w-5" />
            </Button>
          ) : (
            <Link to="/auth">
              <Button variant="racing" size="sm">
                <UserIcon className="h-4 w-4" />
                {t("common.login")}
              </Button>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
