import { useEffect, useMemo, useState } from "react";
import { format, addDays, startOfDay } from "date-fns";
import { he } from "date-fns/locale";
import { Calendar as CalendarIcon, ShoppingCart, Check, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useCart } from "@/contexts/CartContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Link } from "react-router-dom";

const SESSION_PRICE = 100;

// Build slot list for a given date. Saturday (6) = 12:00–22:00, others 17:00–22:00. 30min slots, last slot ends 22:00.
const slotsForDate = (date: Date): string[] => {
  const day = date.getDay(); // 0=Sun..6=Sat
  const startHour = day === 6 ? 12 : 17;
  const endHour = 22;
  const slots: string[] = [];
  for (let h = startHour; h < endHour; h++) {
    slots.push(`${String(h).padStart(2, "0")}:00`);
    slots.push(`${String(h).padStart(2, "0")}:30`);
  }
  return slots;
};

const Booking = () => {
  const { add, remove, has, items, total } = useCart();
  const [selectedDate, setSelectedDate] = useState<Date>(startOfDay(new Date()));
  const [taken, setTaken] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);

  const days = useMemo(
    () => Array.from({ length: 14 }, (_, i) => addDays(startOfDay(new Date()), i)),
    []
  );

  const dateKey = format(selectedDate, "yyyy-MM-dd");
  const slots = slotsForDate(selectedDate);

  useEffect(() => {
    setLoading(true);
    supabase
      .from("bookings")
      .select("session_date, session_time")
      .eq("session_date", dateKey)
      .then(({ data, error }) => {
        if (error) {
          console.error(error);
        } else {
          setTaken(
            new Set(
              (data ?? []).map((r: any) => `${r.session_date}_${(r.session_time as string).slice(0, 5)}`)
            )
          );
        }
        setLoading(false);
      });
  }, [dateKey]);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 container py-12">
        <div className="mb-10">
          <div className="text-xs font-racing uppercase tracking-[0.3em] text-primary mb-2">
            // הזמנת סשן
          </div>
          <h1 className="font-display text-4xl md:text-5xl uppercase">
            בחר <span className="text-gradient">תאריך ושעה</span>
          </h1>
          <p className="text-muted-foreground mt-2">
            כל סשן הוא 30 דקות · {SESSION_PRICE} ₪ לסשן · ניתן לבחור מספר סשנים ברצף.
          </p>
          <p className="text-xs font-racing uppercase tracking-[0.2em] text-accent mt-2">
            ✓ ללא צורך בהרשמה — רק שם וטלפון בסיום
          </p>
        </div>

        {/* Date picker */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-3 text-sm font-racing uppercase tracking-wider text-muted-foreground">
            <CalendarIcon className="h-4 w-4" />
            תאריך
          </div>
          <div className="flex gap-2 overflow-x-auto pb-2 -mx-2 px-2 snap-x">
            {days.map((d) => {
              const active = format(d, "yyyy-MM-dd") === dateKey;
              const isSat = d.getDay() === 6;
              return (
                <button
                  key={d.toISOString()}
                  onClick={() => setSelectedDate(d)}
                  className={`shrink-0 snap-start min-w-[88px] p-3 border-2 transition-all text-center ${
                    active
                      ? "bg-gradient-red border-primary text-primary-foreground shadow-red"
                      : "bg-card border-border hover:border-primary/60"
                  }`}
                >
                  <div className="text-[10px] font-racing uppercase tracking-widest opacity-80">
                    {format(d, "EEE", { locale: he })}
                  </div>
                  <div className="font-display text-2xl leading-none my-1">{format(d, "d")}</div>
                  <div className="text-[10px] font-racing uppercase opacity-80">
                    {format(d, "MMM", { locale: he })}
                  </div>
                  {isSat && (
                    <div className="text-[9px] mt-1 font-racing uppercase tracking-wider text-accent">
                      יום מלא
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Slots */}
        <div className="mb-10">
          <div className="flex items-center justify-between mb-3 text-sm font-racing uppercase tracking-wider text-muted-foreground">
            <span>סשנים זמינים</span>
            <span className="text-xs">
              {selectedDate.getDay() === 6 ? "12:00 – 22:00" : "17:00 – 22:00"}
            </span>
          </div>
          {loading ? (
            <div className="text-muted-foreground">טוען זמינות...</div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2">
              {slots.map((time) => {
                const id = `${dateKey}_${time}`;
                const isTaken = taken.has(id);
                const inCart = has(id);
                return (
                  <button
                    key={time}
                    disabled={isTaken}
                    onClick={() =>
                      inCart
                        ? remove(id)
                        : add({ id, date: dateKey, time, price: SESSION_PRICE })
                    }
                    className={`relative p-3 font-racing font-semibold border-2 transition-all ${
                      isTaken
                        ? "bg-muted border-border text-muted-foreground cursor-not-allowed line-through"
                        : inCart
                          ? "bg-primary border-primary text-primary-foreground shadow-red"
                          : "bg-card border-border hover:border-primary hover:-translate-y-0.5"
                    }`}
                  >
                    {isTaken && <Lock className="absolute top-1 right-1 h-3 w-3" />}
                    {inCart && !isTaken && (
                      <Check className="absolute top-1 right-1 h-3 w-3" />
                    )}
                    {time}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Sticky cart summary */}
        {items.length > 0 && (
          <div className="sticky bottom-4 z-30">
            <div className="container px-0">
              <div className="bg-card border-2 border-primary p-4 flex items-center justify-between gap-4 shadow-red animate-fade-up">
                <div>
                  <div className="text-xs font-racing uppercase tracking-wider text-muted-foreground">
                    בסל
                  </div>
                  <div className="font-display text-xl">
                    {items.length} סשן · <span className="text-gradient">{total} ₪</span>
                  </div>
                </div>
                <Link to="/cart">
                  <Button variant="racing" size="lg">
                    <ShoppingCart className="h-4 w-4" />
                    לסל הקניות
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default Booking;
