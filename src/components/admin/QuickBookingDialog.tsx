import { useState } from "react";
import { format } from "date-fns";
import { Loader2, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { adminCall } from "@/lib/adminApi";
import { STATION_META, StationType } from "@/contexts/CartContext";

interface Props {
  password: string;
  defaultDate?: Date;
  defaultTime?: string;
  defaultStation?: StationType;
  defaultStationIndex?: number;
  onCreated?: () => void;
  trigger?: React.ReactNode;
}

export default function QuickBookingDialog({
  password,
  defaultDate,
  defaultTime = "",
  defaultStation = "formula",
  defaultStationIndex = 1,
  onCreated,
  trigger,
}: Props) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    session_date: defaultDate ? format(defaultDate, "yyyy-MM-dd") : format(new Date(), "yyyy-MM-dd"),
    session_time: defaultTime,
    station_type: defaultStation,
    station_index: defaultStationIndex,
    customer_name: "",
    customer_phone: "",
    customer_email: "",
    notes: "",
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.session_time) return toast.error("בחר שעה");
    setSaving(true);
    try {
      await adminCall(password, "bookings.adminCreate", form);
      toast.success("העמדה נתפסה!");
      setOpen(false);
      onCreated?.();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  const stationCount = STATION_META[form.station_type].count;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button variant="racing" size="sm">
            <Zap className="h-4 w-4" />
            תפוס עמדה
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display uppercase">תפיסת עמדה ידנית</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>תאריך *</Label>
              <Input
                type="date"
                value={form.session_date}
                onChange={(e) => setForm({ ...form, session_date: e.target.value })}
                required
              />
            </div>
            <div>
              <Label>שעה *</Label>
              <Input
                type="time"
                value={form.session_time}
                onChange={(e) => setForm({ ...form, session_time: e.target.value })}
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>עמדה *</Label>
              <Select
                value={form.station_type}
                onValueChange={(v) =>
                  setForm({ ...form, station_type: v as StationType, station_index: 1 })
                }
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(Object.keys(STATION_META) as StationType[]).map((s) => (
                    <SelectItem key={s} value={s}>
                      {STATION_META[s].emoji} {STATION_META[s].label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>מספר עמדה</Label>
              <Select
                value={String(form.station_index)}
                onValueChange={(v) => setForm({ ...form, station_index: Number(v) })}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Array.from({ length: stationCount }, (_, i) => i + 1).map((n) => (
                    <SelectItem key={n} value={String(n)}>#{n}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <Label>שם לקוח (אופציונלי)</Label>
            <Input
              value={form.customer_name}
              onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
              placeholder="ריק = יסומן 'נתפס ע״י אדמין'"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>טלפון</Label>
              <Input
                type="tel"
                value={form.customer_phone}
                onChange={(e) => setForm({ ...form, customer_phone: e.target.value })}
              />
            </div>
            <div>
              <Label>אימייל</Label>
              <Input
                type="email"
                value={form.customer_email}
                onChange={(e) => setForm({ ...form, customer_email: e.target.value })}
              />
            </div>
          </div>
          <div>
            <Label>הערות</Label>
            <Textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="יום הולדת, לקוח VIP, תפיסה חיצונית..."
              rows={2}
            />
          </div>
          <Button type="submit" variant="racing" className="w-full" disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
            תפוס עמדה
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
