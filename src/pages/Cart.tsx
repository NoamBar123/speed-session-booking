import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { Trash2, ShoppingCart, ArrowLeft, Loader2 } from "lucide-react";
import { format, parse } from "date-fns";
import { he } from "date-fns/locale";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const Cart = () => {
  const { items, remove, clear, total } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const checkout = async () => {
    if (!user) {
      toast.error("יש להתחבר כדי להשלים את ההזמנה");
      navigate("/auth?redirect=/cart");
      return;
    }
    if (items.length === 0) return;
    setSubmitting(true);
    const rows = items.map((i) => ({
      user_id: user.id,
      session_date: i.date,
      session_time: i.time,
      price_ils: i.price,
    }));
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
    clear();
    toast.success("ההזמנה אושרה! נתראה במסלול 🏁");
    navigate("/account");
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
              {items.map((i) => {
                const dt = parse(i.date, "yyyy-MM-dd", new Date());
                return (
                  <div
                    key={i.id}
                    className="flex items-center justify-between p-4 bg-card border border-border hover:border-primary/40 transition-colors"
                  >
                    <div>
                      <div className="font-display text-lg">
                        {format(dt, "EEEE, d בMMM", { locale: he })} · {i.time}
                      </div>
                      <div className="text-xs font-racing uppercase tracking-wider text-muted-foreground">
                        סשן 30 דקות
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="font-display text-xl text-gradient">{i.price} ₪</div>
                      <Button
                        variant="ghostDark"
                        size="icon"
                        onClick={() => remove(i.id)}
                        aria-label="הסר"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>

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
                onClick={checkout}
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {user ? "אשר הזמנה" : "התחבר והשלם הזמנה"}
              </Button>
              <p className="text-xs text-muted-foreground text-center mt-3 font-racing uppercase tracking-wider">
                התשלום יתבצע במקום בהגעה
              </p>
            </div>
          </>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default Cart;
