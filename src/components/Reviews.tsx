import { useTranslation } from "react-i18next";
import { Star, Quote } from "lucide-react";

const reviews = [
  {
    name: { he: "נילי", en: "Nili" },
    text: {
      he: "מקום מדהים! סימולציה מהטובות וברמה האיכותית שיש להציע, עם מגוון פינות מעניינות, עמדות משחק והתנסות, במחירים מתחשבים. שירותיות ואמפתיה ברמה גבוהה — באתי עם נער מתבגר לאחר ניתוח ברך וההנגשה והסיוע היו מכל הלב.",
      en: "Amazing place! One of the best simulation experiences out there, with great variety, gaming stations, and fair prices. Top service and empathy — I came with a teenager recovering from knee surgery and the accessibility and help were wholehearted.",
    },
  },
  {
    name: { he: "Israel", en: "Israel" },
    text: {
      he: "חגגנו יום הולדת ב-DRS ויצאנו פשוט מוקסמים. מהרגע הראשון ועד אחרון האורחים — אבי, גלית, טל והצוות פשוט עטפו אותנו. נדיר לפגוש אנשים כל כך נחמדים, סבלניים וקשובים.",
      en: "We celebrated a birthday at DRS and left absolutely thrilled. From the first moment to the last guest — Avi, Galit, Tal and the team took perfect care of us. Rare to meet such kind, patient and attentive people.",
    },
  },
  {
    name: { he: "ישי", en: "Yishai" },
    text: {
      he: "הגעתי למקום מספר פעמים וכל פעם חוויה נהדרת. סימולטורים ברמה גבוהה מאוד, צוות המקום תמיד דואג ומקפיד שהחוויה תהיה מושלמת. רצינו מסלול מסוים והם לא עצרו עד שהורידו אותו.",
      en: "I've been here several times and it's a great experience every time. Top-tier simulators, the staff always make sure the experience is perfect. We wanted a specific track and they didn't stop until they got it for us.",
    },
  },
  {
    name: { he: "ישראל", en: "Israel" },
    text: {
      he: "אין אנשים כאלו בעולם! הגענו עם קבוצה של 58 בחורים — איזה שירות מדהים! אין מילים להודות.",
      en: "No people like them in the world! We came with a group of 58 — incredible service! No words to thank them.",
    },
  },
  {
    name: { he: "Shlomi", en: "Shlomi" },
    text: {
      he: "ציוד מקצועי, מרגיש שאתה במכונית מירוץ. ומה שיותר טוב — אפשר להיות עד שישה במקביל כך שאתם מתחרים אחד בשני.",
      en: "Pro gear — feels like you're in a real race car. Even better — up to six can race at the same time so you compete with each other.",
    },
  },
  {
    name: { he: "רועי", en: "Roi" },
    text: {
      he: "רמה גבוהה מאוד של ציוד במקום, אחלה יחס ושירות של הצוות. ממש כאילו זה העסק שלהם. שאפו!",
      en: "Very high-quality equipment, great attitude and service from the staff. As if it were their own business. Respect!",
    },
  },
];

const Reviews = () => {
  const { t, i18n } = useTranslation();
  const lang = i18n.language?.startsWith("he") ? "he" : "en";

  return (
    <section id="reviews" className="py-20 md:py-28">
      <div className="container">
        <div className="text-center mb-14">
          <div className="text-xs font-racing uppercase tracking-[0.3em] text-primary mb-3">
            {t("reviews.badge")}
          </div>
          <h2 className="font-display text-4xl md:text-5xl uppercase mb-4">
            <span className="text-gradient">{t("reviews.title1")}</span> {t("reviews.title2")}
          </h2>
          <div className="flex justify-center gap-1">
            {[...Array(5)].map((_, i) => (
              <Star key={i} className="h-5 w-5 fill-accent text-accent" />
            ))}
          </div>
          <p className="text-muted-foreground mt-2 text-sm">{t("reviews.based")}</p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {reviews.map((r, i) => (
            <div
              key={i}
              className="relative p-6 bg-card border border-border hover:border-primary/40 transition-all"
            >
              <Quote className="absolute top-4 left-4 h-8 w-8 text-primary/20" />
              <div className="flex gap-0.5 mb-4">
                {[...Array(5)].map((_, j) => (
                  <Star key={j} className="h-4 w-4 fill-accent text-accent" />
                ))}
              </div>
              <p className="text-foreground/90 mb-4 leading-relaxed">"{r.text[lang]}"</p>
              <div className="font-racing font-semibold uppercase tracking-wider text-sm text-primary">
                {r.name[lang]}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Reviews;
