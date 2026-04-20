import { useEffect, useMemo, useState } from "react";
import { format, addDays, startOfDay } from "date-fns";
import { he } from "date-fns/locale";
import { Calendar as CalendarIcon, Phone, RefreshCw, Trash2, Loader2, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { STATION_META, StationType } from "@/contexts/CartContext";
import { adminCall } from "@/lib/adminApi";
import QuickBookingDialog from "./QuickBookingDialog";

const STATION_TYPES: StationType[] = ["formula", "gt", "motogp", "flight", "wheelie"];

interface AdminBooking {
  id: string;
  session_date: string;
  session_time: string;
  station_type: StationType;
  station_index: number;
  price_ils: number;
  discount_amount_ils: number;
  payment_status: string;
  customer_name: string | null;
  customer_phone: string | null;
  customer_email: string | null;
  is_guest: boolean;
  notes: string | null;
}

const slotsForDate = (date: Date): string[] => {
  const day = date.getDay();
  const startHour = day === 6 ? 12 : 17;
  const slots: string[] = [];
  // 15-min grid so Wheelie 15-minute slots are visible too
  for (let h = startHour; h < 22; h++) {
    for (let m = 0; m < 60; m += 15) {
      slots.push(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
    }
  }
  return slots;
};

export default function BookingsTab({ password }: { password: string }) {
  const [selectedDate, setSelectedDate] = useState<Date>(startOfDay(new Date()));
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [loading, setLoading] = useState(false);

  const days = useMemo(
    () => Array.from({ length: 14 }, (_, i) => addDays(startOfDay(new Date()), i)),
    []
  );
  const dateKey = format(selectedDate, "yyyy-MM-dd");
  const slots = slotsForDate(selectedDate);

  const fetchBookings = async () => {
    setLoading(true);
    try {
      const data = await adminCall<{ bookings: AdminBooking[] }>(password, "bookings.list", { date: dateKey });
      setBookings(data.bookings ?? []);
    } catch (e: any) {
      toast.error(e.message || "שגיאה");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateKey]);

  const cancelBooking = async (id: string) => {
    if (!confirm("לבטל את ההזמנה?")) return;
    try {
      await adminCall(password, "bookings.cancel", { id });
      toast.success("ההזמנה בוטלה");
      fetchBookings();
    } catch (e: any) {
      toast.error(e.message || "שגיאה");
    }
  };

  const grid = useMemo(() => {
    const m = new Map<string, AdminBooking>();
    bookings.forEach((b) => {
      const key = `${b.session_time.slice(0, 5)}_${b.station_type}_${b.station_index}`;
      m.set(key, b);
    });
    return m;
  }, [bookings]);

  const stats = useMemo(() => {
    const totalStations = STATION_TYPES.reduce((s, st) => s + STATION_META[st].count, 0);
    // Half-hour units across the day (wheelie 15-min slots aggregated)
    const halfHourSlots = slots.length / 2;
    const totalCapacity = halfHourSlots * totalStations;
    const taken = bookings.length;
    const revenue = bookings.reduce((s, b) => s + b.price_ils, 0);
    const occupancy = totalCapacity > 0 ? Math.round((taken / totalCapacity) * 100) : 0;
    return { totalCapacity, taken, revenue, occupancy };
  }, [slots.length, bookings]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-racing uppercase tracking-wider text-muted-foreground">
          <CalendarIcon className="h-4 w-4" />
          תאריך משמרת
        </div>
        <div className="flex items-center gap-2">
          <QuickBookingDialog password={password} defaultDate={selectedDate} onCreated={fetchBookings} />
          <Button variant="ghostDark" size="sm" onClick={fetchBookings} disabled={loading}>
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            רענן
          </Button>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2 -mx-2 px-2 snap-x">
        {days.map((d) => {
          const active = format(d, "yyyy-MM-dd") === dateKey;
          const isSat = d.getDay() === 6;
          return (
            <button
              key={d.toISOString()}
              onClick={() => setSelectedDate(d)}
              className={`shrink-0 snap-start min-w-[80px] p-2 border-2 transition-all text-center ${
                active
                  ? "bg-gradient-red border-primary text-primary-foreground shadow-red"
                  : "bg-card border-border hover:border-primary/60"
              }`}
            >
              <div className="text-[10px] font-racing uppercase opacity-80">
                {format(d, "EEE", { locale: he })}
              </div>
              <div className="font-display text-xl leading-none my-1">{format(d, "d")}</div>
              <div className="text-[10px] font-racing uppercase opacity-80">
                {format(d, "MMM", { locale: he })}
              </div>
              {isSat && <div className="text-[9px] mt-0.5 text-accent">יום מלא</div>}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: "סשנים תפוסים", value: `${stats.taken}/${stats.totalCapacity}` },
          { label: "אחוז תפוסה", value: `${stats.occupancy}%` },
          { label: "הכנסה צפויה", value: `${stats.revenue} ₪` },
          { label: "תאריך", value: format(selectedDate, "d בMMM", { locale: he }) },
        ].map((s) => (
          <div key={s.label} className="bg-card border border-border p-4">
            <div className="text-[10px] font-racing uppercase tracking-widest text-muted-foreground">
              {s.label}
            </div>
            <div className="font-display text-2xl mt-1 text-gradient">{s.value}</div>
          </div>
        ))}
      </div>

      {/* Grid */}
      <div className="bg-card border border-border overflow-x-auto">
        <table className="w-full text-sm border-collapse min-w-[900px]">
          <thead>
            <tr className="border-b border-border bg-secondary/50">
              <th className="p-2 text-right font-racing uppercase tracking-wider text-xs sticky right-0 bg-secondary/80 z-10">
                שעה
              </th>
              {STATION_TYPES.map((st) => {
                const meta = STATION_META[st];
                return Array.from({ length: meta.count }).map((_, idx) => (
                  <th
                    key={`${st}_${idx + 1}`}
                    className="p-2 text-center font-racing uppercase tracking-wider text-xs border-r border-border last:border-r-0"
                  >
                    <div className="text-base mb-0.5">{meta.emoji}</div>
                    <div>{meta.short} #{idx + 1}</div>
                  </th>
                ));
              })}
            </tr>
          </thead>
          <tbody>
            {slots.map((time) => (
              <tr key={time} className="border-b border-border last:border-b-0">
                <td className="p-2 font-display sticky right-0 bg-card z-10 border-l border-border text-center">
                  {time}
                </td>
                {STATION_TYPES.flatMap((st) =>
                  Array.from({ length: STATION_META[st].count }).map((_, idx) => {
                    const stationIndex = idx + 1;
                    const key = `${time}_${st}_${stationIndex}`;
                    const b = grid.get(key);
                    return (
                      <td
                        key={key}
                        className={`p-2 border-r border-border last:border-r-0 align-top ${
                          b ? "bg-primary/10" : ""
                        }`}
                      >
                        {b ? (
                          <div className="space-y-1">
                            <div className="font-racing font-semibold text-xs truncate">
                              {b.customer_name ?? "—"}
                            </div>
                            {b.customer_phone && (
                              <a
                                href={`tel:${b.customer_phone}`}
                                className="flex items-center gap-1 text-xs text-primary hover:underline"
                              >
                                <Phone className="h-3 w-3" />
                                {b.customer_phone}
                              </a>
                            )}
                            <div className="flex flex-wrap gap-1">
                              <Badge
                                variant="outline"
                                className={`text-[9px] px-1 py-0 h-4 ${
                                  b.payment_status === "paid"
                                    ? "border-accent text-accent"
                                    : "border-muted-foreground text-muted-foreground"
                                }`}
                              >
                                {b.payment_status === "paid" ? "שולם" : "ממתין"}
                              </Badge>
                              {b.is_guest && (
                                <Badge variant="outline" className="text-[9px] px-1 py-0 h-4">
                                  אורח
                                </Badge>
                              )}
                            </div>
                            {b.notes && (
                              <div
                                className="flex items-start gap-1 text-[10px] text-accent bg-accent/10 px-1.5 py-1 border-r-2 border-accent"
                                title={b.notes}
                              >
                                <MessageSquare className="h-2.5 w-2.5 shrink-0 mt-0.5" />
                                <span className="line-clamp-2">{b.notes}</span>
                              </div>
                            )}
                            <button
                              onClick={() => cancelBooking(b.id)}
                              className="text-[10px] text-destructive hover:underline flex items-center gap-1"
                            >
                              <Trash2 className="h-2.5 w-2.5" />
                              בטל
                            </button>
                          </div>
                        ) : (
                          <QuickBookingDialog
                            password={password}
                            defaultDate={selectedDate}
                            defaultTime={time}
                            defaultStation={st}
                            defaultStationIndex={stationIndex}
                            onCreated={fetchBookings}
                            trigger={
                              <button className="w-full h-full text-center text-muted-foreground/40 hover:text-primary hover:bg-primary/5 text-xs py-2 transition-colors">
                                +
                              </button>
                            }
                          />
                        )}
                      </td>
                    );
                  })
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
