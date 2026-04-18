import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import heroImg from "@/assets/hero-sim.jpg";
import drsLogoWide from "@/assets/drs-logo-wide.jpg";
import { Zap, Trophy, Clock } from "lucide-react";

const Hero = () => {
  return (
    <section className="relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0">
        <img
          src={heroImg}
          alt="מרכז הסימולטורים DRS Israel - בית יהושע"
          width={1920}
          height={1080}
          className="h-full w-full object-cover opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/70 to-background/40" />
        <div className="absolute inset-0 bg-gradient-to-l from-background/80 via-transparent to-background/40" />
      </div>

      {/* Speed streak */}
      <div className="pointer-events-none absolute top-1/2 right-0 h-px w-1/3 bg-gradient-to-l from-primary to-transparent animate-streak" />

      <div className="container relative py-20 md:py-32 lg:py-40">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 mb-6 bg-primary/10 border border-primary/30 backdrop-blur-sm">
            <span className="h-2 w-2 rounded-full bg-primary animate-pulse" />
            <span className="text-xs font-racing uppercase tracking-[0.2em] text-primary">
              Drive &amp; Ride Simulation · בית יהושע
            </span>
          </div>

          <div className="inline-block bg-white rounded-lg p-4 mb-6 animate-fade-up shadow-card">
            <img
              src={drsLogoWide}
              alt="DRS Drive & Ride Simulation"
              width={520}
              height={180}
              className="w-full max-w-xs"
            />
          </div>

          <h1 className="font-display text-4xl md:text-6xl lg:text-7xl uppercase leading-[0.9] mb-6 animate-fade-up [animation-delay:50ms]">
            מרכז <br />
            <span className="text-gradient">הסימולטורים</span>
          </h1>

          <p className="text-lg md:text-xl text-muted-foreground mb-8 max-w-xl font-racing animate-fade-up [animation-delay:100ms]">
            בואו לרכב ולנהוג במסלולים האייקוניים בעולם — F1, MotoGP, GT ו-Rally.
            הסימולטורים שאלופי העולם מתאמנים עליהם, עכשיו בישראל.
          </p>

          <div className="flex flex-wrap gap-3 animate-fade-up [animation-delay:200ms]">
            <Link to="/book">
              <Button variant="racing" size="xl">
                <Zap className="h-5 w-5" />
                הזמן סשן · ללא הרשמה
              </Button>
            </Link>
            <a href="#about">
              <Button variant="racing-outline" size="xl">
                למידע נוסף
              </Button>
            </a>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-4 md:gap-8 mt-14 max-w-2xl animate-fade-up [animation-delay:300ms]">
            {[
              { icon: Trophy, num: "4.9", label: "דירוג גוגל" },
              { icon: Clock, num: "30", label: "דקות בסשן" },
              { icon: Zap, num: "100₪", label: "לסשן" },
            ].map(({ icon: Icon, num, label }) => (
              <div
                key={label}
                className="border-r-2 border-primary/40 pr-4 first:border-r-0 first:pr-0 md:border-r-2"
              >
                <Icon className="h-5 w-5 text-primary mb-2" />
                <div className="font-display text-2xl md:text-4xl">{num}</div>
                <div className="text-xs font-racing uppercase tracking-wider text-muted-foreground">
                  {label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
