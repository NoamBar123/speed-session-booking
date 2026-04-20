import { Gauge, Trophy, Users, Shield, Flag, Bike, Plane, Zap } from "lucide-react";

const stations = [
  {
    icon: Flag,
    name: "עמדת F1",
    tag: "Formula 1 · Assetto Corsa",
    desc: "קוקפיט פורמולה עם הגה Direct Drive, מסכי טריפל קעורים ופדלים מקצועיים. תחושת נהיגה זהה לרכב מירוץ אמיתי במסלולי GRAND PRIX מכל העולם.",
    price: "100₪ ל-30 דקות",
  },
  {
    icon: Gauge,
    name: "עמדת GT",
    tag: "Sports / Touring · Assetto Corsa",
    desc: "סימולטורי GT עם מושב ספורט, הגה מתקדם ופדלים בלאקים. מתאים לכל רמה — מתחרויות חברים ועד אימון של נהגים מקצועיים.",
    price: "100₪ ל-30 דקות",
  },
  {
    icon: Bike,
    name: "סימולטור MotoGP",
    tag: "Mototrainer · אופנוע אמיתי",
    desc: "מהמתקדמים בעולם — מתבצע על אופנוע אמיתי שמגיע עד 60° השכבה. חוויה אותנטית של רוכב MotoGP, ללא סיכון של מסלול אמיתי.",
    price: "מחיר מיוחד",
  },
  {
    icon: Plane,
    name: "סימולטור טיסה",
    tag: "DCS · על בסיס עמדת GT",
    desc: "2 עמדות טיסה הרצות על תוכנת DCS — סימולטור הטיסה המקצועי בעולם. העמדות מתלבשות על עמדות ה-GT שלנו, כך שתפיסת עמדה תפנה אחת מעמדות ה-GT.",
    price: "200₪ לשעה",
  },
  {
    icon: Zap,
    name: "עמדת ווילי",
    tag: "סוסון חשמלי · אדרנלין",
    desc: "עמדה ייחודית עם סוסון חשמלי שמדמה תחושת ווילי אמיתית. אטרקציה מטורפת לאירועים ולכל מי שמחפש חוויה מסוג שונה.",
    price: "מחיר מיוחד",
  },
];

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

        <div className="mb-14 grid lg:grid-cols-2 gap-6">
          <div className="relative p-8 bg-card border border-border overflow-hidden">
            <div className="absolute top-0 right-0 h-1 w-20 bg-gradient-red" />
            <Flag className="h-9 w-9 text-primary mb-4" />
            <div className="text-xs font-racing uppercase tracking-[0.3em] text-primary mb-2">
              הסימולטורים שלנו · Restech & Mototrainer
            </div>
            <h3 className="font-display text-2xl md:text-3xl uppercase mb-3">סימולטור הנהיגה</h3>
            <p className="text-muted-foreground leading-relaxed mb-3">
              במרכז המוטורי שלנו קיימים שני אולמות סימולטורים — אחד לרכיבה והשני לנהיגה.
              בשניהם תוכלו להתנסות במבחר מסלולי <span className="text-foreground font-semibold">GRAND PRIX</span> מכל העולם.
            </p>
            <p className="text-muted-foreground leading-relaxed">
              סימולטור הנהיגה מבוסס על תוכנת <span className="text-foreground font-semibold">Assetto Corsa</span>,
              עם הגה Direct Drive המדמה תחושת נהיגה מציאותית, דוושות ברמה גבוהה ואופציה לפלטפורמה דינאמית.
            </p>
          </div>

          <div className="relative p-8 bg-card border border-border overflow-hidden">
            <div className="absolute top-0 right-0 h-1 w-20 bg-gradient-red" />
            <Bike className="h-9 w-9 text-primary mb-4" />
            <div className="text-xs font-racing uppercase tracking-[0.3em] text-primary mb-2">
              MotoGP Experience
            </div>
            <h3 className="font-display text-2xl md:text-3xl uppercase mb-3">סימולטור הרכיבה</h3>
            <p className="text-muted-foreground leading-relaxed">
              סימולטור הרכיבה שלנו הוא מהמתקדמים בעולם — מתבצע על אופנוע אמיתי
              ומגיע לזווית של עד <span className="text-foreground font-semibold">60 מעלות בהשכבות</span>.
              חוויה אמיתית של רוכב MotoGP, ללא הסיכון שבמסלול אמיתי.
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
