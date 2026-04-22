import { useEffect, useRef, useState } from "react";
import { Loader2, ShieldCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

interface CheckoutItem {
  date: string;
  time: string;
  stationType: string;
  price: number;
}

interface Props {
  checkoutId: string;
  amountIls: number;
  contactName: string;
  contactPhone: string;
  contactEmail?: string;
  items: CheckoutItem[];
  userId: string | null;
  couponCode?: string | null;
  giftCardCode?: string | null;
  notes?: string | null;
  onPaid: () => void;
  onCancel: () => void;
  onUnavailable?: () => void;
}

const POLL_INTERVAL_MS = 3000;
const MAX_POLL_ATTEMPTS = 100; // ~5 minutes

const SecureCheckout = ({
  checkoutId,
  amountIls,
  contactName,
  contactPhone,
  contactEmail,
  items,
  userId,
  couponCode,
  giftCardCode,
  notes,
  onPaid,
  onCancel,
  onUnavailable,
}: Props) => {
  const [iframeUrl, setIframeUrl] = useState<string>("");
  const [loadError, setLoadError] = useState<string>("");
  const [iframeLoading, setIframeLoading] = useState(true);
  const pollAttemptsRef = useRef(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase.functions.invoke("tranzila-checkout", {
        body: {
          checkoutId,
          contactName,
          contactPhone,
          contactEmail,
          items,
          userId,
          couponCode: couponCode ?? null,
          giftCardCode: giftCardCode ?? null,
          notes: notes ?? null,
        },
      });
      if (cancelled) return;
      if (error || !data?.iframeUrl) {
        const msg = (data?.error || error?.message || "").toString();
        if (msg.includes("slot_unavailable") || msg.includes("slot_blocked")) {
          onUnavailable?.();
          return;
        }
        setLoadError(msg || "שגיאה בטעינת עמוד התשלום");
        return;
      }
      setIframeUrl(data.iframeUrl);
    })();
    return () => {
      cancelled = true;
    };
  }, [checkoutId, contactName, contactPhone, contactEmail, items, userId, couponCode, giftCardCode, notes, onUnavailable]);

  // Poll the bookings table to detect payment confirmation
  useEffect(() => {
    let cancelled = false;
    const interval = setInterval(async () => {
      if (cancelled) return;
      pollAttemptsRef.current += 1;
      if (pollAttemptsRef.current > MAX_POLL_ATTEMPTS) {
        clearInterval(interval);
        return;
      }
      const { data, error } = await supabase
        .from("bookings")
        .select("id")
        .eq("checkout_id", checkoutId)
        .eq("payment_status", "paid")
        .limit(1);
      if (error) return;
      if (data && data.length > 0) {
        clearInterval(interval);
        if (!cancelled) onPaid();
      }
    }, POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [checkoutId, onPaid]);

  return (
    <div className="fixed inset-0 z-50 bg-background/95 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-card border-2 border-primary shadow-red flex flex-col max-h-[95vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border bg-secondary/40">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-accent" />
            <div>
              <div className="font-display uppercase tracking-wider text-sm">
                תשלום מאובטח
              </div>
              <div className="text-xs text-muted-foreground font-racing">{amountIls} ₪</div>
            </div>
          </div>
          <Button variant="ghostDark" size="icon" onClick={onCancel} aria-label="סגור">
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Iframe */}
        <div className="relative flex-1 bg-white min-h-[520px]">
          {loadError ? (
            <div className="absolute inset-0 grid place-items-center bg-card p-6 text-center">
              <div>
                <p className="text-destructive font-racing uppercase text-sm mb-2">
                  שגיאה בטעינת תשלום
                </p>
                <p className="text-xs text-muted-foreground">{loadError}</p>
              </div>
            </div>
          ) : (
            <>
              {(iframeLoading || !iframeUrl) && (
                <div className="absolute inset-0 grid place-items-center bg-card">
                  <div className="flex flex-col items-center gap-2 text-muted-foreground">
                    <Loader2 className="h-6 w-6 animate-spin" />
                    <span className="font-racing uppercase text-xs">טוען עמוד תשלום...</span>
                  </div>
                </div>
              )}
              {iframeUrl && (
                <iframe
                  src={iframeUrl}
                  title="Secure checkout"
                  className="w-full h-full min-h-[520px] border-0"
                  onLoad={() => setIframeLoading(false)}
                  allow="payment"
                />
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-border bg-secondary/40 text-center">
          <p className="text-[10px] font-racing uppercase tracking-widest text-muted-foreground">
            סליקה מאובטחת SSL · תקן PCI-DSS · הפרטים לא נשמרים אצלנו
          </p>
        </div>
      </div>
    </div>
  );
};

export default SecureCheckout;
