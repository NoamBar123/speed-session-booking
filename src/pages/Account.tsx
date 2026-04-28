import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { format, parse } from "date-fns";
import { he as heLocale, enUS } from "date-fns/locale";
import { Calendar, Trash2 } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface Booking {
  id: string;
  session_date: string;
  session_time: string;
  price_ils: number;
  status: string;
}

const Account = () => {
  const { t, i18n } = useTranslation();
  const dateLocale = i18n.language?.startsWith("he") ? heLocale : enUS;
  const { user, loading } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [busy, setBusy] = useState(true);

  useEffect(() => {
    if (!user) return;
    setBusy(true);
    supabase
      .from("bookings")
      .select("id, session_date, session_time, price_ils, status")
      .eq("user_id", user.id)
      .order("session_date", { ascending: true })
      .then(({ data, error }) => {
        if (!error) setBookings((data ?? []) as Booking[]);
        setBusy(false);
      });
  }, [user]);

  const cancel = async (id: string) => {
    const { data, error } = await supabase.functions.invoke("cancel-booking", {
      body: { booking_id: id },
    });
    if (error || (data as any)?.error) {
      toast.error(t("account.cancelError"));
      return;
    }
    setBookings((b) => b.filter((x) => x.id !== id));
    toast.success(t("account.canceled"));
  };

  if (loading) return null;
  if (!user) return <Navigate to="/auth?redirect=/account" replace />;

  const upcoming = bookings.filter((b) => b.session_date >= format(new Date(), "yyyy-MM-dd"));
  const past = bookings.filter((b) => b.session_date < format(new Date(), "yyyy-MM-dd"));

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 container py-12 max-w-3xl">
        <div className="mb-8">
          <div className="text-xs font-racing uppercase tracking-[0.3em] text-primary mb-2">
            {t("account.badge")}
          </div>
          <h1 className="font-display text-4xl md:text-5xl uppercase">
            {t("account.title1")}
            <span className="text-gradient">{t("account.title2")}</span>{" "}
            {t("account.title3")}
          </h1>
          <p className="text-muted-foreground mt-2 font-racing">{user.email}</p>
        </div>

        {busy ? (
          <div className="text-muted-foreground">{t("common.loading")}</div>
        ) : (
          <>
            <section className="mb-10">
              <h2 className="font-display text-xl uppercase mb-4 flex items-center gap-2">
                <Calendar className="h-5 w-5 text-primary" />
                {t("account.upcoming")}
              </h2>
              {upcoming.length === 0 ? (
                <div className="p-8 border border-dashed border-border text-center text-muted-foreground">
                  {t("account.none")}{" "}
                  <Link to="/book" className="text-primary underline">
                    {t("account.bookNow")}
                  </Link>
                </div>
              ) : (
                <div className="space-y-2">
                  {upcoming.map((b) => {
                    const dt = parse(b.session_date, "yyyy-MM-dd", new Date());
                    return (
                      <div
                        key={b.id}
                        className="flex items-center justify-between p-4 bg-card border border-border"
                      >
                        <div>
                          <div className="font-display">
                            {format(dt, "EEEE, d MMM yyyy", { locale: dateLocale })} ·{" "}
                            {b.session_time.slice(0, 5)}
                          </div>
                          <div className="text-xs font-racing uppercase tracking-wider text-muted-foreground">
                            {b.price_ils} ₪
                          </div>
                        </div>
                        <Button variant="ghostDark" size="icon" onClick={() => cancel(b.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {past.length > 0 && (
              <section>
                <h2 className="font-display text-xl uppercase mb-4 text-muted-foreground">
                  {t("account.history")}
                </h2>
                <div className="space-y-2 opacity-60">
                  {past.map((b) => {
                    const dt = parse(b.session_date, "yyyy-MM-dd", new Date());
                    return (
                      <div key={b.id} className="p-3 bg-card border border-border text-sm">
                        {format(dt, "d MMM yyyy", { locale: dateLocale })} · {b.session_time.slice(0, 5)}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default Account;
