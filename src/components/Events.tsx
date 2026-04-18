import { Briefcase, Cake, GraduationCap, Beer } from "lucide-react";
import { Button } from "@/components/ui/button";

const events = [
  {
    icon: Briefcase,
    title: "ימי גיבוש לחברות",
    desc: "אירועי חברה ומשאבי אנוש עם תחרות מסודרת, פודיום ופעילות מגבשת ומלאת אנרגיה.",
    badge: "Corporate",
  },
  {
    icon: Cake,
    title: "בר/בת מצווה ויום הולדת",
    desc: "תחרות על תואר 'הנהג של בר/בת המצווה', גמר חגיגי על מסך ענק ופודיום אמיתי.",
    badge: "Events",
  },
  {
    icon: GraduationCap,
    title: "קורס נהיגה ספורטיבית",
    desc: "יסודות נהיגה נכונה, דינמיקת רכב, נקודות בלימה והאצה — לכל מי שרוצה לשפר יכולות, גם ללא רישיון.",
    badge: "Course",
  },
  {
    icon: Beer,
    title: "החבר'ה והבירה",
    desc: "באים 3 חברים ומעלה? קבלו סשן נהיגה ב-80 ₪ במקום 100 ₪ לאדם. מסלול, פיצה ובירה.",
    badge: "Group",
  },
];

const Events = () => {
  return (
    <section id="events" className="py-20 md:py-28">
      <div className="container">
        <div className="max-w-2xl mb-14">
          <div className="text-xs font-racing uppercase tracking-[0.3em] text-primary mb-3">
            // אירועים וחבילות
          </div>
          <h2 className="font-display text-4xl md:text-5xl uppercase mb-4">
            לא רק <span className="text-gradient">סשנים</span>
          </h2>
          <p className="text-muted-foreground text-lg">
            אירוע מטורף לחברה, ליום הולדת או לחברים. אצלנו תקבלו חוויה מלאה — אדרנלין, תחרות,
            צחוקים והרבה זיכרונות.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
          {events.map(({ icon: Icon, title, desc, badge }) => (
            <div
              key={title}
              className="group relative p-6 bg-card border border-border hover:border-primary/60 transition-all overflow-hidden"
            >
              <div className="absolute top-0 right-0 h-1 w-full bg-gradient-red opacity-60 group-hover:opacity-100 transition-opacity" />
              <div className="text-[10px] font-racing tracking-[0.3em] text-primary uppercase mb-3">
                {badge}
              </div>
              <Icon className="h-8 w-8 text-primary mb-4 group-hover:scale-110 transition-transform" />
              <h3 className="font-display text-lg uppercase mb-2 leading-tight">{title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>

        <div className="bg-card border-2 border-primary/40 p-6 md:p-8 flex flex-wrap items-center justify-between gap-4 shadow-card">
          <div>
            <div className="font-display text-2xl uppercase mb-1">רוצים להפיק אירוע?</div>
            <p className="text-muted-foreground text-sm">
              דברו איתנו והזמינו את החברה, החברים או המשפחה לחוויה בלתי נשכחת.
            </p>
          </div>
          <a href="https://wa.me/972548938266" target="_blank" rel="noreferrer">
            <Button variant="racing" size="lg">
              דברו איתנו ב-WhatsApp
            </Button>
          </a>
        </div>
      </div>
    </section>
  );
};

export default Events;
