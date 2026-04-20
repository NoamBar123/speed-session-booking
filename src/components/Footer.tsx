import { useTranslation } from "react-i18next";
import { Instagram, Facebook } from "lucide-react";
import drsLogo from "@/assets/drs-logo-light.png";

const Footer = () => {
  const { t } = useTranslation();
  return (
    <footer className="border-t border-border py-10 bg-background">
      <div className="container flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="flex items-center gap-3">
          <img
            src={drsLogo}
            alt="DRS - Drive & Ride Simulation"
            className="h-10 w-auto object-contain"
          />
        </div>

        <div className="flex items-center gap-3">
          <a
            href="https://www.instagram.com/drs_israel"
            target="_blank"
            rel="noreferrer"
            aria-label="Instagram - DRS Israel"
            className="h-10 w-10 grid place-items-center border border-border hover:border-primary hover:text-primary transition-colors"
          >
            <Instagram className="h-5 w-5" />
          </a>
          <a
            href="https://www.facebook.com/people/DRS/61550230950677/"
            target="_blank"
            rel="noreferrer"
            aria-label="Facebook - DRS Israel"
            className="h-10 w-10 grid place-items-center border border-border hover:border-primary hover:text-primary transition-colors"
          >
            <Facebook className="h-5 w-5" />
          </a>
        </div>

        <div className="text-xs text-muted-foreground font-racing uppercase tracking-widest text-center">
          © {new Date().getFullYear()} · DRS Israel · {t("footer.rights")}
        </div>
      </div>
    </footer>
  );
};

export default Footer;
