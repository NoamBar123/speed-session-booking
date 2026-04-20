import { useEffect, useState } from "react";
import { format, addDays } from "date-fns";
import { he } from "date-fns/locale";
import { Plus, Trash2, Loader2, Lock as LockIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { adminCall } from "@/lib/adminApi";
import { STATION_META } from "@/contexts/CartContext";

interface Block {
  id: string;
  block_date: string;
  start_time: string | null;
  end_time: string | null;
  station_type: string | null;
  station_index: number | null;
  reason: string;
  notes: string | null;
}

const empty = {
  block_date: format(addDays(new Date(), 1), "yyyy-MM-dd"),
  start_time: "",
  end_time: "",
  station_type: "all",
  reason: "private_event" as "private_event" | "maintenance" | "other",
  notes: "",
};

const reasonLabel: Record<string, string> = {
  private_event: "אירוע פרטי",
  maintenance: "תחזוקה",
  other: "אחר",
};

export default function BlocksTab({ password }: { password: string }) {
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<typeof empty>(empty);

  const load = async () => {
    setLoading(true);
    try {
      const data = await adminCall<{ blocks: Block[] }>(password, "blocks.list");
      setBlocks(data.blocks);
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminCall(password, "blocks.create", {
        block_date: form.block_date,
        start_time: form.start_time || null,
        end_time: form.end_time || null,
        station_type: form.station_type === "all" ? null : form.station_type,
        reason: form.reason,
        notes: form.notes || null,
      });
      toast.success("חסימה נוצרה");
      setForm(empty);
      load();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  const del = async (id: string) => {
    if (!confirm("להסיר את החסימה?")) return;
    try {
      await adminCall(password, "blocks.delete", { id });
      load();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={submit}
        className="bg-card border border-border p-4 grid gap-4 md:grid-cols-2"
      >
        <div className="md:col-span-2 flex items-center gap-2 font-display text-lg uppercase">
          <LockIcon className="h-5 w-5 text-primary" />
          חסימה חדשה
        </div>
        <div>
          <Label>תאריך *</Label>
          <Input
            type="date"
            value={form.block_date}
            onChange={(e) => setForm({ ...form, block_date: e.target.value })}
            required
          />
        </div>
        <div>
          <Label>סיבה</Label>
          <Select value={form.reason} onValueChange={(v) => setForm({ ...form, reason: v as any })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="private_event">אירוע פרטי</SelectItem>
              <SelectItem value="maintenance">תחזוקה</SelectItem>
              <SelectItem value="other">אחר</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>שעת התחלה (אופציונלי — ריק = יום שלם)</Label>
          <Input
            type="time"
            value={form.start_time}
            onChange={(e) => setForm({ ...form, start_time: e.target.value })}
          />
        </div>
        <div>
          <Label>שעת סיום (אופציונלי)</Label>
          <Input
            type="time"
            value={form.end_time}
            onChange={(e) => setForm({ ...form, end_time: e.target.value })}
          />
        </div>
        <div>
          <Label>סוג עמדה</Label>
          <Select value={form.station_type} onValueChange={(v) => setForm({ ...form, station_type: v })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
            <SelectItem value="all">כל העמדות</SelectItem>
              <SelectItem value="formula">{STATION_META.formula.label}</SelectItem>
              <SelectItem value="gt">{STATION_META.gt.label}</SelectItem>
              <SelectItem value="motogp">{STATION_META.motogp.label}</SelectItem>
              <SelectItem value="flight">{STATION_META.flight.label}</SelectItem>
              <SelectItem value="wheelie">{STATION_META.wheelie.label}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>הערות</Label>
          <Input
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            placeholder="יום הולדת של רותי"
          />
        </div>
        <div className="md:col-span-2">
          <Button type="submit" variant="racing" disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            הוסף חסימה
          </Button>
        </div>
      </form>

      <div className="bg-card border border-border overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-secondary/50 font-racing uppercase tracking-wider text-xs">
              <th className="p-3 text-right">תאריך</th>
              <th className="p-3 text-right">שעות</th>
              <th className="p-3 text-right">עמדה</th>
              <th className="p-3 text-right">סיבה</th>
              <th className="p-3 text-right">הערות</th>
              <th className="p-3"></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="p-6 text-center"><Loader2 className="h-4 w-4 animate-spin inline" /></td></tr>
            ) : blocks.length === 0 ? (
              <tr><td colSpan={6} className="p-6 text-center text-muted-foreground">אין חסימות פעילות</td></tr>
            ) : (
              blocks.map((b) => (
                <tr key={b.id} className="border-b border-border/50 last:border-b-0">
                  <td className="p-3 font-display">
                    {format(new Date(b.block_date + "T00:00:00"), "EEEE, d בMMM", { locale: he })}
                  </td>
                  <td className="p-3 text-xs">
                    {b.start_time && b.end_time
                      ? `${b.start_time.slice(0, 5)} – ${b.end_time.slice(0, 5)}`
                      : "יום שלם"}
                  </td>
                  <td className="p-3">{b.station_type ? STATION_META[b.station_type as "formula"].label : "כל העמדות"}</td>
                  <td className="p-3 text-xs">{reasonLabel[b.reason] ?? b.reason}</td>
                  <td className="p-3 text-xs text-muted-foreground">{b.notes ?? "—"}</td>
                  <td className="p-3">
                    <Button variant="ghostDark" size="icon" onClick={() => del(b.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
