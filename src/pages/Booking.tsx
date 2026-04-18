import { useEffect, useMemo, useState } from "react";
import { format, addDays, startOfDay } from "date-fns";
import { he } from "date-fns/locale";
import { Calendar as CalendarIcon, ShoppingCart, Check, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useCart, STATION_META, StationType } from "@/contexts/CartContext";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "react-router-dom";

const SESSION_PRICE = 100;
const STATION_TYPES: StationType[] = ["formula", "gt", "motogp"];

// Build slot list for a given date. Saturday (6) = 12:00–22:00, others 17:00–22:00. 30min slots, last slot ends 22:00.
const slotsForDate = (date: Date): string[] => {
  const day = date.getDay();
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
  const [stationType, setStationType] = useState<StationType>("formula");
  // Map: `${date}_${time}_${stationType}` -> count of bookings
  const [takenCounts, setTakenCounts] = useState<Map<string, number>>(new Map());
  const [loading, setLoading] = useState(false);

  const days = useMemo(
    () => Array.from({ length: 14 }, (_, i) => addDays(startOfDay(new Date()), i)),
    []
  );

  const dateKey = format(selectedDate, "yyyy-MM-dd");
  const slots = slotsForDate(selectedDate);
  const stationCount = STATION_META[stationType].count;

  useEffect(() => {
    setLoading(true);
    supabase
      .from("bookings")
      .select("session_date, session_time, station_type")
      .eq("session_date", dateKey)
      .in("payment_status", ["pending", "paid"])
      .then(({ data, error }) => {
        if (error) {
          console.error(error);
        } else {
          const counts = new Map<string, number>();
          (data ?? []).forEach((r: any) => {
            const key = `${r.session_date}_${(r.session_time as string).slice(0, 5)}_${r.station_type}`;
            counts.set(key, (counts.get(key) ?? 0) + 1);
          });
          setTakenCounts(counts);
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
            בחר <span className="text-gradient">עמדה, תאריך ושעה</span>
          </h1>
          <p className="text-muted-foreground mt-2">
            כל סשן הוא 30 דקות · {SESSION_PRICE} ₪ לסשן · 8 עמדות במתחם.
          </p>
          <p className="text-xs font-racing uppercase tracking-[0.2em] text-accent mt-2">
            ✓ ללא צורך בהרשמה — תשלום מאובטח אונליין
          </p>
        </div>

        {/* Station type picker */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-3 text-sm font-racing uppercase tracking-wider text-muted-foreground">
            סוג עמדה
          </div>
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            {STATION_TYPES.map((st) => {
              const meta = STATION_META[st];
              const active = stationType === st;
              return (
                <button
                  key={st}
                  onClick={() => setStationType(st)}
                  className={`p-4 border-2 transition-all text-center ${
                    active
                      ? "bg-gradient-red border-primary text-primary-foreground shadow-red"
                      : "bg-card border-border hover:border-primary/60"
                  }`}
                >
                  <div className="text-2xl mb-1">{meta.emoji}</div>
                  <div className="font-display text-base sm:text-lg uppercase leading-tight">
                    {meta.label}
                  </div>
                  <div className="text-[10px] font-racing uppercase tracking-widest opacity-80 mt-1">
                    {meta.count} עמדות
                  </div>
                </button>
              );
            })}
          </div>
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
            <span>סשנים זמינים · {STATION_META[stationType].label}</span>
            <span className="text-xs">
              {selectedDate.getDay() === 6 ? "12:00 – 22:00" : "17:00 – 22:00"}
            </span>
          </div>
          {loading ? (
            <div className="text-muted-foreground">טוען זמינות...</div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2">
              {slots.map((time) => {
                const cartId = `${dateKey}_${time}_${stationType}`;
                const slotKey = `${dateKey}_${time}_${stationType}`;
                const usedDb = takenCounts.get(slotKey) ?? 0;
                const usedCart = items.filter(
                  (i) => i.date === dateKey && i.time === time && i.stationType === stationType
                ).length;
                const totalUsed = usedDb + usedCart;
                const isFull = totalUsed >= stationCount;
                const inCart = has(cartId);
                const remaining = stationCount - totalUsed;

                return (
                  <button
                    key={time}
                    disabled={isFull && !inCart}
                    onClick={() =>
                      inCart
                        ? remove(cartId)
                        : add({
                            id: cartId,
                            date: dateKey,
                            time,
                            stationType,
                            price: SESSION_PRICE,
                          })
                    }
                    className={`relative p-3 font-racing font-semibold border-2 transition-all ${
                      isFull && !inCart
                        ? "bg-muted border-border text-muted-foreground cursor-not-allowed line-through"
                        : inCart
                          ? "bg-primary border-primary text-primary-foreground shadow-red"
                          : "bg-card border-border hover:border-primary hover:-translate-y-0.5"
                    }`}
                  >
                    {isFull && !inCart && <Lock className="absolute top-1 right-1 h-3 w-3" />}
                    {inCart && (
                      <Check className="absolute top-1 right-1 h-3 w-3" />
                    )}
                    {time}
                    {!isFull && !inCart && remaining < stationCount && (
                      <div className="text-[9px] opacity-70 mt-0.5">
                        נותרו {remaining}
                      </div>
                    )}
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
