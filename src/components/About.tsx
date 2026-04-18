import { Gauge, Trophy, Users, Shield, Flag, Bike } from "lucide-react";

const features = [
  {
    icon: Trophy,
    title: "שיפור יכולת",
    desc: "שפרו את היכולות כנהגים במגוון רכבים, התחרו נגד חברים והשתתפו באליפות הארצית שלנו.",
  },
  {
    icon: Flag,
    title: "חוויה בלתי נשכחת",
    desc: "חווית הנהיגה בסימולטורים של DRS חסרת תקדים — אותם סימולטורים שהאלופים בעולם מתאמנים עליהם.",
  },
  {
    icon: Shield,
    title: "ביטחון מלא",
    desc: "התאמנו במסלולים המוכרים בארץ ובעולם בסיכון אפסי — הן לגוף שלכם והן לרכב או האופנוע.",
  },
  {
    icon: Bike,
    title: "רכב ואופנוע",
    desc: "סימולטורי F1, GT ו-MotoGP מקצועיים. בחרו לכם את החוויה — מהגה הפורמולה ועד כידון האופנוע.",
  },
  {
    icon: Gauge,
    title: "ציוד ברמה עולמית",
    desc: "Direct Drive, מסכי טריפל קעורים, פדלים בלאקים מתחושה אמיתית ותנועת מושב ריאליסטית.",
  },
  {
    icon: Users,
    title: "אירועים וחברים",
    desc: "ימי גיבוש, ימי הולדת, בר/בת מצווה ומסיבות רווקים — הפיקו אצלנו אירוע שיזכרו עוד הרבה זמן.",
  },
];

const About = () => {
  return (
    <section id="about" className="py-20 md:py-28 relative">
      <div className="container">
        <div className="max-w-3xl mb-14">
          <div className="text-xs font-racing uppercase tracking-[0.3em] text-primary mb-3">
            // ברוכים הבאים ל-DRS
          </div>
          <h2 className="font-display text-4xl md:text-5xl uppercase mb-4">
            לא משחק. <span className="text-gradient">חוויה אמיתית.</span>
          </h2>
          <div className="space-y-3 text-muted-foreground text-lg leading-relaxed">
            <p>תמיד רציתם לדעת איך מרגיש נהג פורמולה או רוכב MotoGP?</p>
            <p>נהגים או רוכבים תחרותיים שמחפשים לחדד את הכישורים? מחפשים ערב חוויתי עם חברים או משפחה?</p>
            <p className="text-foreground">
              אצלנו תוכלו לנהוג ולרכב על מגוון רחב של מכוניות ואופנועים בסימולטורים המתקדמים ביותר בעולם —
              המדמים את חווית הנהיגה כל כך מדויק, שאלופי עולם משתמשים בהם לאימונים בתקופת הפגרה.
            </p>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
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
