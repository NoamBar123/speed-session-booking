import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Mail, Loader2, Check } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const NewsletterSignup = () => {
  const { t } = useTranslation();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const schema = z.object({
    email: z.string().trim().email(t("newsletter.invalidEmail")).max(255),
    name: z.string().trim().max(100).optional(),
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse({ email, name: name || undefined });
    if (!parsed.success) {
      toast.error(parsed.error.errors[0]?.message || t("newsletter.error"));
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("newsletter-subscribe", {
        body: { email: parsed.data.email, full_name: parsed.data.name },
      });
      if (error || data?.error) {
        toast.error(data?.error || t("newsletter.error"));
        return;
      }
      setDone(true);
      toast.success(t("newsletter.success"));
      setEmail("");
      setName("");
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <div className="bg-card border-2 border-accent p-6 md:p-8 text-center">
        <div className="h-12 w-12 grid place-items-center bg-accent/10 border border-accent mx-auto mb-3">
          <Check className="h-6 w-6 text-accent" />
        </div>
        <h3 className="font-display text-2xl uppercase mb-2">{t("newsletter.welcomeTitle")}</h3>
        <p className="text-sm text-muted-foreground">{t("newsletter.welcomeDesc")}</p>
      </div>
    );
  }

  return (
    <div className="bg-card border-2 border-primary p-6 md:p-8 shadow-red">
      <div className="flex items-center gap-3 mb-4">
        <div className="h-10 w-10 grid place-items-center bg-gradient-red shrink-0">
          <Mail className="h-5 w-5 text-primary-foreground" />
        </div>
        <div>
          <div className="text-[10px] font-racing uppercase tracking-[0.3em] text-primary">
            {t("newsletter.badge")}
          </div>
          <h3 className="font-display text-2xl uppercase">{t("newsletter.title")}</h3>
        </div>
      </div>
      <p className="text-sm text-muted-foreground mb-4 leading-relaxed">{t("newsletter.desc")}</p>

      <form onSubmit={submit} className="space-y-3">
        <Input
          type="text"
          placeholder={t("newsletter.namePlaceholder")}
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={100}
        />
        <Input
          type="email"
          placeholder={t("newsletter.emailPlaceholder")}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          maxLength={255}
          required
        />
        <Button type="submit" variant="racing" size="lg" className="w-full" disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
          {t("newsletter.submit")}
        </Button>
        <p className="text-[10px] text-muted-foreground text-center font-racing uppercase tracking-wider">
          {t("newsletter.nospam")}
        </p>
      </form>
    </div>
  );
};

export default NewsletterSignup;
