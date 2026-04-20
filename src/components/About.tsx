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
    name: "עמדת Wheelie",
    tag: "סורון חשמלי · אדרנלין",
    desc: "עמדה ייחודית עם סורון חשמלי שמדמה תחושת ווילי אמיתית — כל הריגוש של הרמת גלגל קדמי בסביבה בטוחה לחלוטין. אטרקציה מטורפת לאירועים ולמחפשי חוויה מסוג שונה.",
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

        <div className="mb-10">
          <div className="text-xs font-racing uppercase tracking-[0.3em] text-primary mb-3">
            // העמדות שלנו · Restech, Mototrainer & DCS
          </div>
          <h3 className="font-display text-3xl md:text-4xl uppercase mb-3">
            5 עמדות, <span className="text-gradient">חוויה אחת</span>
          </h3>
          <p className="text-muted-foreground leading-relaxed max-w-2xl">
            במתחם שלנו שני אולמות סימולטורים — אחד לרכיבה והשני לנהיגה — עם מבחר
            עמדות לכל סוג חוויה. כל העמדות זמינות להזמנה אונליין.
          </p>
        </div>

        <div className="mb-14 grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {stations.map(({ icon: Icon, name, tag, desc, price }) => (
            <div
              key={name}
              className="relative p-6 bg-card border border-border hover:border-primary/60 transition-colors overflow-hidden flex flex-col"
            >
              <div className="absolute top-0 right-0 h-1 w-20 bg-gradient-red" />
              <Icon className="h-8 w-8 text-primary mb-4" />
              <div className="text-[11px] font-racing uppercase tracking-[0.25em] text-primary mb-1">
                {tag}
              </div>
              <h4 className="font-display text-xl md:text-2xl uppercase mb-3">
                {name}
              </h4>
              <p className="text-sm text-muted-foreground leading-relaxed mb-4 flex-1">
                {desc}
              </p>
              <div className="pt-3 border-t border-border font-racing text-sm uppercase tracking-wider text-foreground">
                {price}
              </div>
            </div>
          ))}
        </div>

        <div className="mb-14 p-5 bg-card/50 border-r-4 border-primary text-sm text-muted-foreground leading-relaxed">
          <span className="text-foreground font-semibold">לתשומת לבכם:</span>{" "}
          עמדות הטיסה (DCS) רצות פיזית על עמדות ה-GT — לכן הזמנת עמדת טיסה תפוס
          אחת מעמדות ה-GT הזמינות באותו זמן.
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
