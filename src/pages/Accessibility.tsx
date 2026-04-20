import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Phone, Mail } from "lucide-react";

const Accessibility = () => {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 py-16 md:py-24">
        <article className="container max-w-3xl">
          <div className="text-xs font-racing uppercase tracking-[0.3em] text-primary mb-3">
            // נגישות
          </div>
          <h1 className="font-display text-4xl md:text-5xl uppercase mb-2">
            הצהרת <span className="text-gradient">נגישות</span>
          </h1>
          <p className="text-sm text-muted-foreground mb-10 font-racing uppercase tracking-widest">
            DRS Israel — Accessibility Statement
          </p>

          <section className="space-y-5 text-foreground/90 leading-relaxed">
            <p>
              עשינו כל שביכולתנו כדי להנגיש את אתר DRS לקהל רחב ככל האפשר, כך
              שאנשים מכל קשת המוגבלויות יוכלו להשתמש בו. אנחנו שואפים לעמוד ככל
              הניתן בדרישות החוק המקומי ובהנחיות נציבות שוויון הזכויות לאנשים עם
              מוגבלות בכל הקשור להנגשת אתרים, ומקווים שבזכות זה האתר שלנו יהיה
              ידידותי לכלל המשתמשים.
            </p>
            <p>
              לצערנו, לא התאפשר לנו להנגיש את כל האזורים והחלקים של DRS Israel.
              יחד עם זאת, אנחנו כל הזמן משתפרים בנושא ומחפשים פתרונות חדשים
              שיאפשרו לנו להנגיש חלקים נוספים באותה רמה. לאור אופיו הדינמי של
              האתר, יכולות להיות תקלות קטנות מדי פעם כשאנו מעדכנים אותו.
            </p>
          </section>

          <section className="mt-12">
            <h2 className="font-display text-2xl md:text-3xl uppercase mb-4">
              אחראי/ת נגישות
            </h2>
            <p className="text-foreground/90 leading-relaxed mb-4">
              אם יש לכם שאלות, הערות או הצעות הקשורות להנגשת האתר, ניתן לפנות אל
              אחראי/ת הנגישות שלנו:
            </p>
            <ul className="space-y-3">
              <li className="flex items-center gap-3">
                <Phone className="h-5 w-5 text-primary" />
                <a href="tel:0548938266" className="hover:text-primary">
                  054-893-8266
                </a>
              </li>
              <li className="flex items-center gap-3">
                <Mail className="h-5 w-5 text-primary" />
                <a
                  href="mailto:contact@drs-israel.com"
                  className="hover:text-primary"
                >
                  contact@drs-israel.com
                </a>
              </li>
            </ul>
            <p className="text-sm text-muted-foreground mt-4">
              בזכות המשוב שלכם נוכל להשתפר. אנו משתדלים להגיב לפניות תוך 5 ימי
              עסקים.
            </p>
          </section>

          <section className="mt-12">
            <h2 className="font-display text-2xl md:text-3xl uppercase mb-4">
              רמת התאמה
            </h2>
            <p className="text-foreground/90 leading-relaxed">
              הנחיות הנגישות לתוכן באינטרנט (WCAG) מגדירות דרישות למעצבים
              ולמפתחים לשיפור הנגישות לאנשים עם מוגבלויות. הן מגדירות שלוש רמות
              התאמה: A, AA ו-AAA. אתר DRS Israel שואף להתאמה לרמה{" "}
              <span className="text-foreground font-semibold">WCAG 2.1 AA</span>.
            </p>
          </section>

          <section className="mt-12">
            <h2 className="font-display text-2xl md:text-3xl uppercase mb-4">
              אמצעים לתמיכה בנגישות
            </h2>
            <ul className="list-disc pr-5 space-y-2 text-foreground/90 leading-relaxed">
              <li>מינוי אחראי נגישות בארגון.</li>
              <li>הדרכות נגישות שוטפות לצוות.</li>
              <li>הגדרת יעדי נגישות ברורים ואחריות מוגדרת.</li>
              <li>הערכה עצמית שוטפת של רמת הנגישות באתר.</li>
            </ul>
          </section>

          <section className="mt-12 border-t border-border pt-8">
            <h2 className="font-display text-2xl md:text-3xl uppercase mb-4">
              English Summary
            </h2>
            <div className="space-y-3 text-foreground/90 leading-relaxed text-sm">
              <p>
                DRS Israel is committed to ensuring digital accessibility for
                people with disabilities. We are continually improving the user
                experience for everyone and applying the relevant accessibility
                standards.
              </p>
              <p>
                <strong>Conformance status:</strong> DRS Israel aims to be
                conformant with WCAG 2.1 level AA.
              </p>
              <p>
                <strong>Feedback:</strong> We welcome your feedback on the
                accessibility of DRS Israel.
                <br />
                Phone: +972-54-893-8266
                <br />
                Email: contact@drs-israel.com
              </p>
              <p>
                <strong>Assessment approach:</strong> Self-evaluation. This
                statement was created on 17 December 2023.
              </p>
            </div>
          </section>
        </article>
      </main>
      <Footer />
    </div>
  );
};

export default Accessibility;
