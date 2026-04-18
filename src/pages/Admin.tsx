import { useEffect, useMemo, useState } from "react";
import { format, addDays, startOfDay, parse } from "date-fns";
import { he } from "date-fns/locale";
import { Calendar as CalendarIcon, Phone, Lock, RefreshCw, LogOut, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { STATION_META, StationType } from "@/contexts/CartContext";

const STATION_TYPES: StationType[] = ["formula", "gt", "motogp"];
const PASSWORD_KEY = "drs_admin_pwd";

const FUNCTION_URL = `https://${import.meta.env.VITE_SUPABASE_PROJECT_ID}.supabase.co/functions/v1/admin-bookings`;

interface AdminBooking {
  id: string;
  session_date: string;
  session_time: string;
  station_type: StationType;
  station_index: number;
  price_ils: number;
  status: string;
  payment_status: string;
  customer_name: string | null;
  customer_phone: string | null;
  customer_email: string | null;
  is_guest: boolean;
  created_at: string;
}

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

const Admin = () => {
  const [password, setPassword] = useState<string>(() => sessionStorage.getItem(PASSWORD_KEY) ?? "");
  const [authed, setAuthed] = useState<boolean>(false);
  const [pwInput, setPwInput] = useState("");
  const [selectedDate, setSelectedDate] = useState<Date>(startOfDay(new Date()));
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [loading, setLoading] = useState(false);

  const days = useMemo(
    () => Array.from({ length: 14 }, (_, i) => addDays(startOfDay(new Date()), i)),
    []
  );
  const dateKey = format(selectedDate, "yyyy-MM-dd");
  const slots = slotsForDate(selectedDate);

  const fetchBookings = async (pwd: string, date: string) => {
    setLoading(true);
    try {
      const res = await fetch(FUNCTION_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-password": pwd },
        body: JSON.stringify({ date }),
      });
      if (res.status === 401) {
        sessionStorage.removeItem(PASSWORD_KEY);
        setPassword("");
        setAuthed(false);
        toast.error("סיסמה שגויה");
        return;
      }
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "שגיאה");
      }
      const data = await res.json();
      setBookings(data.bookings ?? []);
      setAuthed(true);
    } catch (e: any) {
      toast.error(e.message || "שגיאה");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (password) fetchBookings(password, dateKey);
  }, [password, dateKey]);

  const submitPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pwInput.trim()) return;
    sessionStorage.setItem(PASSWORD_KEY, pwInput.trim());
    setPassword(pwInput.trim());
  };

  const logout = () => {
    sessionStorage.removeItem(PASSWORD_KEY);
    setPassword("");
    setAuthed(false);
    setBookings([]);
    setPwInput("");
  };

  // Build lookup: `${time}_${stationType}_${stationIndex}` -> booking
  const grid = useMemo(() => {
    const m = new Map<string, AdminBooking>();
    bookings.forEach((b) => {
      const key = `${b.session_time.slice(0, 5)}_${b.station_type}_${b.station_index}`;
      m.set(key, b);
    });
    return m;
  }, [bookings]);

  // Stats
  const stats = useMemo(() => {
    const totalCapacity = slots.length * 8; // 8 stations
    const taken = bookings.length;
    const revenue = bookings.reduce((s, b) => s + b.price_ils, 0);
    const occupancy = totalCapacity > 0 ? Math.round((taken / totalCapacity) * 100) : 0;
    return { totalCapacity, taken, revenue, occupancy };
  }, [slots.length, bookings]);

  if (!password || !authed) {
    return (
      <div className="min-h-screen grid place-items-center p-4 bg-stripe">
        <div className="w-full max-w-sm bg-card border-2 border-border p-8 shadow-card">
          <div className="text-center mb-6">
            <div className="h-12 w-12 grid place-items-center bg-gradient-red rounded-sm shadow-red mx-auto mb-3">
              <Lock className="h-6 w-6 text-primary-foreground" />
            </div>
            <h1 className="font-display text-2xl uppercase">פאנל ניהול</h1>
            <p className="text-xs text-muted-foreground mt-1 font-racing uppercase tracking-wider">
              לעובדי DRS בלבד
            </p>
          </div>
          <form onSubmit={submitPassword} className="space-y-4">
            <div>
              <Label htmlFor="pw">סיסמת מנהל</Label>
              <Input
                id="pw"
                type="password"
                value={pwInput}
                onChange={(e) => setPwInput(e.target.value)}
                autoFocus
                required
              />
            </div>
            <Button type="submit" variant="racing" size="lg" className="w-full" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              כניסה
            </Button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="border-b border-border bg-card/50 backdrop-blur-xl sticky top-0 z-40">
        <div className="container flex h-14 items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 grid place-items-center bg-gradient-red rounded-sm">
              <Lock className="h-4 w-4 text-primary-foreground" />
            </div>
            <div className="font-display uppercase tracking-wider">פאנל ניהול DRS</div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghostDark"
              size="icon"
              onClick={() => fetchBookings(password, dateKey)}
              disabled={loading}
              aria-label="רענן"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </Button>
            <Button variant="ghostDark" size="sm" onClick={logout}>
              <LogOut className="h-4 w-4" />
              התנתק
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 container py-8">
        {/* Date picker */}
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-3 text-sm font-racing uppercase tracking-wider text-muted-foreground">
            <CalendarIcon className="h-4 w-4" />
            תאריך משמרת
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
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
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

        {/* Shift grid */}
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
                            </div>
                          ) : (
                            <div className="text-center text-muted-foreground/40 text-xs">—</div>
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

        {/* Mobile-friendly list */}
        <div className="mt-8">
          <h2 className="font-display text-xl uppercase mb-3">
            כל ההזמנות · {format(selectedDate, "EEEE, d בMMM", { locale: he })}
          </h2>
          {bookings.length === 0 ? (
            <div className="text-muted-foreground text-center py-8 border border-dashed border-border">
              אין הזמנות ביום זה
            </div>
          ) : (
            <div className="space-y-2">
              {bookings.map((b) => {
                const meta = STATION_META[b.station_type];
                return (
                  <div
                    key={b.id}
                    className="flex items-center justify-between gap-3 p-3 bg-card border border-border"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="text-2xl">{meta.emoji}</div>
                      <div className="min-w-0">
                        <div className="font-display text-base">
                          {b.session_time.slice(0, 5)} · {meta.label} #{b.station_index}
                        </div>
                        <div className="text-xs text-muted-foreground truncate">
                          {b.customer_name ?? "—"}
                        </div>
                      </div>
                    </div>
                    {b.customer_phone && (
                      <a href={`tel:${b.customer_phone}`}>
                        <Button variant="racing-outline" size="sm">
                          <Phone className="h-3 w-3" />
                          {b.customer_phone}
                        </Button>
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default Admin;
