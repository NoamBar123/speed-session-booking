import { useEffect, useState } from "react";
import { format } from "date-fns";
import { Plus, Trash2, Loader2, Tag, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { adminCall } from "@/lib/adminApi";

interface Coupon {
  id: string;
  code: string;
  discount_percent: number;
  expires_at: string | null;
  max_uses: number | null;
  used_count: number;
  one_per_customer: boolean;
  active: boolean;
  created_at: string;
}

const empty = {
  code: "",
  discount_percent: 10,
  expires_at: "",
  max_uses: "",
  one_per_customer: true,
  active: true,
};

export default function CouponsTab({ password }: { password: string }) {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<typeof empty>(empty);

  const load = async () => {
    setLoading(true);
    try {
      const data = await adminCall<{ coupons: Coupon[] }>(password, "coupons.list");
      setCoupons(data.coupons);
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
    if (!form.code.trim() || !form.discount_percent) {
      toast.error("מלא קוד ואחוז הנחה");
      return;
    }
    setSaving(true);
    try {
      await adminCall(password, "coupons.upsert", {
        code: form.code,
        discount_percent: Number(form.discount_percent),
        expires_at: form.expires_at ? new Date(form.expires_at).toISOString() : null,
        max_uses: form.max_uses ? Number(form.max_uses) : null,
        one_per_customer: form.one_per_customer,
        active: form.active,
      });
      toast.success("קופון נשמר");
      setForm(empty);
      load();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  const del = async (id: string) => {
    if (!confirm("למחוק את הקופון?")) return;
    try {
      await adminCall(password, "coupons.delete", { id });
      toast.success("נמחק");
      load();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const toggleActive = async (c: Coupon) => {
    try {
      await adminCall(password, "coupons.upsert", {
        id: c.id,
        code: c.code,
        discount_percent: c.discount_percent,
        expires_at: c.expires_at,
        max_uses: c.max_uses,
        one_per_customer: c.one_per_customer,
        active: !c.active,
      });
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
          <Tag className="h-5 w-5 text-primary" />
          קופון חדש
        </div>
        <div>
          <Label>קוד קופון *</Label>
          <Input
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
            placeholder="WELCOME10"
            required
          />
        </div>
        <div>
          <Label>אחוז הנחה *</Label>
          <Input
            type="number"
            min={1}
            max={100}
            value={form.discount_percent}
            onChange={(e) => setForm({ ...form, discount_percent: Number(e.target.value) })}
            required
          />
        </div>
        <div>
          <Label>תאריך תפוגה (אופציונלי)</Label>
          <Input
            type="datetime-local"
            value={form.expires_at}
            onChange={(e) => setForm({ ...form, expires_at: e.target.value })}
          />
        </div>
        <div>
          <Label>מקסימום שימושים (אופציונלי)</Label>
          <Input
            type="number"
            min={1}
            value={form.max_uses}
            onChange={(e) => setForm({ ...form, max_uses: e.target.value })}
            placeholder="ללא הגבלה"
          />
        </div>
        <div className="flex items-center gap-3">
          <Switch
            checked={form.one_per_customer}
            onCheckedChange={(v) => setForm({ ...form, one_per_customer: v })}
          />
          <Label className="cursor-pointer">שימוש אחד ללקוח</Label>
        </div>
        <div className="flex items-center gap-3">
          <Switch
            checked={form.active}
            onCheckedChange={(v) => setForm({ ...form, active: v })}
          />
          <Label className="cursor-pointer">פעיל</Label>
        </div>
        <div className="md:col-span-2">
          <Button type="submit" variant="racing" disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            צור קופון
          </Button>
        </div>
      </form>

      <div className="bg-card border border-border overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-secondary/50 font-racing uppercase tracking-wider text-xs">
              <th className="p-3 text-right">קוד</th>
              <th className="p-3 text-right">הנחה</th>
              <th className="p-3 text-right">שימושים</th>
              <th className="p-3 text-right">תפוגה</th>
              <th className="p-3 text-right">סטטוס</th>
              <th className="p-3"></th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr><td colSpan={6} className="p-6 text-center"><Loader2 className="h-4 w-4 animate-spin inline" /></td></tr>
            )}
            {!loading && coupons.length === 0 && (
              <tr><td colSpan={6} className="p-6 text-center text-muted-foreground">אין קופונים עדיין</td></tr>
            )}
            {coupons.map((c) => (
              <tr key={c.id} className="border-b border-border/50 last:border-b-0">
                <td className="p-3 font-display">{c.code}</td>
                <td className="p-3">{c.discount_percent}%</td>
                <td className="p-3">
                  {c.used_count}{c.max_uses ? `/${c.max_uses}` : ""}
                </td>
                <td className="p-3 text-xs text-muted-foreground">
                  {c.expires_at ? format(new Date(c.expires_at), "dd/MM/yy HH:mm") : "—"}
                </td>
                <td className="p-3">
                  <button
                    onClick={() => toggleActive(c)}
                    className={`inline-flex items-center gap-1 text-xs px-2 py-1 border ${
                      c.active ? "border-accent text-accent" : "border-muted-foreground text-muted-foreground"
                    }`}
                  >
                    {c.active ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
                    {c.active ? "פעיל" : "כבוי"}
                  </button>
                </td>
                <td className="p-3">
                  <Button variant="ghostDark" size="icon" onClick={() => del(c.id)} aria-label="מחק">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
