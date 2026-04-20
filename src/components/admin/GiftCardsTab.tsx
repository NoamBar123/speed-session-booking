import { useEffect, useState } from "react";
import { format } from "date-fns";
import { he } from "date-fns/locale";
import { Gift, Loader2, Plus, X, Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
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
}

export default function GiftCardsTab({ password }: { password: string }) {
  const [cards, setCards] = useState<GiftCard[]>([]);
  const [packs, setPacks] = useState<Pack[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    package_id: "",
    buyer_name: "",
    buyer_email: "",
    buyer_phone: "",
    recipient_name: "",
    recipient_email: "",
    personal_message: "",
    mark_paid: true,
  });

  const load = async () => {
    setLoading(true);
    try {
      const [a, b] = await Promise.all([
        adminCall<{ giftcards: GiftCard[] }>(password, "giftcards.list"),
        adminCall<{ packages: Pack[] }>(password, "packages.list"),
      ]);
      setCards(a.giftcards);
      setPacks(b.packages.filter((p: any) => p.active !== false));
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
    if (!form.package_id || !form.buyer_name) return toast.error("חבילה ושם הקונה חובה");
    setSaving(true);
    try {
      const res = await adminCall<{ card: GiftCard }>(password, "giftcards.create", form);
      toast.success(`כרטיס מתנה נוצר: ${res.card.code}`);
      navigator.clipboard?.writeText(res.card.code).catch(() => {});
      setOpen(false);
      setForm({
        package_id: "",
        buyer_name: "",
        buyer_email: "",
        buyer_phone: "",
        recipient_name: "",
        recip