import { useEffect, useMemo, useRef, useState } from "react";
import { Loader2, ShieldCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

const TRANZILA_SUPPLIER = import.meta.env.VITE_TRANZILA_SUPPLIER as string | undefined;

interface Props {
  checkoutId: string;
  amountIls: number;
  contactName: string;
  contactPhone: string;
  contactEmail?: string;
  onPaid: () => void;
  onCancel: () => void;
}

const POLL_INTERVAL_MS = 3000;
const MAX_POLL_ATTEMPTS = 100; // ~5 minutes

const TranzilaCheckout = ({
  checkoutId,
  amountIls,
  contactName,
  contactPhone,
  contactEmail,
  onPaid,
  onCancel,
}: Props) => {
  const [iframeLoading, setIframeLoading] = useState(true);
  const pollAttemptsRef = useRef(0);

  const iframeUrl = useMemo(() => {
    if (!TRANZILA_SUPPLIER) return "";
    const params = new URLSearchParams({
      sum: String(amountIls),
      currency: "1", // 1 = ILS
      cred_type: "1", // regular charge
      tranmode: "AK", // automatic capture
      lang: "il",
      // Pass our checkout_id so the notify webhook can find the bookings
      udf1: checkoutId,
      checkout_id: checkoutId,
      // Customer details
      contact: contactName,
      pdesc: `הזמנת סשן סימולטור · ${amountIls} ₪`,
    });
    if (contactEmail) params.set("email", contactEmail);
    if (contactPhone) params.set("pmntel", contactPhone);
    return `https://direct.tranzila.com/${TRANZILA_SUPPLIER}/iframenew.php?${params.toString()}`;
  }, [amountIls, checkoutId, contactName, contactPhone, contactEmail]);

  // Poll the bookings table to detect payment confirmation from Tranzila notify webhook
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
        .select("payment_status")
        .eq("checkout_id", checkoutId)
        .limit(1);
      if (error) return;
      if (data && data.length > 0 && data[0].payment_status === "paid") {
        clearInterval(interval);
        if (!cancelled) onPaid();
      }
    }, POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [checkoutId, onPaid]);

  if (!TRANZILA_SUPPLIER) {
    return (
      <div className="bg-card border-2 border-destructive p-6">
        <p className="text-destructive font-racing uppercase text-sm">
          סליקה לא מוגדרת — חסר VITE_TRANZILA_SUPPLIER
        </p>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-background/95 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-card border-2 border-primary shadow-red flex flex-col max-h-[95vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border bg-secondary/40">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-accent" />
            <div>
              <div className="font-display uppercase tracking-wider text-sm">
                תשלום מאובטח · טרנזילה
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
          {iframeLoading && (
            <div className="absolute inset-0 grid place-items-center bg-card">
              <div className="flex flex-col items-center gap-2 text-muted-foreground">
                <Loader2 className="h-6 w-6 animate-spin" />
                <span className="font-racing uppercase text-xs">טוען עמוד תשלום...</span>
              </div>
            </div>
          )}
          <iframe
            src={iframeUrl}
            title="Tranzila secure checkout"
            className="w-full h-full min-h-[520px] border-0"
            onLoad={() => setIframeLoading(false)}
            allow="payment"
          />
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-border bg-secondary/40 text-center">
          <p className="text-[10px] font-racing uppercase tracking-widest text-muted-foreground">
            מאומת ב-PCI-DSS · הפרטים לא נשמרים אצלנו
          </p>
        </div>
      </div>
    </div>
  );
};

export default TranzilaCheckout;
