import { useTranslation } from "react-i18next";
import drsVenue1 from "@/assets/gallery/drs-venue-1.jpg";
import drsVenue2 from "@/assets/gallery/drs-venue-2.jpg";
import drsCockpitFlag from "@/assets/gallery/drs-cockpit-flag.jpg";

const Gallery = () => {
  const { t } = useTranslation();
  const images = [
    { src: drsVenue1, alt: t("gallery.alt1"), span: "md:col-span-2 md:row-span-2" },
    { src: drsCockpitFlag, alt: t("gallery.alt2"), span: "" },
    { src: drsVenue2, alt: t("gallery.alt3"), span: "md:col-span-2" },
  ];

  return (
    <section id="gallery" className="py-20 md:py-28 bg-stripe">
      <div className="container">
        <div className="flex items-end justify-between mb-10 flex-wrap gap-4">
          <div>
            <div className="text-xs font-racing uppercase tracking-[0.3em] text-primary mb-3">
              {t("gallery.badge")}
            </div>
            <h2 className="font-display text-4xl md:text-5xl uppercase">
              <span className="text-gradient">{t("gallery.title1")}</span> {t("gallery.title2")}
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
