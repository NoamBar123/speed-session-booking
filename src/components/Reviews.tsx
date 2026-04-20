import { Star, Quote } from "lucide-react";

const reviews = [
  {
    name: "נילי קלינמן",
    text: "מקום מדהים! סימולציה מהטובות וברמה האיכותית שיש להציע, עם מגוון פינות מעניינות, עמדות משחק והתנסות, במחירים מתחשבים. שירותיות ואמפתיה ברמה גבוהה — באתי עם נער מתבגר לאחר ניתוח ברך וההנגשה והסיוע היו מכל הלב.",
    rating: 5,
  },
  {
    name: "Israel Srolik",
    text: "חגגנו יום הולדת ב-DRS ויצאנו פשוט מוקסמים. מהרגע הראשון ועד אחרון האורחים — אבי, גלית, טל והצוות פשוט עטפו אותנו. נדיר לפגוש אנשים כל כך נחמדים, סבלניים וקשובים.",
    rating: 5,
  },
  {
    name: "ישי אלבכרי",
    text: "הגעתי למקום מספר פעמים וכל פעם חוויה נהדרת. סימולטורים ברמה גבוהה מאוד, צוות המקום תמיד דואג ומקפיד שהחוויה תהיה מושלמת. רצינו מסלול מסוים והם לא עצרו עד שהורידו אותו.",
    rating: 5,
  },
  {
    name: "ישראל כלף",
    text: "אין אנשים כאלו בעולם! הגענו עם קבוצה של 58 בחורים — איזה שירות מדהים! אין מילים להודות.",
    rating: 5,
  },
  {
    name: "Shlomi Agiv",
    text: "ציוד מקצועי, מרגיש שאתה במכונית מירוץ. ומה שיותר טוב — אפשר להיות עד שישה במקביל כך שאתם מתחרים אחד בשני.",
    rating: 5,
  },
  {
    name: "רועי בן אור",
    text: "רמה גבוהה מאוד של ציוד במקום, אחלה יחס ושירות של הצוות. ממש כאילו זה העסק שלהם. שאפו!",
    rating: 5,
  },
];

const Reviews = () => {
  return (
    <section id="reviews" className="py-20 md:py-28">
      <div className="container">
        <div className="text-center mb-14">
          <div className="text-xs font-racing uppercase tracking-[0.3em] text-primary mb-3">
            // מה אומרים עלינו
          </div>
          <h2 className="font-display text-4xl md:text-5xl uppercase mb-4">
            <span className="text-gradient">4.9</span> מ-5 כוכבים
          </h2>
          <div className="flex justify-center gap-1">
            {[...Array(5)].map((_, i) => (
              <Star key={i} className="h-5 w-5 fill-accent text-accent" />
            ))}
          </div>
          <p className="text-muted-foreground mt-2 text-sm">בהתבסס על 35+ ביקורות אמיתיות בגוגל</p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {reviews.map((r, i) => (
            <div
              key={i}
              className="relative p-6 bg-card border border-border hover:border-primary/40 transition-all"
            >
              <Quote className="absolute top-4 left-4 h-8 w-8 text-primary/20" />
              <div className="flex gap-0.5 mb-4">
                {[...Array(r.rating)].map((_, j) => (
                  <Star key={j} className="h-4 w-4 fill-accent text-accent" />
                ))}
              </div>
              <p className="text-foreground/90 mb-4 leading-relaxed">"{r.text}"</p>
              <div className="font-racing font-semibold uppercase tracking-wider text-sm text-primary">
                {r.name}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Reviews;
