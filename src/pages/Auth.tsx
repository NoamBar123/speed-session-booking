import { useState, useEffect } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { Loader2, Flag, Mail, ArrowRight, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

const Auth = () => {
  const { t, i18n } = useTranslation();
  const isRtl = i18n.language?.startsWith("he");
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [loading, setLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [subscribeNewsletter, setSubscribeNewsletter] = useState(true);
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const redirect = params.get("redirect") || "/account";

  const signupSchema = z.object({
    full_name: z.string().trim().min(2, t("auth.nameShort")).max(100),
    phone: z.string().trim().min(9, t("auth.phoneInvalid")).max(20),
    email: z.string().trim().email(t("auth.emailInvalid")).max(255),
    password: z.string().min(6, t("auth.passwordShort")).max(72),
  });

  const loginSchema = z.object({
    email: z.string().trim().email(t("auth.emailInvalid")),
    password: z.string().min(6, t("auth.passwordShort")),
  });

  useEffect(() => {
    if (user) navigate(redirect, { replace: true });
  }, [user, navigate, redirect]);

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setLoading(true);
    try {
      if (mode === "signup") {
        const data = signupSchema.parse({
          full_name: fd.get("full_name"),
          phone: fd.get("phone"),
          email: fd.get("email"),
          password: fd.get("password"),
        });
        const { error } = await supabase.auth.signUp({
          email: data.email,
          password: data.password,
          options: {
            emailRedirectTo: `${window.location.origin}/`,
            data: { full_name: data.full_name, phone: data.phone },
          },
        });
        if (error) throw error;

        if (subscribeNewsletter) {
          supabase.functions
            .invoke("newsletter-subscribe", {
              body: { email: data.email, full_name: data.full_name, source: "signup" },
            })
            .catch((err) => console.warn("[newsletter-subscribe]", err));
        }

        toast.success(t("auth.signupSuccess"));
      } else {
        const data = loginSchema.parse({
          email: fd.get("email"),
          password: fd.get("password"),
        });
        localStorage.setItem("drs-remember-me", rememberMe ? "true" : "false");
        if (rememberMe) {
          sessionStorage.removeItem("drs-session-active");
        } else {
          sessionStorage.setItem("drs-session-active", "true");
        }
        const { error } = await supabase.auth.signInWithPassword({
          email: data.email,
          password: data.password,
        });
        if (error) throw error;
        toast.success(t("auth.loginSuccess"));
      }
    } catch (err: any) {
      const msg = err?.errors?.[0]?.message || err?.message || t("auth.error");
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const BackIcon = isRtl ? ArrowRight : ArrowLeft;

  return (
    <div className="min-h-screen grid place-items-center p-4 bg-stripe">
      <div className="w-full max-w-md">
        <Button variant="ghostDark" size="sm" onClick={() => navigate(-1)} className="mb-4">
          <BackIcon className="h-4 w-4" />
          {t("common.back")}
        </Button>
        <Link to="/" className="flex items-center justify-center gap-2 mb-6">
          <div className="h-10 w-10 grid place-items-center bg-gradient-red rounded-sm shadow-red">
            <Flag className="h-5 w-5 text-primary-foreground" />
          </div>
          <div className="font-display text-xl uppercase tracking-wider">DRS Israel</div>
        </Link>

        <div className="bg-card border-2 border-border p-6 md:p-8 shadow-card">
          <div className="grid grid-cols-2 gap-2 mb-6 p-1 bg-secondary border border-border">
            <button
              type="button"
              onClick={() => setMode("login")}
              className={`py-2 font-racing uppercase tracking-wider text-sm transition-all ${
                mode === "login" ? "bg-gradient-red text-primary-foreground" : "text-muted-foreground"
              }`}
            >
              {t("auth.login")}
            </button>
            <button
              type="button"
              onClick={() => setMode("signup")}
              className={`py-2 font-racing uppercase tracking-wider text-sm transition-all ${
                mode === "signup" ? "bg-gradient-red text-primary-foreground" : "text-muted-foreground"
              }`}
            >
              {t("auth.signup")}
            </button>
          </div>

          <form onSubmit={onSubmit} className="space-y-4">
            {mode === "signup" && (
              <>
                <div>
                  <Label htmlFor="full_name">{t("auth.fullName")}</Label>
                  <Input id="full_name" name="full_name" required maxLength={100} />
                </div>
                <div>
                  <Label htmlFor="phone">{t("auth.phone")}</Label>
                  <Input id="phone" name="phone" type="tel" required maxLength={20} />
                </div>
              </>
            )}
            <div>
              <Label htmlFor="email">{t("auth.email")}</Label>
              <Input id="email" name="email" type="email" required maxLength={255} />
            </div>
            <div>
              <Label htmlFor="password">{t("auth.password")}</Label>
              <Input id="password" name="password" type="password" required minLength={6} maxLength={72} />
            </div>

            {mode === "login" && (
              <label className="flex items-center gap-3 cursor-pointer text-sm text-foreground/90">
                <Checkbox checked={rememberMe} onCheckedChange={(v) => setRememberMe(v === true)} />
                <span>{t("auth.rememberMe")}</span>
              </label>
            )}

            {mode === "signup" && (
              <label className="flex items-start gap-3 cursor-pointer p-3 bg-secondary/50 border border-border rounded-sm hover:bg-secondary transition-colors">
                <Checkbox
                  checked={subscribeNewsletter}
                  onCheckedChange={(v) => setSubscribeNewsletter(v === true)}
                  className="mt-0.5"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <Mail className="h-4 w-4 text-primary" />
                    {t("auth.newsletterTitle")}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">{t("auth.newsletterDesc")}</p>
                </div>
              </label>
            )}

            <Button type="submit" variant="racing" size="lg" className="w-full" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {mode === "signup" ? t("auth.submitSignup") : t("auth.submitLogin")}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Auth;
