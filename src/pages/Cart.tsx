import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { Trash2, ShoppingCart, ArrowLeft, Loader2, CreditCard } from "lucide-react";
import { format, parse } from "date-fns";
import { he } from "date-fns/locale";
import { z } from "zod";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import TranzilaCheckout from "@/components/TranzilaCheckout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCart, STATION_META } from "@/contexts/CartContext";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const guestSchema = z.object({
  guest_name: z.string().trim().min(2, "שם מלא קצר מדי").max(100),
  guest_phone: z.string().trim().min(9, "טלפון לא תקין").max(20),
  guest_email: z.string().trim().email("אימייל לא תקין").max(255).optional().or(z.literal("")),
});

const Cart = () => {
  const { items, remove, clear, total } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [guest, setGuest] = useState({ guest_name: "", guest_phone: "", guest_email: "" });
  const [checkoutSession, setCheckoutSession] = useState<{
    checkoutId: string;
    name: string;
    phone: string;
    email?: string;
    amount: number;
  } | null>(null);

  const startCheckout = async () => {
    if (items.length === 0) return;

    let contactName = "";
    let contactPhone = "";
    let contactEmail: string | undefined = undefined;
    let guestData: { guest_name: string; guest_phone: string; guest_email: string | null } | null = null;

    if (!user) {
      try {
        const parsed = guestSchema.parse(guest);
        guestData = {
          guest_name: parsed.guest_name,
          guest_phone: parsed.guest_phone,
          guest_email: parsed.guest_email || null,
        };
        contactName = parsed.guest_name;
        contactPhone = parsed.guest_phone;
        contactEmail = parsed.guest_email || undefined;
      } catch (err: any) {
        toast.error(err?.errors?.[0]?.message || "אנא מלאו פרטי קשר");
        return;
      }
    } else {
      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name, phone, email")
        .eq("user_id", user.id)
        .maybeSingle();
      contactName = profile?.full_name || user.email || "לקוח";
      contactPhone = profile?.phone || "";
      contactEmail = profile?.email || user.email || undefined;
    }

    setSubmitting(true);

    const checkoutId = `chk_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

    const stationIndexByKey = new Map<string, number>();
    const rows: any[] = [];
    for (const i of items) {
      const used = stationIndexByKey.get(i.slotKey) ?? 0;
      const station_index = used + 1;
      stationIndexByKey.set(i.slotKey, station_index);
      rows.push({
        user_id: user?.id ?? null,
        session_date: i.date,
        session_time: i.time,
        station_type: i.stationType,
        station_index,
        price_ils: i.price,
        payment_status: "pending",
        checkout_id: checkoutId,
        ...(guestData ?? {}),
      });
    }

    const { error } = await supabase.from("bookings").insert(rows);
    setSubmitting(false);
    if (error) {
      console.error(error);
      if (error.code === "23505") {
        toast.error("אחד הסשנים נתפס בינתיים. רענן ונסה שוב.");
      } else {
        toast.error("שגיאה בהשלמת ההזמנה: " + error.message);
      }
      return;
    }

    setCheckoutSession({
      checkoutId,
      name: contactName,
      phone: contactPhone,
      email: contactEmail,
      amount: total,
    });
  };

  const handlePaid = () => {
    setCheckoutSession(null);
    clear();
    toast.success("התשלום בוצע בהצלחה! נתראה במסלול 🏁");
    navigate(user ? "/account" : "/");
  };

  const handleCancelCheckout = async () => {
    if (checkoutSession) {
      await supabase
        .from("bookings")
        .delete()
        .eq("checkout_id", checkoutSession.checkoutId)
        .eq("payment_status", "pending");
    }
    setCheckoutSession(null);
    toast.info("התשלום בוטל. הסשנים שוחררו.");
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 container py-12 max-w-3xl">
        <Link
          to="/book"
          className="inline-flex items-center gap-2 text-sm font-racing uppercase tracking-wider text-muted-foreground hover:text-primary mb-6"
        >
          <ArrowLeft className="h-4 w-4 rotate-180" />
          המשך הזמנה
        </Link>

        <h1 className="font-display text-4xl md:text-5xl uppercase mb-8">
          סל <span className="text-gradient">הקניות</span>
        </h1>

        {items.length === 0 ? (
          <div className="text-center py-20 border border-dashed border-border">
            <ShoppingCart className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground mb-6">הסל ריק</p>
            <Link to="/book">
              <Button variant="racing">בחר סשן</Button>
            </Link>
          </div>
        ) : (
          <>
            <div className="space-y-2 mb-8">
              {Object.values(
                items.reduce<Record<string, { items: typeof items; count: number }>>(
                  (acc, it) => {
                    if (!acc[it.slotKey]) acc[it.slotKey] = { items: [], count: 0 };
                    acc[it.slotKey].items.push(it);
                    acc[it.slotKey].count += 1;
                    return acc;
                  },
                  {}
                )
              ).map(({ items: groupItems, count }) => {
                const i = groupItems[0];
                const dt = parse(i.date, "yyyy-MM-dd", new Date());
                const meta = STATION_META[i.stationType];
                const groupTotal = i.price * count;
                return (
                  <div
                    key={i.slotKey}
                    className="flex items-center justify-between p-4 bg-card border border-border hover:border-primary/40 transition-colors"
                  >
                    <div>
                      <div className="font-display text-lg">
                        {format(dt, "EEEE, d בMMM", { locale: he })} · {i.time}
                      </div>
                      <div className="text-xs font-racing uppercase tracking-wider text-muted-foreground">
                        {meta.emoji} {count} עמדת {meta.label} · 30 דקות
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="font-display text-xl text-gradient">{groupTotal} ₪</div>
                      <Button
                        variant="ghostDark"
                        size="icon"
                        onClick={() => groupItems.forEach((g) => remove(g.id))}
                        aria-label="הסר"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>

            {!user && (
              <div className="bg-card border border-border p-6 mb-6 space-y-4">
                <div>
                  <div className="text-xs font-racing uppercase tracking-[0.3em] text-primary mb-1">
                    // פרטי קשר
                  </div>
                  <h2 className="font-display text-2xl uppercase">השלימו פרטים</h2>
                  <p className="text-xs text-muted-foreground mt-1 font-racing uppercase tracking-wider">
                    אין צורך בהרשמה — נחזור אליכם לאישור
                  </p>
                </div>
                <div>
                  <Label htmlFor="guest_name">שם מלא *</Label>
                  <Input
                    id="guest_name"
                    value={guest.guest_name}
                    onChange={(e) => setGuest({ ...guest, guest_name: e.target.value })}
                    maxLength={100}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="guest_phone">טלפון *</Label>
                  <Input
                    id="guest_phone"
                    type="tel"
                    value={guest.guest_phone}
                    onChange={(e) => setGuest({ ...guest, guest_phone: e.target.value })}
                    maxLength={20}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="guest_email">אימייל (אופציונלי)</Label>
                  <Input
                    id="guest_email"
                    type="email"
                    value={guest.guest_email}
                    onChange={(e) => setGuest({ ...guest, guest_email: e.target.value })}
                    maxLength={255}
                  />
                </div>
              </div>
            )}

            <div className="bg-card border-2 border-primary p-6 shadow-red">
              <div className="flex items-center justify-between mb-4">
                <span className="font-racing uppercase tracking-wider text-muted-foreground">
                  סה״כ
                </span>
                <span className="font-display text-3xl text-gradient">{total} ₪</span>
              </div>
              <Button
                variant="racing"
                size="xl"
                className="w-full"
                disabled={submitting}
                onClick={startCheckout}
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CreditCard className="h-4 w-4" />
                )}
                שלם {total} ₪
              </Button>
              <p className="text-xs text-muted-foreground text-center mt-3 font-racing uppercase tracking-wider">
                סליקה מאובטחת · טרנזילה
              </p>
            </div>
          </>
        )}
      </main>

      {checkoutSession && (
        <TranzilaCheckout
          checkoutId={checkoutSession.checkoutId}
          amountIls={checkoutSession.amount}
          contactName={checkoutSession.name}
          contactPhone={checkoutSession.phone}
          contactEmail={checkoutSession.email}
          onPaid={handlePaid}
          onCancel={handleCancelCheckout}
        />
      )}
      <Footer />
    </div>
  );
};

export default Cart;
