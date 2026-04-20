import { useEffect, useState } from "react";
import {
  Mail,
  Users,
  Send,
  Plus,
  Trash2,
  Loader2,
  Calendar as CalendarIcon,
  RefreshCw,
  Edit2,
  Clock,
  Check,
  X,
  AlertCircle,
} from "lucide-react";
import { format } from "date-fns";
import { he } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { toast } from "sonner";
import { adminCall } from "@/lib/adminApi";

interface Subscriber {
  id: string;
  email: string;
  full_name: string | null;
  status: string;
  source: string | null;
  subscribed_at: string;
  unsubscribed_at: string | null;
}

interface Campaign {
  id: string;
  subject: string;
  body_html: string;
  body_text: string | null;
  status: string;
  scheduled_for: string | null;
  sent_at: string | null;
  recipients_total: number;
  recipients_sent: number;
  recipients_failed: number;
  created_at: string;
}

const STATUS_LABEL: Record<string, string> = {
  draft: "טיוטה",
  scheduled: "מתוזמן",
  sending: "נשלח כעת",
  sent: "נשלח",
  failed: "נכשל",
};

const STATUS_COLOR: Record<string, string> = {
  draft: "border-muted-foreground text-muted-foreground",
  scheduled: "border-accent text-accent",
  sending: "border-primary text-primary",
  sent: "border-accent text-accent",
  failed: "border-destructive text-destructive",
};

export default function NewsletterTab({ password }: { password: string }) {
  const [tab, setTab] = useState("campaigns");
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [activeCount, setActiveCount] = useState(0);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(false);

  const [newSubOpen, setNewSubOpen] = useState(false);
  const [newSub, setNewSub] = useState({ email: "", full_name: "" });

  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<Partial<Campaign> | null>(null);
  const [scheduleDate, setScheduleDate] = useState("");
  const [scheduleTime, setScheduleTime] = useState("");

  const fetchSubs = async () => {
    try {
      const data = await adminCall<{
        subscribers: Subscriber[];
        active_count: number;
      }>(password, "newsletter.subscribers.list");
      setSubscribers(data.subscribers ?? []);
      setActiveCount(data.active_count ?? 0);
    } catch (e: any) {
      toast.error(e.message || "שגיאה");
    }
  };

  const fetchCampaigns = async () => {
    try {
      const data = await adminCall<{ campaigns: Campaign[] }>(
        password,
        "newsletter.campaigns.list",
      );
      setCampaigns(data.campaigns ?? []);
    } catch (e: any) {
      toast.error(e.message || "שגיאה");
    }
  };

  const refresh = async () => {
    setLoading(true);
    try {
      await Promise.all([fetchSubs(), fetchCampaigns()]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addSub = async () => {
    if (!newSub.email.trim()) return;
    try {
      await adminCall(password, "newsletter.subscribers.add", newSub);
      toast.success("נוסף לרשימה");
      setNewSub({ email: "", full_name: "" });
      setNewSubOpen(false);
      fetchSubs();
    } catch (e: any) {
      toast.error(e.message || "שגיאה");
    }
  };

  const deleteSub = async (id: string) => {
    if (!confirm("למחוק את המנוי?")) return;
    try {
      await adminCall(password, "newsletter.subscribers.delete", { id });
      fetchSubs();
    } catch (e: any) {
      toast.error(e.message || "שגיאה");
    }
  };

  const toggleSub = async (s: Subscriber) => {
    const status = s.status === "active" ? "unsubscribed" : "active";
    try {
      await adminCall(password, "newsletter.subscribers.toggle", { id: s.id, status });
      fetchSubs();
    } catch (e: any) {
      toast.error(e.message || "שגיאה");
    }
  };

  const openNewCampaign = () => {
    setEditing({ subject: "", body_html: "", body_text: "" });
    setScheduleDate("");
    setScheduleTime("");
    setEditorOpen(true);
  };

  const openEditCampaign = (c: Campaign) => {
    setEditing(c);
    if (c.scheduled_for) {
      const d = new Date(c.scheduled_for);
      setScheduleDate(format(d, "yyyy-MM-dd"));
      setScheduleTime(format(d, "HH:mm"));
    } else {
      setScheduleDate("");
      setScheduleTime("");
    }
    setEditorOpen(true);
  };

  const saveCampaign = async (status: "draft" | "scheduled") => {
    if (!editing?.subject?.trim() || !editing?.body_html?.trim()) {
      toast.error("חסרים כותרת ותוכן");
      return;
    }
    let scheduled_for: string | null = null;
    if (status === "scheduled") {
      if (!scheduleDate || !scheduleTime) {
        toast.error("בחרו תאריך ושעה לתזמון");
        return;
      }
      const dt = new Date(`${scheduleDate}T${scheduleTime}:00`);
      if (dt.getTime() < Date.now() - 60_000) {
        toast.error("התזמון בעבר");
        return;
      }
      scheduled_for = dt.toISOString();
    }
    try {
      await adminCall(password, "newsletter.campaigns.upsert", {
        id: editing.id,
        subject: editing.subject,
        body_html: editing.body_html,
        body_text: editing.body_text || null,
        scheduled_for,
        status,
      });
      toast.success(status === "scheduled" ? "תוזמן לשליחה" : "נשמר כטיוטה");
      setEditorOpen(false);
      fetchCampaigns();
    } catch (e: any) {
      toast.error(e.message || "שגיאה");
    }
  };

  const sendNow = async (id: string) => {
    if (!confirm(`לשלוח את הקמפיין ל-${activeCount} מנויים פעילים עכשיו?`)) return;
    try {
      await adminCall(password, "newsletter.campaigns.send", { id });
      toast.success("השליחה החלה — תתעדכן כעת ברשימה");
      setTimeout(fetchCampaigns, 1500);
    } catch (e: any) {
      toast.error(e.message || "שגיאה בשליחה");
    }
  };

  const deleteCampaign = async (id: string) => {
    if (!confirm("למחוק את הקמפיין?")) return;
    try {
      await adminCall(password, "newsletter.campaigns.delete", { id });
      fetchCampaigns();
    } catch (e: any) {
      toast.error(e.message || "שגיאה");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2 text-sm font-racing uppercase tracking-wider text-muted-foreground">
          <Mail className="h-4 w-4" />
          מועדון חברים
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghostDark" size="sm" onClick={refresh} disabled={loading}>
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            רענן
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        <div className="bg-card border border-border p-4">
          <div className="text-[10px] font-racing uppercase tracking-widest text-muted-foreground">
            מנויים פעילים
          </div>
          <div className="font-display text-2xl mt-1 text-gradient">{activeCount}</div>
        </div>
        <div className="bg-card border border-border p-4">
          <div className="text-[10px] font-racing uppercase tracking-widest text-muted-foreground">
            סה"כ ברשימה
          </div>
          <div className="font-display text-2xl mt-1">{subscribers.length}</div>
        </div>
        <div className="bg-card border border-border p-4">
          <div className="text-[10px] font-racing uppercase tracking-widest text-muted-foreground">
            קמפיינים נשלחו
          </div>
          <div className="font-display text-2xl mt-1">
            {campaigns.filter((c) => c.status === "sent").length}
          </div>
        </div>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="bg-card border border-border">
          <TabsTrigger
            value="campaigns"
            className="font-racing uppercase tracking-wider text-xs gap-1.5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
          >
            <Send className="h-3.5 w-3.5" /> קמפיינים
          </TabsTrigger>
          <TabsTrigger
            value="subscribers"
            className="font-racing uppercase tracking-wider text-xs gap-1.5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
          >
            <Users className="h-3.5 w-3.5" /> מנויים
          </TabsTrigger>
        </TabsList>

        <TabsContent value="campaigns" className="space-y-3 mt-4">
          <Button variant="racing" onClick={openNewCampaign}>
            <Plus className="h-4 w-4" /> קמפיין חדש
          </Button>

          {campaigns.length === 0 ? (
            <div className="text-center text-muted-foreground py-12 border border-dashed border-border">
              עדיין אין קמפיינים
            </div>
          ) : (
            <div className="space-y-2">
              {campaigns.map((c) => (
                <div
                  key={c.id}
                  className="bg-card border border-border p-4 hover:border-primary/40 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <Badge variant="outline" className={`text-[10px] ${STATUS_COLOR[c.status]}`}>
                          {STATUS_LABEL[c.status] || c.status}
                        </Badge>
                        {c.scheduled_for && c.status === "scheduled" && (
                          <span className="text-xs text-muted-foreground flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {format(new Date(c.scheduled_for), "d בMMM HH:mm", { locale: he })}
                          </span>
                        )}
                        {c.sent_at && (
                          <span className="text-xs text-muted-foreground">
                            נשלח {format(new Date(c.sent_at), "d/M HH:mm")}
                          </span>
                        )}
                      </div>
                      <div className="font-display text-base truncate">{c.subject}</div>
                      {c.status === "sent" && (
                        <div className="text-xs text-muted-foreground mt-1">
                          ✓ {c.recipients_sent}/{c.recipients_total} נשלחו
                          {c.recipients_failed > 0 && (
                            <span className="text-destructive"> · {c.recipients_failed} נכשלו</span>
                          )}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {(c.status === "draft" || c.status === "scheduled" || c.status === "failed") && (
                        <>
                          <Button variant="ghostDark" size="icon" onClick={() => openEditCampaign(c)}>
                            <Edit2 className="h-3.5 w-3.5" />
                          </Button>
                          <Button variant="ghostDark" size="icon" onClick={() => sendNow(c.id)} title="שלח עכשיו">
                            <Send className="h-3.5 w-3.5" />
                          </Button>
                        </>
                      )}
                      {c.status !== "sending" && (
                        <Button variant="ghostDark" size="icon" onClick={() => deleteCampaign(c.id)}>
                          <Trash2 className="h-3.5 w-3.5 text-destructive" />
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="subscribers" className="space-y-3 mt-4">
          <Button variant="racing" onClick={() => setNewSubOpen(true)}>
            <Plus className="h-4 w-4" /> הוסף מנוי
          </Button>

          {subscribers.length === 0 ? (
            <div className="text-center text-muted-foreground py-12 border border-dashed border-border">
              עדיין אין מנויים
            </div>
          ) : (
            <div className="bg-card border border-border overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-secondary/50 border-b border-border">
                  <tr>
                    <th className="text-right p-2 font-racing uppercase text-xs tracking-wider">אימייל</th>
                    <th className="text-right p-2 font-racing uppercase text-xs tracking-wider">שם</th>
                    <th className="text-right p-2 font-racing uppercase text-xs tracking-wider">סטטוס</th>
                    <th className="text-right p-2 font-racing uppercase text-xs tracking-wider">הצטרף</th>
                    <th className="text-right p-2 font-racing uppercase text-xs tracking-wider">מקור</th>
                    <th className="p-2"></th>
                  </tr>
                </thead>
                <tbody>
                  {subscribers.map((s) => (
                    <tr key={s.id} className="border-b border-border/50 last:border-b-0">
                      <td className="p-2 text-xs">{s.email}</td>
                      <td className="p-2 text-xs">{s.full_name || "—"}</td>
                      <td className="p-2">
                        <Badge
                          variant="outline"
                          className={`text-[10px] cursor-pointer ${
                            s.status === "active"
                              ? "border-accent text-accent"
                              : "border-muted-foreground text-muted-foreground"
                          }`}
                          onClick={() => toggleSub(s)}
                        >
                          {s.status === "active" ? "פעיל" : "מבוטל"}
                        </Badge>
                      </td>
                      <td className="p-2 text-xs text-muted-foreground">
                        {format(new Date(s.subscribed_at), "d/M/yy")}
                      </td>
                      <td className="p-2 text-xs text-muted-foreground">{s.source || "—"}</td>
                      <td className="p-2 text-left">
                        <Button variant="ghostDark" size="icon" onClick={() => deleteSub(s.id)}>
                          <Trash2 className="h-3.5 w-3.5 text-destructive" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* New subscriber dialog */}
      <Dialog open={newSubOpen} onOpenChange={setNewSubOpen}>
        <DialogContent dir="rtl">
          <DialogHeader>
            <DialogTitle className="font-display uppercase">הוסף מנוי ידנית</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>אימייל *</Label>
              <Input
                type="email"
                value={newSub.email}
                onChange={(e) => setNewSub({ ...newSub, email: e.target.value })}
                maxLength={255}
              />
            </div>
            <div>
              <Label>שם (אופציונלי)</Label>
              <Input
                value={newSub.full_name}
                onChange={(e) => setNewSub({ ...newSub, full_name: e.target.value })}
                maxLength={100}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghostDark" onClick={() => setNewSubOpen(false)}>
              ביטול
            </Button>
            <Button variant="racing" onClick={addSub} disabled={!newSub.email.trim()}>
              <Plus className="h-4 w-4" /> הוסף
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Campaign editor */}
      <Dialog open={editorOpen} onOpenChange={setEditorOpen}>
        <DialogContent dir="rtl" className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display uppercase">
              {editing?.id ? "עריכת קמפיין" : "קמפיין חדש"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="bg-accent/10 border border-accent/40 p-3 text-xs flex gap-2">
              <AlertCircle className="h-4 w-4 text-accent shrink-0" />
              <div>
                ההודעה תישלח ל-<strong>{activeCount}</strong> מנויים פעילים. כפתור הסרה
                מהרשימה יתווסף אוטומטית בתחתית כל מייל.
              </div>
            </div>

            <div>
              <Label>כותרת המייל *</Label>
              <Input
                value={editing?.subject || ""}
                onChange={(e) => setEditing({ ...editing, subject: e.target.value })}
                maxLength={200}
                placeholder="למשל: 20% הנחה לכבוד הקיץ 🏎️"
              />
            </div>

            <div>
              <Label>תוכן המייל (HTML או טקסט) *</Label>
              <Textarea
                value={editing?.body_html || ""}
                onChange={(e) => setEditing({ ...editing, body_html: e.target.value })}
                rows={10}
                placeholder={`<h2>היי חברים!</h2>\n<p>החודש אנחנו מעניקים לכם 20% הנחה...</p>\n<p><a href="https://drssim.co.il/book">להזמנה</a></p>`}
                className="font-mono text-xs"
              />
              <div className="text-xs text-muted-foreground mt-1">
                ניתן להשתמש בתגיות HTML פשוטות: &lt;h2&gt;, &lt;p&gt;, &lt;a href=""&gt;, &lt;strong&gt;
              </div>
            </div>

            <div className="border-t border-border pt-3">
              <Label className="flex items-center gap-1 mb-2">
                <CalendarIcon className="h-3.5 w-3.5" />
                תזמון (אופציונלי)
              </Label>
              <div className="grid grid-cols-2 gap-2">
                <Input
                  type="date"
                  value={scheduleDate}
                  onChange={(e) => setScheduleDate(e.target.value)}
                  min={format(new Date(), "yyyy-MM-dd")}
                />
                <Input
                  type="time"
                  value={scheduleTime}
                  onChange={(e) => setScheduleTime(e.target.value)}
                />
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                השאירו ריק לשמירה כטיוטה / שליחה ידנית
              </p>
            </div>
          </div>
          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button variant="ghostDark" onClick={() => setEditorOpen(false)} className="w-full sm:w-auto">
              <X className="h-4 w-4" /> ביטול
            </Button>
            <Button
              variant="racing-outline"
              onClick={() => saveCampaign("draft")}
              className="w-full sm:w-auto"
            >
              <Check className="h-4 w-4" /> שמור כטיוטה
            </Button>
            {scheduleDate && scheduleTime && (
              <Button variant="racing" onClick={() => saveCampaign("scheduled")} className="w-full sm:w-auto">
                <Clock className="h-4 w-4" /> תזמן שליחה
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
