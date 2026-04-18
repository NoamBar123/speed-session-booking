import { Star, Quote } from "lucide-react";

const reviews = [
  {
    name: "יוסי ב.",
    text: "חוויה מטורפת! המסכים והפידבק של ההגה הופכים את זה לאמיתי לגמרי. חוזר בקרוב.",
    rating: 5,
  },
  {
    name: "דנה ל.",
    text: "הצוות מקצועי ומדריך מצוין. הביא את החברים ליום הולדת — כולם יצאו מאושרים.",
    rating: 5,
  },
  {
    name: "רן ע.",
    text: "המקום הכי טוב בארץ לסימולטור נהיגה. ציוד ברמה אירופאית. ממליץ בחום.",
    rating: 5,
  },
];

const Reviews = () => {
  return (
    <section id="reviews" className="py-20 md:py-28">
      <div className="container">
        <div className="text-center mb-14">
          <div className="text-xs font-racing uppercase tracking-[0.3em] text-primary mb-3">
            // ביקורות
          </div>
          <h2 className="font-display text-4xl md:text-5xl uppercase mb-4">
            <span className="text-gradient">4.9</span> מ-5 כוכבים
          </h2>
          <div className="flex justify-center gap-1">
            {[...Array(5)].map((_, i) => (
              <Star key={i} className="h-5 w-5 fill-accent text-accent" />
            ))}
          </div>
          <p className="text-muted-foreground mt-2 text-sm">בהתבסס על 35 ביקורות בגוגל</p>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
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
