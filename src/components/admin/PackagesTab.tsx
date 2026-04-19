import { useEffect, useState } from "react";
import { Plus, Trash2, Loader2, Package as PackageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { adminCall } from "@/lib/adminApi";

interface Pack {
  id: string;
  name: string;
  description: string | null;
  sessions_count: number;
  price_ils: number;
  active: boolean;
  display_order: number;
}

const empty = {
  name: "",
  description: "",
  sessions_count: 10,
  price_ils: 9,
  active: true,
  display_order: 0,
};

export default function PackagesTab({ password }: { password: string }) {
  const [packs, setPacks] = useState<Pack[]>([]);
  const [purchases, setPurchases] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<typeof empty>(empty);

  const load = async () => {
    setLoading(true);
    try {
      const [a, b] = await Promise.all([
        adminCall<{ packages: Pack[] }>(password, "packages.list"),
        adminCall<{ purchases: any[] }>(password, "packagePurchases.list"),
      ]);
      setPacks(a.packages);
      setPurchases(b.purchases);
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
    if (!form.name.trim()) return toast.error("הזן שם");
    setSaving(true);
    try {
      await adminCall(password, "packages.upsert", form);
      toast.success("נשמר");
      setForm(empty);
      load();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  const del = async (id: string) => {
    if (!confirm("למחוק את הכרטיסייה?")) return;
    try {
      await adminCall(password, "packages.delete", { id });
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
          <PackageIcon className="h-5 w-5 text-primary" />
          כרטיסייה חדשה
        </div>
        <div>
          <Label>שם *</Label>
          <Input
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="כרטיסיית 10 סשנים"
            required
          />
        </div>
        <div>
          <Label>תיאור</Label>
          <Input
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="חוסכים 20%!"
          />
        </div>
        <div>
          <Label>כמות סשנים *</Label>
          <Input
            type="number"
            min={1}
            value={form.sessions_count}
            onChange={(e) => setForm({ ...form, sessions_count: Number(e.target.value) })}
            required
          />
        </div>
        <div>
          <Label>מחיר ב-₪ *</Label>
          <Input
            type="number"
            min={0}
            value={form.price_ils}
            onChange={(e) => setForm({ ...form, price_ils: Number(e.target.value) })}
            required
          />
        </div>
        <div className="flex items-center gap-3">
          <Switch
            checked={form.active}
            onCheckedChange={(v) => setForm({ ...form, active: v })}
          />
          <Label className="cursor-pointer">פעיל</Label>
        </div>
        <div>
          <Label>סדר תצוגה</Label>
          <Input
            type="number"
            value={form.display_order}
            onChange={(e) => setForm({ ...form, display_order: Number(e.target.value) })}
          />
        </div>
        <div className="md:col-span-2">
          <Button type="submit" variant="racing" disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            צור כרטיסייה
          </Button>
        </div>
      </form>

      <div>
        <h3 className="font-display text-xl uppercase mb-3">כרטיסיות קיימות</h3>
        <div className="bg-card border border-border overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-secondary/50 font-racing uppercase tracking-wider text-xs">
                <th className="p-3 text-right">שם</th>
                <th className="p-3 text-right">סשנים</th>
                <th className="p-3 text-right">מחיר</th>
                <th className="p-3 text-right">סטטוס</th>
                <th className="p-3"></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className="p-6 text-center"><Loader2 className="h-4 w-4 animate-spin inline" /></td></tr>
              ) : packs.length === 0 ? (
                <tr><td colSpan={5} className="p-6 text-center text-muted-foreground">אין כרטיסיות עדיין</td></tr>
              ) : (
                packs.map((p) => (
                  <tr key={p.id} className="border-b border-border/50 last:border-b-0">
                    <td className="p-3 font-display">{p.name}</td>
                    <td className="p-3">{p.sessions_count}</td>
                    <td className="p-3 text-gradient font-display">{p.price_ils} ₪</td>
                    <td className="p-3">
                      <span className={`text-xs px-2 py-0.5 border ${p.active ? "border-accent text-accent" : "border-muted-foreground text-muted-foreground"}`}>
                        {p.active ? "פעיל" : "כבוי"}
                      </span>
                    </td>
                    <td className="p-3">
                      <Button variant="ghostDark" size="icon" onClick={() => del(p.id)}>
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

      <div>
        <h3 className="font-display text-xl uppercase mb-3">רכישות אחרונות</h3>
        <div className="bg-card border border-border overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-secondary/50 font-racing uppercase tracking-wider text-xs">
                <th className="p-3 text-right">לקוח</th>
                <th className="p-3 text-right">כרטיסייה</th>
                <th className="p-3 text-right">יתרה</th>
                <th className="p-3 text-right">תשלום</th>
                <th className="p-3 text-right">סטטוס</th>
              </tr>
            </thead>
            <tbody>
              {purchases.length === 0 ? (
                <tr><td colSpan={5} className="p-6 text-center text-muted-foreground">אין רכישות עדיין</td></tr>
              ) : (
                purchases.map((p) => (
                  <tr key={p.id} className="border-b border-border/50 last:border-b-0">
                    <td className="p-3">{p.customer_name ?? p.customer_email ?? "—"}</td>
                    <td className="p-3">{p.packages?.name ?? "—"}</td>
                    <td className="p-3 font-display">{p.sessions_total - p.sessions_used}/{p.sessions_total}</td>
                    <td className="p-3">{p.amount_paid_ils} ₪</td>
                    <td className="p-3 text-xs">{p.status}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
