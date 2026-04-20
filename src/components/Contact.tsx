import { useTranslation } from "react-i18next";
import { Phone, MapPin, MessageCircle, Clock, Instagram, Facebook } from "lucide-react";
import { Button } from "@/components/ui/button";

const Contact = () => {
  const { t } = useTranslation();
  return (
    <section id="contact" className="py-20 md:py-28 bg-stripe">
      <div className="container">
        <div className="grid lg:grid-cols-2 gap-10">
          <div>
            <div className="text-xs font-racing uppercase tracking-[0.3em] text-primary mb-3">
              {t("contact.badge")}
            </div>
            <h2 className="font-display text-4xl md:text-5xl uppercase mb-6">
              {t("contact.title1")} <span className="text-gradient">{t("contact.title2")}</span>
            </h2>

            <div className="space-y-5 mb-8">
              <div className="flex gap-4">
                <MapPin className="h-6 w-6 text-primary shrink-0 mt-0.5" />
                <div>
                  <div className="font-display uppercase tracking-wide text-sm mb-1">{t("contact.address")}</div>
                  <div className="text-muted-foreground">{t("contact.addressValue")}</div>
                </div>
              </div>
              <div className="flex gap-4">
                <Phone className="h-6 w-6 text-primary shrink-0 mt-0.5" />
                <div>
                  <div className="font-display uppercase tracking-wide text-sm mb-1">{t("contact.phone")}</div>
                  <a href="tel:0548938266" className="text-muted-foreground hover:text-primary">
                    054-893-8266
                  </a>
                </div>
              </div>
              <div className="flex gap-4">
                <Clock className="h-6 w-6 text-primary shrink-0 mt-0.5" />
                <div>
                  <div className="font-display uppercase tracking-wide text-sm mb-1">{t("contact.hours")}</div>
                  <div className="text-muted-foreground text-sm leading-relaxed whitespace-pre-line">
                    {t("contact.hoursValue")}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <a href="https://wa.me/972548938266" target="_blank" rel="noreferrer">
                <Button variant="racing" size="lg">
                  <MessageCircle className="h-5 w-5" />
                  WhatsApp
                </Button>
              </a>
              <a href="tel:0548938266">
                <Button variant="racing-outline" size="lg">
                  <Phone className="h-5 w-5" />
                  {t("contact.call")}
                </Button>
              </a>
              <a href="https://www.instagram.com/drs_israel" target="_blank" rel="noreferrer" aria-label="Instagram">
                <Button variant="racing-outline" size="lg">
                  <Instagram className="h-5 w-5" />
                  Instagram
                </Button>
              </a>
              <a href="https://www.facebook.com/people/DRS/61550230950677/" target="_blank" rel="noreferrer" aria-label="Facebook">
                <Button variant="racing-outline" size="lg">
                  <Facebook className="h-5 w-5" />
                  Facebook
                </Button>
              </a>
            </div>
          </div>

          <div className="relative h-[280px] sm:h-[360px] lg:h-auto lg:min-h-[400px] border border-border overflow-hidden">
            <iframe
              title={t("contact.mapTitle")}
              src="https://www.google.com/maps?q=הרציף+בית+יהושע&output=embed"
              className="absolute inset-0 w-full h-full grayscale contrast-125"
              loading="lazy"
            />
            <div className="absolute inset-0 pointer-events-none border-4 border-primary/0 hover:border-primary/40 transition-colors" />
          </div>
        </div>
      </div>
    </section>
  );
};

export default Contact;
