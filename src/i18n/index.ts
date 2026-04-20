import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import { he } from "./he";
import { en } from "./en";

export const SUPPORTED_LANGS = ["he", "en"] as const;
export type Lang = (typeof SUPPORTED_LANGS)[number];

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      he: { translation: he },
      en: { translation: en },
    },
    fallbackLng: "he",
    supportedLngs: SUPPORTED_LANGS as unknown as string[],
    interpolation: { escapeValue: false },
    detection: {
      order: ["localStorage", "navigator"],
      lookupLocalStorage: "drs_lang",
      caches: ["localStorage"],
    },
  });

const applyDir = (lng: string) => {
  const dir = lng === "he" ? "rtl" : "ltr";
  if (typeof document !== "undefined") {
    document.documentElement.dir = dir;
    document.documentElement.lang = lng;
  }
};

applyDir(i18n.language || "he");
i18n.on("languageChanged", applyDir);

export default i18n;
