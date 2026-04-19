import { useEffect, useState } from "react";
import { Loader2, TrendingUp, Calendar, DollarSign, Hourglass } from "lucide-react";
import { toast } from "sonner";
import { adminCall } from "@/lib/adminApi";

interface Stats {
  today: { sessions: number; revenue: number };
  month: { sessions: number; revenue: number };
  last30: {
    sessions: number;
    revenue: number;
    byDay: Record<string, number>;
    byStation: Record<string, number>;
  };
  pending_checkouts: number;
}

export default function StatsTab({ password }: { password: string }) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const data = await adminCall<Stats>(password, "stats.overview");
        setStats(data);
      } catch (e: any) {
        toast.error(e.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [password]);

  if (loading) return <div className="text-center p-8"><Loader2 className="h-6 w-6 animate-spin inline" /></div>;
  if (!stats) return <div className="text-center p-8 text-muted-foreground">אין נתונים</div>;

  const maxRevenue = Math.max(1, ...Object.values(stats.last30.byDay));
  const sortedDays = Object.entries(stats.last30.byDay).sort((a, b) => a[0].localeCompare(b[0]));

  const cards = [
    { label: "היום · סשנים", value: stats.today.sessions, icon: Calendar },
    { label: "היום · הכנסה", value: `${stats.today.revenue} ₪`, icon: DollarSign },
    { label: "החודש · סשנים", value: stats.month.sessions, icon: TrendingUp },
    { label: "החודש · הכנסה", value: `${stats.month.revenue} ₪`, icon: DollarSign },
    { label: "30 יום · סשנים", value: stats.last30.sessions, icon: TrendingUp },
    { label: "30 יום · הכנסה", value: `${stats.last30.revenue} ₪`, icon: DollarSign },
    { label: "ממתינים לתשלום", value: stats.pending_checkouts, icon: Hourglass },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="bg-card border border-border p-4">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-[10px] font-racing uppercase tracking-widest">{c.label}</span>
                <Icon className="h-4 w-4" />
              </div>
              <div className="font-display text-2xl mt-1 text-gradient">{c.value}</div>
            </div>
          );
        })}
      </div>

      <div>
        <h3 className="font-display text-xl uppercase mb-3">הכנסה ב-30 הימים האחרונים</h3>
        <div className="bg-card border border-border p-4">
          {sortedDays.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">אין נתונים</p>
          ) : (
            <div className="flex items-end gap-1 h-48">
              {sortedDays.map(([date, val]) => (
                <div key={date} className="flex-1 flex flex-col items-center gap-1 group">
                  <div className="text-[9px] text-muted-foreground opacity-0 group-hover:opacity-100">
                    {val} ₪
                  </div>
                  <div
                    className="w-full bg-gradient-red shadow-red transition-all hover:opacity-80"
                    style={{ height: `${(val / maxRevenue) * 100}%`, minHeight: "2px" }}
                    title={`${date}: ${val} ₪`}
                  />
                  <div className="text-[8px] text-muted-foreground origin-top-right -rotate-45 mt-2 whitespace-nowrap">
                    {date.slice(5)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div>
        <h3 className="font-display text-xl uppercase mb-3">פילוח לפי סוג עמדה (30 יום)</h3>
        <div className="grid grid-cols-3 gap-3">
          {Object.entries(stats.last30.byStation).map(([type, count]) => {
            const labels: Record<string, { label: string; emoji: string }> = {
              formula: { label: "פורמולה", emoji: "🏎️" },
              gt: { label: "GT", emoji: "🚗" },
              motogp: { label: "MotoGP", emoji: "🏍️" },
            };
            const meta = labels[type] ?? { label: type, emoji: "" };
            return (
              <div key={type} className="bg-card border border-border p-4 text-center">
                <div className="text-3xl">{meta.emoji}</div>
                <div className="font-display text-xl mt-1">{count}</div>
                <div className="text-[10px] font-racing uppercase tracking-widest text-muted-foreground">
                  {meta.label}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
