import { Link, useLocation } from "react-router-dom";
import { ShoppingCart, User as UserIcon, LogOut, Flag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";

const Navbar = () => {
  const { items } = useCart();
  const { user } = useAuth();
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
      <div className="container flex h-16 items-center justify-between">
        <Link to="/" className="flex items-center gap-2 group">
          <div className="relative h-9 w-9 grid place-items-center bg-gradient-red rounded-sm shadow-red">
            <Flag className="h-5 w-5 text-primary-foreground" />
          </div>
          <div className="leading-tight">
            <div className="font-display text-lg uppercase tracking-wider">DRS</div>
            <div className="text-[10px] font-racing tracking-[0.3em] text-muted-foreground -mt-0.5">
              ISRAEL SIM
            </div>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-8">
          {navItem("/#about", "אודות")}
          {navItem("/#gallery", "גלריה")}
          {navItem("/#events", "אירועים")}
          {navItem("/#reviews", "ביקורות")}
          {navItem("/#contact", "צור קשר")}
          <Link
            to="/book"
            className="text-sm font-racing font-semibold uppercase tracking-widest text-foreground/80 hover:text-primary"
          >
            הזמנה
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          <Link to="/cart" className="relative">
            <Button variant="ghostDark" size="icon" aria-label="סל קניות">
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
              aria-label="התנתק"
            >
              <LogOut className="h-5 w-5" />
            </Button>
          ) : (
            <Link to="/auth">
              <Button variant="racing" size="sm">
                <UserIcon className="h-4 w-4" />
                התחבר
              </Button>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
