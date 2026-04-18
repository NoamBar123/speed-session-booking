import { Flag } from "lucide-react";

const Footer = () => (
  <footer className="border-t border-border py-10 bg-background">
    <div className="container flex flex-col md:flex-row gap-4 items-center justify-between">
      <div className="flex items-center gap-2">
        <div className="h-8 w-8 grid place-items-center bg-gradient-red rounded-sm">
          <Flag className="h-4 w-4 text-primary-foreground" />
        </div>
        <span className="font-display uppercase tracking-wider">DRS Israel Simulation</span>
      </div>
      <div className="text-xs text-muted-foreground font-racing uppercase tracking-widest">
        © {new Date().getFullYear()} · כל הזכויות שמורות
      </div>
    </div>
  </footer>
);

export default Footer;
