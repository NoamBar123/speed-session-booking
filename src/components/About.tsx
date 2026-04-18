import { Gauge, Wrench, Users, Shield } from "lucide-react";

const features = [
  {
    icon: Gauge,
    title: "ציוד מקצועי",
    desc: "Direct Drive הגאים, רגליים בלאקים מתחושה אמיתית, מסכי טריפל קעורים 49''.",
  },
  {
    icon: Wrench,
    title: "מגוון משחקים",
    desc: "iRacing, Assetto Corsa, F1, Rally — כל מסלול וכל רכב בעולם הסימים.",
  },
  {
    icon: Users,
    title: "לכל הרמות",
    desc: "מתחילים שמסקרנים אותם וגם נהגים מנוסים שמתאמנים בין מירוצים.",
  },
  {
    icon: Shield,
    title: "מדריכים זמינים",
    desc: "צוות מקצועי שיעזור לכם לכוונן את הרכב וללמד טכניקות נהיגה.",
  },
];

const About = () => {
  return (
    <section id="about" className="py-20 md:py-28 relative">
      <div className="container">
        <div className="max-w-2xl mb-14">
          <div className="text-xs font-racing uppercase tracking-[0.3em] text-primary mb-3">
            // למה אנחנו
          </div>
          <h2 className="font-display text-4xl md:text-5xl uppercase mb-4">
            לא משחק. <span className="text-gradient">חוויה.</span>
          </h2>
          <p className="text-muted-foreground text-lg">
            DRS Israel הוא מתחם הסימולציה המתקדם ביותר בישראל. אצלנו מתאמנים נהגי מירוץ אמיתיים
            לצד מי שתמיד חלם להרגיש F1.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {features.map(({ icon: Icon, title, desc }, i) => (
            <div
              key={title}
              className="group relative p-6 bg-card border border-border hover:border-primary/60 transition-all duration-300 overflow-hidden speed-line"
              style={{ animationDelay: `${i * 100}ms` }}
            >
              <div className="absolute top-0 right-0 h-1 w-12 bg-gradient-red" />
              <Icon className="h-8 w-8 text-primary mb-4 group-hover:scale-110 transition-transform" />
              <h3 className="font-display text-xl uppercase mb-2">{title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default About;
