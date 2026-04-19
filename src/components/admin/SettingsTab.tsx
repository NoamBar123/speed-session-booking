import { useEffect, useState } from "react";
import { Loader2, Save, Settings as SettingsIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { adminCall } from "@/lib/adminApi";

export default function SettingsTab({ password }: { password: string }) {
  const [price, setPrice] = useState<number>(100);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const data = await adminCall<{ settings: Record<string, any> }>(password, "settings.get");
        const v = data.settings.session_price_ils;
        setPrice(typeof v === "number" ? v : Number(v) || 100);
      } catch (e: any) {
        toast.error(e.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [password]);

  const save = async () => {
    setSaving(true);
    try {
      await adminCall(password, "settings.set", {
        key: "session_price_ils",
        value: Number(price),
      });
      toast.success("המחיר עודכן");
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="text-center p-8"><Loader2 className="h-6 w-6 animate-spin inline" /></div>;

  return (
    <div className="space-y-6 max-w-md">
      <div className="bg-card border border-border p-6 space-y-4">
        <div className="flex items-center gap-2 font-display text-lg uppercase">
          <SettingsIcon className="h-5 w-5 text-primary" />
          מחירים
        </div>
        <div>
          <Label>מחיר סשן בודד (₪)</Label>
          <Input
            type="number"
            min={1}
            value={price}
            onChange={(e) => setPrice(Number(e.target.value))}
          />
          <p className="text-xs text-muted-foreground mt-1">
            השינוי יחול על הזמנות חדשות. כרגע: <strong>{price} ₪</strong> לסשן.
          </p>
        </div>
        <Button variant="racing" onClick={save} disabled={saving}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          שמור
        </Button>
      </div>
    </div>
  );
}
