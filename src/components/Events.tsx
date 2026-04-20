import { useTranslation } from "react-i18next";
import { Briefcase, Cake, GraduationCap, Beer } from "lucide-react";
import { Button } from "@/components/ui/button";

const Events = () => {
  const { t } = useTranslation();
  const events = [
    { icon: Briefcase, key: "corporate" as const },
    { icon: Cake, key: "birthday" as const },
    { icon: GraduationCap, key: "course" as const },
    { icon: Beer, key: "group" as const },
  ];

  return (
    <section id="events" className="py-20 md:py-28">
      <div className="container">
        <div className="max-w-2xl mb-14">
          <div className="text-xs font-racing uppercase tracking-[0.3em] text-primary mb-3">
            {t("events.badge")}
          </div>
          <h2 className="font-display text-4xl md:text-5xl uppercase mb-4">
            {t("events.title1")} <span className="text-gradient">{t("events.title2")}</span>
          </h2>
          <p className="text-muted-foreground text-lg">{t("events.desc")}</p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
          {events.map(({ icon: Icon, key }) => (
            <div
              key={key}
              className="group relative p-6 bg-card border border-border hover:border-primary/60 transition-all overflow-hidden"
            >
              <div className="absolute top-0 right-0 h-1 w-full bg-gradient-red opacity-60 group-hover:opacity-100 transition-opacity" />
              <div className="text-[10px] font-racing tracking-[0.3em] text-primary uppercase mb-3">
                {t(`events.items.${key}.badge`)}
              </div>
              <Icon className="h-8 w-8 text-primary mb-4 group-hover:scale-110 transition-transform" />
              <h3 className="font-display text-lg uppercase mb-2 leading-tight">
                {t(`events.items.${key}.title`)}
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {t(`events.items.${key}.desc`)}
              </p>
            </div>
          ))}
        </div>

        <div className="bg-card border-2 border-primary/40 p-6 md:p-8 flex flex-wrap items-center justify-between gap-4 shadow-card">
          <div>
            <div className="font-display text-2xl uppercase mb-1">{t("events.cta.title")}</div>
            <p className="text-muted-foreground text-sm">{t("events.cta.desc")}</p>
          </div>
          <a href="https://wa.me/972548938266" target="_blank" rel="noreferrer">
            <Button variant="racing" size="lg">
              {t("events.cta.button")}
            </Button>
          </a>
        </div>
      </div>
    </section>
  );
};

export default Events;
