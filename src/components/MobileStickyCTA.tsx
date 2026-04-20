import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Zap } from "lucide-react";

const MobileStickyCTA = () => {
  const loc = useLocation();
  const { t } = useTranslation();
  if (loc.pathname.startsWith("/book") || loc.pathname.startsWith("/cart")) {
    return null;
  }

  return (
    <div className="md:hidden fixed bottom-0 inset-x-0 z-40 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 bg-gradient-to-t from-background via-background/95 to-background/0 pointer-events-none">
      <Link to="/book" className="block pointer-events-auto">
        <Button variant="racing" size="xl" className="w-full shadow-[0_8px_32px_-4px_hsl(var(--primary)/0.6)]">
          <Zap className="h-5 w-5" />
          {t("mobileCta.book")}
        </Button>
      </Link>
    </div>
  );
};

export default MobileStickyCTA;
