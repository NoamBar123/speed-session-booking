import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Trash2, ShoppingCart, ArrowLeft, ArrowRight, Loader2, CreditCard, Tag, X, Check, MessageSquare, Gift } from "lucide-react";
import { format, parse } from "date-fns";
import { he as heLocale, enUS } from "date-fns/locale";
import { z } from "zod";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import TranzilaCheckout from "@/components/TranzilaCheckout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useCart, STATION_META } from "@/contexts/CartContext";
import { useStationLabel } from "@/lib/stationLabel";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface AppliedCoupon {
  code: string;
  discount_percent: number;
}

interface AppliedGiftCard {
  id: string;
  code: string;
  sessions_remaining: number;
  package_name: string | null;
}

const Cart = () => {
  const { t, i18n } = useTranslation();
  const isRtl = i18n.language?.startsWith("he");
  const dateLocale = isRtl ? heLocale : enUS;
  const stLabel = useStationLabel();
  const { items, remove, clear, total } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [guest, setGuest] = useState({ guest_name: "", guest_phone: "", guest_email: "" });
  const [couponInput, setCouponInput] = useState("");
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [coupon, setCoupon] = useState<AppliedCoupon | null>(null);
  const [giftCardInput, setGiftCardInput] = useState("");
  const [applyingGiftCard, setApplyingGiftCard] = useState(false);
  const [giftCard, setGiftCard] = useState<AppliedGiftCard | null>(null);
  const [notes, setNotes] = useState("");
  const [checkoutSession, setCheckoutSession] = useState<{
    checkoutId: string;
    name: string;
    phone: string;
    email?: string;
    amount: number;
    couponCode: string | null;
    giftCardCode: string | null;
    notes: string | null;
    items: Array<{ date: string; time: string; stationType: string; price: number }>;
    userId: string | null;
  } | null>(null);

  const guestSchema = z.object({
    guest_name: z.string().trim().min(2, t("cart.nameShort")).max(100),
    guest_phone: z.string().trim().min(9, t("cart.phoneInvalid")).max(20),
    guest_email: z.string().trim().email(t("cart.emailInvalid")).max(255).optional().or(z.literal("")),
  });

  const discount = coupon ? Math.floor((total * coupon.discount_percent) / 100) : 0;
  const afterCoupon = Math.max(0, total - discount);

  const giftCardSessionsUsed = giftCard
    ? Math.min(giftCard.sessions_remaining, items.length)
    : 0;
  const giftCardDiscount = (() => {
    if (!giftCard || items.length === 0) return 0;
    const couponMult = total > 0 ? afterCoupon / total : 1;
    const prices = items.map((i) => i.price).sort((a, b) => b - a);
    return prices
      .slice(0, giftCardSessionsUsed)
      .reduce((s, p) => s + Math.round(p * couponMult), 0);
  })();
  const finalTotal = Math.max(0, afterCoupon - giftCardDiscount);

  const applyCoupon = async () => {
    const code = couponInput.trim();
    if (!code) return;
    setApplyingCoupon(true);
    try {
      const { data, error } = await supabase.functions.invoke("validate-coupon", {
        body: { code, email: guest.guest_email || undefined },
      });
      if (error || !data?.valid) {
        toast.error(data?.reason || t("cart.couponInvalid"));
        setCoupon(null);
        return;
      }
      setCoupon({ code: data.code, discount_percent: data.discount_percent });
      toast.success(t("cart.couponApplied", { n: data.discount_percent }));
    } finally {
      setApplyingCoupon(false);
    }
  };

  const applyGiftCard = async () => {
    const code = giftCardInput.trim();
    if (!code) return;
    setApplyingGiftCard(true);
    try {
      const { data, error } = await supabase.functions.invoke("giftcard-validate", {
        body: { code },
      });
      if (error || !data?.valid) {
        toast.error(data?.reason || t("cart.giftcardInvalid"));
        setGiftCard(null);
        return;
      }
      setGiftCard({
        id: data.card.id,
        code: data.card.code,
        sessions_remaining: data.card.sessions_remaining,
        package_name: data.card.package_name,
      });
      toast.success(t("cart.giftcardApplied", { n: data.card.sessions_remaining }));
    } finally {
      setApplyingGiftCard(false);
    }
  };

  const startCheckout = async () => {
    if (items.length === 0) return;

    let contactName = "";
    let contactPhone = "";
    let contactEmail: string | undefined = undefined;

    if (!user) {
      try {
        const parsed = guestSchema.parse(guest);
        contactName = parsed.guest_name;
        contactPhone = parsed.guest_phone;
        contactEmail = parsed.guest_email || undefined;
      } catch (err: any) {
        toast.error(err?.errors?.[0]?.message || t("cart.fillContact"));
        return;
      }
    } else {
      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name, phone, email")
        .eq("user_id", user.id)
        .maybeSingle();
      contactName = profile?.full_name || user.email || "Customer";
      contactPhone = profile?.phone || "";
      contactEmail = profile?.email || user.email || undefined;
    }

    setSubmitting(true);
    const checkoutId = `chk_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    const payload = items.map((i) => ({
      date: i.date,
      time: i.time,
      stationType: i.stationType,
      price: i.price,
    }));

    if (finalTotal === 0) {
      try {
        const { data, error } = await supabase.functions.invoke("tranzila-checkout", {
          body: {
            checkoutId,
            contactName,
            contactPhone,
            contactEmail,
            items: payload,
            userId: user?.id ?? null,
            couponCode: coupon?.code ?? null,
            giftCardCode: giftCard?.code ?? null,
            notes: notes.trim() || null,
          },
        });
        if (error || !data?.free) {
          const message = data?.error === "slot_blocked" || data?.error === "slot_unavailable"
            ? t("cart.slotTaken")
            : data?.error || t("cart.orderError");
          toast.error(message);
          return;
        }
        clear();
        setCoupon(null);
        setCouponInput("");
        setGiftCard(null);
        setGiftCardInput("");
        setNotes("");
        toast.success(t("cart.orderConfirmed"));
        navigate(user ? "/account" : "/");
      } finally {
        setSubmitting(false);
      }
      return;
    }

    setCheckoutSession({
      checkoutId,
      name: contactName,
      phone: contactPhone,
      email: contactEmail,
      amount: finalTotal,
      couponCode: coupon?.code ?? null,
      giftCardCode: giftCard?.code ?? null,
      notes: notes.trim() || null,
      items: payload,
      userId: user?.id ?? null,
    });
    setSubmitting(false);
  };

  const handlePaid = () => {
    setCheckoutSession(null);
    clear();
    setCoupon(null);
    setCouponInput("");
    setGiftCard(null);
    setGiftCardInput("");
    setNotes("");
    toast.success(t("cart.paymentSuccess"));
    navigate(user ? "/account" : "/");
  };

  const handleCancelCheckout = async () => {
    setCheckoutSession(null);
    toast.info(t("cart.paymentCanceled"));
  };

  const BackArrow = isRtl ? ArrowLeft : ArrowRight;

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 container py-12 max-w-3xl">
        <Link
          to="/book"
          className="inline-flex items-center gap-2 text-sm font-racing uppercase tracking-wider text-muted-foreground hover:text-primary mb-6"
        >
          <BackArrow className="h-4 w-4 rotate-180" />
          {t("cart.backToBook")}
        </Link>

        <h1 className="font-display text-4xl md:text-5xl uppercase mb-8">
          {t("cart.title1")} <span className="text-gradient">{t("cart.title2")}</span>
        </h1>

        {items.length === 0 ? (
          <div className="text-center py-20 border border-dashed border-border">
            <ShoppingCart className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground mb-6">{t("cart.empty")}</p>
            <Link to="/book">
              <Button variant="racing">{t("cart.pickSession")}</Button>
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
                        {format(dt, "EEEE, d MMM", { locale: dateLocale })} · {i.time}
                      </div>
                      <div className="text-xs font-racing uppercase tracking-wider text-muted-foreground">
                        {meta.emoji} {t("cart.perStation", { n: count, label: stLabel(i.stationType) })}
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="font-display text-xl text-gradient">{groupTotal} ₪</div>
                      <Button
                        variant="ghostDark"
                        size="icon"
                        onClick={() => groupItems.forEach((g) => remove(g.id))}
                        aria-label={t("common.remove")}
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
                    {t("cart.contactBadge")}
                  </div>
                  <h2 className="font-display text-2xl uppercase">{t("cart.contactTitle")}</h2>
                  <p className="text-xs text-muted-foreground mt-1 font-racing uppercase tracking-wider">
                    {t("cart.contactSub")}
                  </p>
                </div>
                <div>
                  <Label htmlFor="guest_name">{t("cart.fullName")}</Label>
                  <Input
                    id="guest_name"
                    value={guest.guest_name}
                    onChange={(e) => setGuest({ ...guest, guest_name: e.target.value })}
                    maxLength={100}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="guest_phone">{t("cart.phone")}</Label>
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
                  <Label htmlFor="guest_email">{t("cart.email")}</Label>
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

            <div className="bg-card border border-border p-6 mb-6">
              <div className="flex items-center gap-2 mb-3 text-sm font-racing uppercase tracking-wider text-muted-foreground">
                <Tag className="h-4 w-4" />
                {t("cart.coupon")}
              </div>
              {coupon ? (
                <div className="flex items-center justify-between bg-accent/10 border border-accent/40 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-accent" />
                    <div>
                      <div className="font-display text-base">{coupon.code}</div>
                      <div className="text-xs text-muted-foreground">
                        {t("cart.discount", { n: coupon.discount_percent, amount: discount })}
                      </div>
                    </div>
                  </div>
                  <Button
                    variant="ghostDark"
                    size="icon"
                    onClick={() => {
                      setCoupon(null);
                      setCouponInput("");
                    }}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Input
                    placeholder={t("cart.couponPlaceholder")}
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    maxLength={50}
                  />
                  <Button
                    type="button"
                    variant="racing-outline"
                    onClick={applyCoupon}
                    disabled={applyingCoupon || !couponInput.trim()}
                  >
                    {applyingCoupon ? <Loader2 className="h-4 w-4 animate-spin" /> : t("common.apply")}
                  </Button>
                </div>
              )}
            </div>

            <div className="bg-card border border-border p-6 mb-6">
              <div className="flex items-center gap-2 mb-3 text-sm font-racing uppercase tracking-wider text-muted-foreground">
                <Gift className="h-4 w-4" />
                {t("cart.giftcard")}
              </div>
              {giftCard ? (
                <div className="flex items-center justify-between bg-primary/10 border border-primary/40 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-primary" />
                    <div>
                      <div className="font-display text-base font-mono">{giftCard.code}</div>
                      <div className="text-xs text-muted-foreground">
                        {t("cart.giftcardCovers", {
                          used: giftCardSessionsUsed,
                          total: items.length,
                          amount: giftCardDiscount,
                        })}
                        {giftCard.sessions_remaining > giftCardSessionsUsed &&
                          t("cart.giftcardRemaining", {
                            n: giftCard.sessions_remaining - giftCardSessionsUsed,
                          })}
                      </div>
                    </div>
                  </div>
                  <Button
                    variant="ghostDark"
                    size="icon"
                    onClick={() => {
                      setGiftCard(null);
                      setGiftCardInput("");
                    }}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Input
                    placeholder="GIFT-XXXX-XXXX"
                    value={giftCardInput}
                    onChange={(e) => setGiftCardInput(e.target.value.toUpperCase())}
                    maxLength={50}
                    className="font-mono"
                  />
                  <Button
                    type="button"
                    variant="racing-outline"
                    onClick={applyGiftCard}
                    disabled={applyingGiftCard || !giftCardInput.trim()}
                  >
                    {applyingGiftCard ? <Loader2 className="h-4 w-4 animate-spin" /> : t("common.apply")}
                  </Button>
                </div>
              )}
            </div>

            <div className="bg-card border border-border p-6 mb-6">
              <div className="flex items-center gap-2 mb-3 text-sm font-racing uppercase tracking-wider text-muted-foreground">
                <MessageSquare className="h-4 w-4" />
                {t("cart.notes")}
              </div>
              <Textarea
                placeholder={t("cart.notesPlaceholder")}
                value={notes}
                onChange={(e) => setNotes(e.target.value.slice(0, 500))}
                maxLength={500}
                rows={3}
                className="resize-none"
              />
              <div className="text-xs text-muted-foreground mt-1 text-left font-racing">
                {notes.length}/500
              </div>
            </div>

            <div className="bg-card border-2 border-primary p-6 shadow-red space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="font-racing uppercase tracking-wider text-muted-foreground">
                  {t("cart.sum")}
                </span>
                <span className="font-display text-lg">{total} ₪</span>
              </div>
              {discount > 0 && (
                <div className="flex items-center justify-between text-sm text-accent">
                  <span className="font-racing uppercase tracking-wider">
                    {t("cart.couponLine", { code: coupon?.code })}
                  </span>
                  <span className="font-display text-lg">−{discount} ₪</span>
                </div>
              )}
              {giftCardDiscount > 0 && (
                <div className="flex items-center justify-between text-sm text-primary">
                  <span className="font-racing uppercase tracking-wider">
                    {t("cart.giftcardLine", { n: giftCardSessionsUsed })}
                  </span>
                  <span className="font-display text-lg">−{giftCardDiscount} ₪</span>
                </div>
              )}
              <div className="border-t border-border pt-3 flex items-center justify-between">
                <span className="font-racing uppercase tracking-wider text-muted-foreground">
                  {t("cart.totalToPay")}
                </span>
                <span className="font-display text-3xl text-gradient">{finalTotal} ₪</span>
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
                ) : finalTotal === 0 ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <CreditCard className="h-4 w-4" />
                )}
                {finalTotal === 0 ? t("cart.confirmFree") : t("cart.pay", { amount: finalTotal })}
              </Button>
              <p className="text-xs text-muted-foreground text-center mt-3 font-racing uppercase tracking-wider">
                {finalTotal === 0 ? t("cart.coveredByGift") : t("cart.secure")}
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
          items={checkoutSession.items}
          userId={checkoutSession.userId}
          couponCode={checkoutSession.couponCode}
          giftCardCode={checkoutSession.giftCardCode}
          notes={checkoutSession.notes}
          onPaid={handlePaid}
          onCancel={handleCancelCheckout}
          onUnavailable={() => {
            setCheckoutSession(null);
            toast.error(t("cart.slotTaken"));
          }}
        />
      )}
      <Footer />
    </div>
  );
};

export default Cart;
