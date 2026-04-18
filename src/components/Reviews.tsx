import { Star, Quote } from "lucide-react";

const reviews = [
  {
    name: "אורן ש.",
    text: "חוויה ברמה אחרת. הסימולטורים מקצועיים ברמה שלא דמיינתי, וההרגשה על המסלול אמיתית לחלוטין. ממליץ בחום!",
    rating: 5,
  },
  {
    name: "מיכל ק.",
    text: "חגגנו אצלם יום הולדת לחבר וכולם יצאו עם חיוך עד הבוקר שאחרי. הצוות סופר מקצועי ומסביר לכל אחד.",
    rating: 5,
  },
  {
    name: "דן ר.",
    text: "אני נוהג סים-ריסר 4 שנים, וזה הציוד הכי טוב שיצא לי לנסות בארץ. Direct Drive אמיתי, מסכים קעורים — חוויה אמיתית.",
    rating: 5,
  },
  {
    name: "שירה ל.",
    text: "באנו עם החבר'ה בחמישי בערב — מסלול, פיצה ובירה. אווירה מטורפת, נחזור בקרוב!",
    rating: 5,
  },
  {
    name: "יואב מ.",
    text: "ניסיתי גם את הסימולטור של ה-MotoGP — תחושה אמיתית של אופנוע, אדרנלין רציני. שווה כל שקל.",
    rating: 5,
  },
  {
    name: "תמר ע.",
    text: "עשינו יום גיבוש לעובדים, ההפקה הייתה מושלמת מא׳ ועד ת׳. תחרות, פודיום והרבה צחוקים.",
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
          <p className="text-muted-foreground mt-2 text-sm">בהתבסס על 35+ ביקורות בגוגל</p>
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
