import drs1 from "@/assets/gallery/drs-1.webp";
import drs2 from "@/assets/gallery/drs-2.webp";
import drs3 from "@/assets/gallery/drs-3.webp";
import drs4 from "@/assets/gallery/drs-4.webp";
import drs5 from "@/assets/gallery/drs-5.webp";
import drsHero from "@/assets/gallery/drs-hero.jpg";
import drsVenue1 from "@/assets/gallery/drs-venue-1.jpg";
import drsVenue2 from "@/assets/gallery/drs-venue-2.jpg";
import drsCockpitFlag from "@/assets/gallery/drs-cockpit-flag.jpg";

const Gallery = () => {
  const images = [
    { src: drsVenue1, alt: "מבט-על על מתחם DRS עם סימולטורים ואזור ישיבה", span: "md:col-span-2 md:row-span-2" },
    { src: drsHero, alt: "קוקפיט סימולטור F1 במתחם DRS", span: "" },
    { src: drsCockpitFlag, alt: "הגה סימולטור F1 עם דגל ישראל ברקע", span: "" },
    { src: drsVenue2, alt: "מתחם DRS - סימולטורים ומסלול אדום-לבן", span: "md:col-span-2" },
    { src: drs3, alt: "סשן נהיגה במתחם DRS", span: "" },
    { src: drs2, alt: "סשן F1 vs GT במתחם DRS", span: "" },
    { src: drs5, alt: "פגישות חברים ונהיגה ב-DRS", span: "md:col-span-2" },
    { src: drs4, alt: "חבילה ל-3 חברים ומעלה", span: "" },
    { src: drs1, alt: "ימי גיבוש ואירועים ב-DRS", span: "" },
  ];

  return (
    <section id="gallery" className="py-20 md:py-28 bg-stripe">
      <div className="container">
        <div className="flex items-end justify-between mb-10 flex-wrap gap-4">
          <div>
            <div className="text-xs font-racing uppercase tracking-[0.3em] text-primary mb-3">
              // הגלריה
            </div>
            <h2 className="font-display text-4xl md:text-5xl uppercase">
              <span className="text-gradient">המתחם</span> שלנו
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 auto-rows-[180px] md:auto-rows-[220px] gap-3">
          {images.map((img, i) => (
            <div
              key={i}
              className={`group relative overflow-hidden border border-border ${img.span}`}
            >
              <img
                src={img.src}
                alt={img.alt}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-background/80 via-transparent to-transparent opacity-60 group-hover:opacity-30 transition-opacity" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Gallery;
