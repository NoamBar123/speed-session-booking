import { useEffect, useState } from "react";
import { Lock, LogOut, Loader2, Calendar, Tag, Package, Ban, Users, BarChart3, Settings, Mail, Gift } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { adminCall } from "@/lib/adminApi";
import BookingsTab from "@/components/admin/BookingsTab";
import CouponsTab from "@/components/admin/CouponsTab";
import PackagesTab from "@/components/admin/PackagesTab";
import BlocksTab from "@/components/admin/BlocksTab";
import CustomersTab from "@/components/admin/CustomersTab";
import StatsTab from "@/components/admin/StatsTab";
import SettingsTab from "@/components/admin/SettingsTab";
import NewsletterTab from "@/components/admin/NewsletterTab";
import GiftCardsTab from "@/components/admin/GiftCardsTab";

const PASSWORD_KEY = "drs_admin_pwd";

const Admin = () => {
  // We do NOT trust any local state for auth — every render checks the password
  // against the server. The `authed` flag is only a UI hint that we got a 200
  // back at least once; every API call re-validates server-side anyway.
  const [password, setPassword] = useState<string>(() => sessionStorage.getItem(PASSWORD_KEY) ?? "");
  const [authed, setAuthed] = useState<boolean>(false);
  const [pwInput, setPwInput] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [tab, setTab] = useState("bookings");

  // Verify the stored password on mount AND whenever it changes.
  useEffect(() => {
    if (!password) {
      setAuthed(false);
      return;
    }
    setVerifying(true);
    setAuthed(false); // reset until server confirms
    let cancelled = false;
    (async () => {
      try {
        await adminCall(password, "stats.overview");
        if (!cancelled) setAuthed(true);
      } catch (e: any) {
        if (cancelled) return;
        sessionStorage.removeItem(PASSWORD_KEY);
        setPassword("");
        setAuthed(false);
        if (e.code === "UNAUTHORIZED") toast.error("סיסמה שגויה");
        else toast.error(e.message || "שגיאת אימות");
      } finally {
        if (!cancelled) setVerifying(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [password]);

  const submitPassword = (e: React.FormEvent) => {
    e.preventDefault();
    const pw = pwInput.trim();
    if (!pw) return;
    sessionStorage.setItem(PASSWORD_KEY, pw);
    setPassword(pw);
    setPwInput("");
  };

  const logout = () => {
    sessionStorage.removeItem(PASSWORD_KEY);
    setPassword("");
    setAuthed(false);
    setPwInput("");
  };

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
            <Button type="submit" variant="racing" size="lg" className="w-full" disabled={verifying}>
              {verifying && <Loader2 className="h-4 w-4 animate-spin" />}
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
          <Button variant="ghostDark" size="sm" onClick={logout}>
            <LogOut className="h-4 w-4" />
            התנתק
          </Button>
        </div>
      </header>

      <main className="flex-1 container py-6">
        <Tabs value={tab} onValueChange={setTab} className="space-y-6">
          <TabsList className="w-full overflow-x-auto justify-start h-auto flex-wrap p-1 bg-card border border-border">
            <TabsTrigger value="bookings" className="gap-1.5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground font-racing uppercase tracking-wider text-xs">
              <Calendar className="h-3.5 w-3.5" />
              הזמנות
            </TabsTrigger>
            <TabsTrigger value="stats" className="gap-1.5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground font-racing uppercase tracking-wider text-xs">
              <BarChart3 className="h-3.5 w-3.5" />
              סטטיסטיקות
            </TabsTrigger>
            <TabsTrigger value="customers" className="gap-1.5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground font-racing uppercase tracking-wider text-xs">
              <Users className="h-3.5 w-3.5" />
              לקוחות
            </TabsTrigger>
            <TabsTrigger value="coupons" className="gap-1.5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground font-racing uppercase tracking-wider text-xs">
              <Tag className="h-3.5 w-3.5" />
              קופונים
            </TabsTrigger>
            <TabsTrigger value="packages" className="gap-1.5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground font-racing uppercase tracking-wider text-xs">
              <Package className="h-3.5 w-3.5" />
              כרטיסיות
            </TabsTrigger>
            <TabsTrigger value="blocks" className="gap-1.5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground font-racing uppercase tracking-wider text-xs">
              <Ban className="h-3.5 w-3.5" />
              חסימות
            </TabsTrigger>
            <TabsTrigger value="giftcards" className="gap-1.5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground font-racing uppercase tracking-wider text-xs">
              <Gift className="h-3.5 w-3.5" />
              גיפט קארד
            </TabsTrigger>
            <TabsTrigger value="newsletter" className="gap-1.5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground font-racing uppercase tracking-wider text-xs">
              <Mail className="h-3.5 w-3.5" />
              מועדון
            </TabsTrigger>
            <TabsTrigger value="settings" className="gap-1.5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground font-racing uppercase tracking-wider text-xs">
              <Settings className="h-3.5 w-3.5" />
              הגדרות
            </TabsTrigger>
          </TabsList>

          <TabsContent value="bookings"><BookingsTab password={password} /></TabsContent>
          <TabsContent value="stats"><StatsTab password={password} /></TabsContent>
          <TabsContent value="customers"><CustomersTab password={password} /></TabsContent>
          <TabsContent value="coupons"><CouponsTab password={password} /></TabsContent>
          <TabsContent value="packages"><PackagesTab password={password} /></TabsContent>
            <TabsContent value="blocks"><BlocksTab password={password} /></TabsContent>
            <TabsContent value="giftcards"><GiftCardsTab password={password} /></TabsContent>
            <TabsContent value="newsletter"><NewsletterTab password={password} /></TabsContent>
          <TabsContent value="settings"><SettingsTab password={password} /></TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default Admin;
