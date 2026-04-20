import { useTranslation } from "react-i18next";
import { Gauge, Trophy, Users, Shield, Flag, Bike, Plane, Zap } from "lucide-react";

const About = () => {
  const { t } = useTranslation();

  const stations = [
    { icon: Flag, key: "f1" as const },
    { icon: Gauge, key: "gt" as const },
    { icon: Bike, key: "motogp" as const },
    { icon: Plane, key: "flight" as const },
    { icon: Zap, key: "wheelie" as const },
  ];

  const features = [
    { icon: Trophy, key: "improve" as const },
    { icon: Flag, key: "experience" as const },
    { icon: Shield, key: "safe" as const },
    { icon: Bike, key: "vehicles" as const },
    { icon: Gauge, key: "gear" as const },
    { icon: Users, key: "events" as const },
  ];

  return (
    <section id="about" className="py-20 md:py-28 relative">
      <div className="container">
        <div className="max-w-3xl mb-14">
          <div className="text-xs font-racing uppercase tracking-[0.3em] text-primary mb-3">
            {t("about.welcome")}
          </div>
          <h2 className="font-display text-4xl md:text-5xl uppercase mb-4">
            {t("about.title1")} <span className="text-gradient">{t("about.title2")}</span>
          </h2>
          <div className="space-y-3 text-muted-foreground text-lg leading-relaxed">
            <p>{t("about.p1")}</p>
            <p>{t("about.p2")}</p>
            <p className="text-foreground">{t("about.p3")}</p>
          </div>
        </div>

        <div className="mb-10">
          <div className="text-xs font-racing uppercase tracking-[0.3em] text-primary mb-3">
            {t("about.stationsBadge")}
          </div>
          <h3 className="font-display text-3xl md:text-4xl uppercase mb-3">
            {t("about.stationsTitle1")}{" "}
            <span className="text-gradient">{t("about.stationsTitle2")}</span>
          </h3>
          <p className="text-muted-foreground leading-relaxed max-w-2xl">
            {t("about.stationsDesc")}
          </p>
        </div>

        <div className="mb-14 grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {stations.map(({ icon: Icon, key }) => (
            <div
              key={key}
              className="relative p-6 bg-card border border-border hover:border-primary/60 transition-colors overflow-hidden flex flex-col"
            >
              <div className="absolute top-0 right-0 h-1 w-20 bg-gradient-red" />
              <Icon className="h-8 w-8 text-primary mb-4" />
              <div className="text-[11px] font-racing uppercase tracking-[0.25em] text-primary mb-1">
                {t(`about.stations.${key}.tag`)}
              </div>
              <h4 className="font-display text-xl md:text-2xl uppercase mb-3">
                {t(`about.stations.${key}.name`)}
              </h4>
              <p className="text-sm text-muted-foreground leading-relaxed mb-4 flex-1">
                {t(`about.stations.${key}.desc`)}
              </p>
              <div className="pt-3 border-t border-border font-racing text-sm uppercase tracking-wider text-foreground">
                {t(`about.stations.${key}.price`)}
              </div>
            </div>
          ))}
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {features.map(({ icon: Icon, key }, i) => (
            <div
              key={key}
              className="group relative p-6 bg-card border border-border hover:border-primary/60 transition-all duration-300 overflow-hidden speed-line"
              style={{ animationDelay: `${i * 100}ms` }}
            >
              <div className="absolute top-0 right-0 h-1 w-12 bg-gradient-red" />
              <Icon className="h-8 w-8 text-primary mb-4 group-hover:scale-110 transition-transform" />
              <h3 className="font-display text-xl uppercase mb-2">{t(`about.features.${key}.title`)}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{t(`about.features.${key}.desc`)}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default About;
