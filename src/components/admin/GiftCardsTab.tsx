import { useEffect, useState } from "react";
import { format } from "date-fns";
import { Gift, Loader2, Plus, X, Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { adminCall } from "@/lib/adminApi";

interface GiftCard {
  id: string;
  code: string;
  package_snapshot: { name: string; sessions_count: number; price_ils: number };
  buyer_name: string;
  buyer_email: string | null;
  buyer_phone: string | null;
  recipient_name: string | null;
  recipient_email: string | null;
  amount_paid_ils: number;
  payment_status: string;
  status: string;
  created_at: string;
  expires_at: string | null;
  redeemed_at: string | null;
}

interface Pack {
  id: string;
  name: string;
  sessions_count: number;
  price_ils: number;
  active?: boolean;
}

const emptyForm = {
  mode: "package" as "package" | "custom",
  package_id: "",
  custom_sessions: 1,
  custom_price_ils: 0,
  custom_name: "",
  buyer_name: "",
  buyer_email: "",
  buyer_phone: "",
  recipient_name: "",
  recipient_email: "",
  personal_message: "",
  mark_paid: true,
};

const statusBadge = (s: string) => {
  if (s === "active") return <Badge className="bg-accent text-accent-foreground">פעיל</Badge>;
  if (s === "redeemed") return <Badge variant="secondary">מומש</Badge>;
  if (s === "cancelled") return <Badge variant="destructive">בוטל</Badge>;
  return <Badge variant="outline">{s}</Badge>;
};

const payBadge = (s: string) => {
  if (s === "paid") return <Badge className="bg-accent text-accent-foreground">שולם</Badge>;
  if (s === "pending") return <Badge variant="outline">ממתין</Badge>;
  return <Badge variant="outline">{s}</Badge>;
};

export default function GiftCardsTab({ password }: { password: string }) {
  const [cards, setCards] = useState<GiftCard[]>([]);
  const [packs, setPacks] = useState<Pack[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const load = async () => {
    setLoading(true);
    try {
      const [a, b] = await Promise.all([
        adminCall<{ giftcards: GiftCard[] }>(password, "giftcards.list"),
        adminCall<{ packages: Pack[] }>(password, "packages.list"),
      ]);
      setCards(a.giftcards);
      setPacks(b.packages.filter((p) => p.active !== false));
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
    if (!form.buyer_name.trim()) return toast.error("שם הקונה חובה");
    if (form.mode === "package" && !form.package_id) return toast.error("בחר חבילה");
    if (form.mode === "custom") {
      if (!form.custom_sessions || form.custom_sessions < 1) return toast.error("כמות סשנים חייבת להיות לפחות 1");
      if (form.custom_price_ils < 0) return toast.error("מחיר לא תקין");
    }
    setSaving(true);
    try {
      const payload =
        form.mode === "package"
          ? {
              package_id: form.package_id,
              buyer_name: form.buyer_name,
              buyer_email: form.buyer_email,
              buyer_phone: form.buyer_phone,
              recipient_name: form.recipient_name,
              recipient_email: form.recipient_email,
              personal_message: form.personal_message,
              mark_paid: form.mark_paid,
            }
          : {
              custom_sessions: form.custom_sessions,
              custom_price_ils: form.custom_price_ils,
              custom_name: form.custom_name,
              buyer_name: form.buyer_name,
              buyer_email: form.buyer_email,
              buyer_phone: form.buyer_phone,
              recipient_name: form.recipient_name,
              recipient_email: form.recipient_email,
              personal_message: form.personal_message,
              mark_paid: form.mark_paid,
            };
      const res = await adminCall<{ card: GiftCard }>(password, "giftcards.create", payload);
      toast.success(`כרטיס נוצר: ${res.card.code}`);
      navigator.clipboard?.writeText(res.card.code).catch(() => {});
      setOpen(false);
      setForm(emptyForm);
      load();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  const cancel = async (id: string) => {
    if (!confirm("לבטל את הכרטיס?")) return;
    try {
      await adminCall(password, "giftcards.cancel", { id });
      load();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const markPaid = async (id: string) => {
    try {
      await adminCall(password, "giftcards.markPaid", { id });
      toast.success("סומן כשולם");
      load();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const copyCode = (code: string) => {
    navigator.clipboard?.writeText(code);
    toast.success("הקוד הועתק");
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-xl uppercase flex items-center gap-2">
          <Gift className="h-5 w-5 text-primary" />
          כרטיסי מתנה
        </h3>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button variant="racing" size="sm">
              <Plus className="h-4 w-4" />
              צור כרטיס מתנה
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="font-display uppercase">כרטיס מתנה חדש</DialogTitle>
            </DialogHeader>
            <form onSubmit={submit} className="space-y-3">
              <Tabs
                value={form.mode}
                onValueChange={(v) => setForm({ ...form, mode: v as "package" | "custom" })}
              >
                <TabsList className="w-full grid grid-cols-2">
                  <TabsTrigger value="package">חבילה קיימת</TabsTrigger>
                  <TabsTrigger value="custom">כמות מותאמת</TabsTrigger>
                </TabsList>
                <TabsContent value="package" className="pt-3">
                  <Label>חבילה *</Label>
                  <Select
                    value={form.package_id}
                    onValueChange={(v) => setForm({ ...form, package_id: v })}
                  >
                    <SelectTrigger><SelectValue placeholder="בחר חבילה" /></SelectTrigger>
                    <SelectContent>
                      {packs.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.name} — {p.sessions_count} סשנים — {p.price_ils}₪
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </TabsContent>
                <TabsContent value="custom" className="pt-3 space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label>כמות סשנים *</Label>
                      <Input
                        type="number"
                        min={1}
                        max={100}
                        value={form.custom_sessions}
                        onChange={(e) => setForm({ ...form, custom_sessions: Number(e.target.value) })}
                        required
                      />
                    </div>
                    <div>
                      <Label>מחיר (₪)</Label>
                      <Input
                        type="number"
                        min={0}
                        value={form.custom_price_ils}
                        onChange={(e) => setForm({ ...form, custom_price_ils: Number(e.target.value) })}
                        placeholder="0 = מתנה"
                      />
                    </div>
                  </div>
                  <div>
                    <Label>שם להצגה (אופציונלי)</Label>
                    <Input
                      value={form.custom_name}
                      onChange={(e) => setForm({ ...form, custom_name: e.target.value })}
                      placeholder={`למשל: "${form.custom_sessions} סשנים מתנה"`}
                    />
                  </div>
                </TabsContent>
              </Tabs>
              <div>
                <Label>שם הקונה *</Label>
                <Input
                  value={form.buyer_name}
                  onChange={(e) => setForm({ ...form, buyer_name: e.target.value })}
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>אימייל קונה</Label>
                  <Input
                    type="email"
                    value={form.buyer_email}
                    onChange={(e) => setForm({ ...form, buyer_email: e.target.value })}
                  />
                </div>
                <div>
                  <Label>טלפון קונה</Label>
                  <Input
                    type="tel"
                    value={form.buyer_phone}
                    onChange={(e) => setForm({ ...form, buyer_phone: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>שם המקבל</Label>
                  <Input
                    value={form.recipient_name}
                    onChange={(e) => setForm({ ...form, recipient_name: e.target.value })}
                    placeholder="אופציונלי"
                  />
                </div>
                <div>
                  <Label>אימייל מקבל</Label>
                  <Input
                    type="email"
                    value={form.recipient_email}
                    onChange={(e) => setForm({ ...form, recipient_email: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <Label>הודעה אישית</Label>
                <Textarea
                  value={form.personal_message}
                  onChange={(e) => setForm({ ...form, personal_message: e.target.value })}
                  rows={2}
                  placeholder="מזל טוב! שתהנה מהמסלול..."
                />
              </div>
              <div className="flex items-center gap-3 p-3 bg-secondary/50 rounded-sm">
                <Switch
                  checked={form.mark_paid}
                  onCheckedChange={(v) => setForm({ ...form, mark_paid: v })}
                />
                <Label className="cursor-pointer text-sm">סמן כשולם מיידית (מתנה / קומפ)</Label>
              </div>
              <Button type="submit" variant="racing" className="w-full" disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Gift className="h-4 w-4" />}
                צור כרטיס
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="bg-card border border-border overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-secondary/50 font-racing uppercase tracking-wider text-xs">
              <th className="p-3 text-right">קוד</th>
              <th className="p-3 text-right">חבילה</th>
              <th className="p-3 text-right">קונה</th>
              <th className="p-3 text-right">מקבל</th>
              <th className="p-3 text-right">סכום</th>
              <th className="p-3 text-right">תשלום</th>
              <th className="p-3 text-right">סטטוס</th>
              <th className="p-3 text-right">תוקף</th>
              <th className="p-3"></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={9} className="p-6 text-center"><Loader2 className="h-4 w-4 animate-spin inline" /></td></tr>
            ) : cards.length === 0 ? (
              <tr><td colSpan={9} className="p-6 text-center text-muted-foreground">אין כרטיסי מתנה עדיין</td></tr>
            ) : (
              cards.map((c) => (
                <tr key={c.id} className="border-b border-border/50 last:border-b-0">
                  <td className="p-3">
                    <button
                      onClick={() => copyCode(c.code)}
                      className="font-mono text-xs flex items-center gap-1 hover:text-primary"
                      title="העתק"
                    >
                      {c.code}
                      <Copy className="h-3 w-3" />
                    </button>
                  </td>
                  <td className="p-3 text-xs">{c.package_snapshot?.name ?? "—"}</td>
                  <td className="p-3 text-xs">
                    {c.buyer_name}
                    {c.buyer_phone && <div className="text-muted-foreground">{c.buyer_phone}</div>}
                  </td>
                  <td className="p-3 text-xs">{c.recipient_name ?? "—"}</td>
                  <td className="p-3 font-display">{c.amount_paid_ils}₪</td>
                  <td className="p-3">{payBadge(c.payment_status)}</td>
                  <td className="p-3">{statusBadge(c.status)}</td>
                  <td className="p-3 text-xs text-muted-foreground">
                    {c.expires_at ? format(new Date(c.expires_at), "dd/MM/yy") : "—"}
                  </td>
                  <td className="p-3">
                    <div className="flex gap-1">
                      {c.payment_status === "pending" && (
                        <Button variant="ghostDark" size="icon" onClick={() => markPaid(c.id)} title="סמן כשולם">
                          <Check className="h-4 w-4 text-accent" />
                        </Button>
                      )}
                      {c.status === "active" && (
                        <Button variant="ghostDark" size="icon" onClick={() => cancel(c.id)} title="בטל">
                          <X className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="bg-secondary/30 border border-border p-4 text-xs text-muted-foreground">
        <strong className="text-foreground">איך זה עובד:</strong> צור כרטיס מתנה ידנית (למשל לעובד או כקומפ) או תן ללקוחות לקנות דרך עמוד ייעודי באתר. הקוד שנוצר ניתן להעברה למקבל המתנה. כשהוא נכנס לאתר עם הקוד, הוא ממיר אותו לכרטיסיית סשנים.
      </div>
    </div>
  );
}
