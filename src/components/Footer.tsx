import drsLogo from "@/assets/drs-logo-circle.png";

const Footer = () => (
  <footer className="border-t border-border py-10 bg-background">
    <div className="container flex flex-col md:flex-row gap-4 items-center justify-between">
      <div className="flex items-center gap-3">
        <img
          src={drsLogo}
          alt="DRS Drive & Ride Simulation"
          width={36}
          height={36}
          className="h-9 w-9 rounded-full object-cover ring-1 ring-primary/40"
        />
        <span className="font-display uppercase tracking-wider">DRS · Drive &amp; Ride Simulation</span>
      </div>
      <div className="text-xs text-muted-foreground font-racing uppercase tracking-widest">
        © {new Date().getFullYear()} · כל הזכויות שמורות
      </div>
    </div>
  </footer>
);

export default Footer;
