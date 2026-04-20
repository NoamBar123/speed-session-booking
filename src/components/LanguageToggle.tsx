import { useTranslation } from "react-i18next";
import { Languages } from "lucide-react";
import { Button } from "@/components/ui/button";

const LanguageToggle = () => {
  const { i18n, t } = useTranslation();
  const current = i18n.language?.startsWith("he") ? "he" : "en";
  const next = current === "he" ? "en" : "he";

  return (
    <Button
      variant="ghostDark"
      size="sm"
      onClick={() => i18n.changeLanguage(next)}
      aria-label={t("language.switchTo")}
      className="gap-1.5 font-racing uppercase tracking-wider text-xs"
    >
      <Languages className="h-4 w-4" />
      {next === "en" ? "EN" : "עב"}
    </Button>
  );
};

export default LanguageToggle;
