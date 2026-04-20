import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { format, addDays, startOfDay } from "date-fns";
import { he as heLocale, enUS } from "date-fns/locale";
import { Calendar as CalendarIcon, ShoppingCart, Lock, Plus, Minus } from "lucide-react";
import { Button } from "@/components/ui/button";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useCart, STATION_META, StationType } from "@/contexts/CartContext";
import { useStationLabel } from "@/lib/stationLabel";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "react-router-dom";

const DEFAULT_SESSION_PRICE = 1;
const STATION_TYPES: StationType[] = ["formula", "gt", "motogp", "flight", "wheelie"];

const OPEN_DAYS = new Set([2, 3, 4, 6]);
const isOpenDay = (date: Date) => OPEN_DAYS.has(date.getDay());

const slotsForDate = (date: Date, stationType: StationType): string[] => {
  if (!isOpenDay(date)) return [];
  const day = date.getDay();
  const startHour = day === 6 ? 12 : 17;
  const endHour = 22;
  const slots: string[] = [];
  const stepMinutes = stationType === "wheelie" ? 15 : 30;
  for (let h = startHour; h < endHour; h++) {
    for (let m = 0; m < 60; m += stepMinutes) {
      slots.push(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
    }
  }
  return slots;
};

const Booking = () => {
  const { t, i18n } = useTranslation();
  const stLabel = useStationLabel();
  const dateLocale = i18n.language?.startsWith("he") ? heLocale : enUS;
  const { addOne, removeOne, countForSlot, items, total } = useCart();
  const [selectedDate, setSelectedDate] = useState<Date>(startOfDay(new Date()));
  const [stationType, setStationType] = useState<StationType>("formula");
  const [takenCounts, setTakenCounts] = useState<Map<string, number>>(new Map());
  const [loading, setLoading] = useState(false);
  const [sessionPrice, setSessionPrice] = useState<number>(DEFAULT_SESSION_PRICE);

  const days = useMemo(() => {
    const today = startOfDay(new Date());
    return Array.from({ length: 30 }, (_, i) => addDays(today, i)).filter(isOpenDay);
  }, []);

  useEffect(() => {
    if (!isOpenDay(selectedDate) && days.length > 0) {
      setSelectedDate(days[0]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dateKey = format(selectedDate, "yyyy-MM-dd");
  const slots = slotsForDate(selectedDate, stationType);
  const stationCount = STATION_META[stationType].count;
  const sessionDurationLabel = stationType === "wheelie" ? t("booking.duration15") : t("booking.duration30");
  const itemPrice = STATION_META[stationType].priceOverride ?? sessionPrice;

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("site_settings")
        .select("value")
        .eq("key", "session_price_ils")
        .maybeSingle();
      if (data?.value != null) {
        const v = typeof data.value === "number" ? data.value : Number(data.value);
        if (!isNaN(v) && v > 0) setSessionPrice(v);
      }
    })();
  }, []);

  useEffect(() => {
    setLoading(true);
    let cancelled = false;
    (async () => {
      const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/availability?date=${dateKey}`;
      try {
        const resp = await fetch(url, {
          headers: {
            apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
        });
        const json = await resp.json();
        if (cancelled) return;
        const counts = new Map<string, number>(Object.entries((json.counts ?? {}) as Record<string, number>));
        setTakenCounts(counts);
      } catch (e) {
        console.error("availability fetch failed", e);
      }
      if (!cancelled) setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [dateKey]);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 container py-12">
        <div className="mb-10">
          <div className="text-xs font-racing uppercase tracking-[0.3em] text-primary mb-2">
            {t("booking.badge")}
          </div>
          <h1 className="font-display text-4xl md:text-5xl uppercase">
            {t("booking.title1")} <span className="text-gradient">{t("booking.title2")}</span>
          </h1>
          <p className="text-muted-foreground mt-2">{t("booking.subtitle")}</p>
          <p className="text-xs font-racing uppercase tracking-[0.2em] text-accent mt-2">{t("booking.note")}</p>
        </div>

        <div className="mb-8">
          <div className="flex items-center gap-2 mb-3 text-sm font-racing uppercase tracking-wider text-muted-foreground">
            {t("booking.stationType")}
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 sm:gap-3">
            {STATION_TYPES.map((st) => {
              const meta = STATION_META[st];
              const active = stationType === st;
              return (
                <button
                  key={st}
                  onClick={() => setStationType(st)}
                  className={`p-3 sm:p-4 border-2 transition-all text-center ${
                    active
                      ? "bg-gradient-red border-primary text-primary-foreground shadow-red"
                      : "bg-card border-border hover:border-primary/60"
                  }`}
                >
                  <div className="text-2xl mb-1">{meta.emoji}</div>
                  <div className="font-display text-sm sm:text-lg uppercase leading-tight">
                    {stLabel(st)}
                  </div>
                  <div className="text-[10px] font-racing uppercase tracking-widest opacity-80 mt-1">
                    {meta.priceOverride ? `${meta.priceOverride}₪` : `${meta.count} ${t("chat.stations")}`}
                  </div>
                </button>
              );
            })}
          </div>
          {(stationType === "flight" || stationType === "gt") && (
            <p className="mt-3 text-[11px] font-racing uppercase tracking-wider text-accent">
              {t("booking.flightHint")}
            </p>
          )}
        </div>

        <div className="mb-8">
          <div className="flex items-center gap-2 mb-3 text-sm font-racing uppercase tracking-wider text-muted-foreground">
            <CalendarIcon className="h-4 w-4" />
            {t("booking.date")}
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
                    {format(d, "EEE", { locale: dateLocale })}
                  </div>
                  <div className="font-display text-2xl leading-none my-1">{format(d, "d")}</div>
                  <div className="text-[10px] font-racing uppercase opacity-80">
                    {format(d, "MMM", { locale: dateLocale })}
                  </div>
                  {isSat && (
                    <div className="text-[9px] mt-1 font-racing uppercase tracking-wider text-accent">
                      {t("booking.fullDay")}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mb-10">
          <div className="flex items-center justify-between mb-3 text-sm font-racing uppercase tracking-wider text-muted-foreground">
            <span>
              {t("booking.available")} · {stLabel(stationType)} · {sessionDurationLabel} · {itemPrice}₪
            </span>
            <span className="text-xs">
              {selectedDate.getDay() === 6 ? "12:00 – 22:00" : "17:00 – 22:00"}
            </span>
          </div>
          {loading ? (
            <div className="text-muted-foreground">{t("booking.loading")}</div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
              {slots.map((time) => {
                const slotKey = `${dateKey}_${time}_${stationType}`;
                const usedDb = takenCounts.get(slotKey) ?? 0;
                const inCart = countForSlot(slotKey);

                let crossUsed = 0;
                if (stationType === "gt" || stationType === "flight") {
                  const otherType = stationType === "gt" ? "flight" : "gt";
                  const otherKey = `${dateKey}_${time}_${otherType}`;
                  crossUsed = (takenCounts.get(otherKey) ?? 0) + countForSlot(otherKey);
                }

                const totalUsed = usedDb + inCart + crossUsed;
                const remaining = stationCount - totalUsed;
                const isFull = remaining <= 0 && inCart === 0;

                return (
                  <div
                    key={time}
                    className={`relative p-3 border-2 transition-all ${
                      isFull
                        ? "bg-muted border-border text-muted-foreground"
                        : inCart > 0
                          ? "bg-card border-primary shadow-red"
                          : "bg-card border-border hover:border-primary/60"
                    }`}
                  >
                    {isFull && <Lock className="absolute top-1.5 right-1.5 h-3 w-3" />}
                    <div className="flex items-center justify-between mb-2">
                      <div className={`font-racing font-semibold text-base ${isFull ? "line-through" : ""}`}>
                        {time}
                      </div>
                      {inCart > 0 && (
                        <div className="text-[10px] font-racing uppercase tracking-wider text-primary">
                          ×{inCart}
                        </div>
                      )}
                    </div>

                    {isFull ? (
                      <div className="text-[10px] font-racing uppercase tracking-wider text-muted-foreground">
                        {t("booking.full")}
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-1">
                        <Button
                          type="button"
                          size="icon"
                          variant="ghostDark"
                          className="h-7 w-7 shrink-0"
                          disabled={inCart === 0}
                          onClick={() => removeOne(slotKey)}
                          aria-label={t("booking.removeStation")}
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </Button>
                        <div className="text-[10px] text-center font-racing uppercase tracking-wider text-muted-foreground flex-1">
                          {remaining > 0
                            ? t("booking.remaining", { n: remaining, total: stationCount })
                            : t("booking.maxAdded")}
                        </div>
                        <Button
                          type="button"
                          size="icon"
                          variant="racing"
                          className="h-7 w-7 shrink-0"
                          disabled={remaining <= 0}
                          onClick={() =>
                            addOne({ date: dateKey, time, stationType, price: itemPrice })
                          }
                          aria-label={t("booking.addStation")}
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {items.length > 0 && (
          <div className="sticky bottom-4 z-30">
            <div className="container px-0">
              <div className="bg-card border-2 border-primary p-4 flex items-center justify-between gap-4 shadow-red animate-fade-up">
                <div>
                  <div className="text-xs font-racing uppercase tracking-wider text-muted-foreground">
                    {t("booking.inCart")}
                  </div>
                  <div className="font-display text-xl">
                    {t("booking.stationsInCart", { n: items.length })} ·{" "}
                    <span className="text-gradient">{total} ₪</span>
                  </div>
                </div>
                <Link to="/cart">
                  <Button variant="racing" size="lg">
                    <ShoppingCart className="h-4 w-4" />
                    {t("booking.toCart")}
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
