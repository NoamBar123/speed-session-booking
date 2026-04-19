import drsLogo from "@/assets/drs-logo-light.png";

const Footer = () => (
  <footer className="border-t border-border py-10 bg-background">
    <div className="container flex flex-col md:flex-row gap-4 items-center justify-between">
      <div className="flex items-center gap-3">
        <img
          src={drsLogo}
          alt="DRS - Drive & Ride Simulation"
          className="h-10 w-auto object-contain"
        />
      </div>
      <div className="text-xs text-muted-foreground font-racing uppercase tracking-widest">
        © {new Date().getFullYear()} · DRS Israel · כל הזכויות שמורות
      </div>
    </div>
  </footer>
);

export default Footer;
