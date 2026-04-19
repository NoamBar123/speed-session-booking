import { useEffect, useState } from "react";
import { Loader2, Phone, Mail, User } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { adminCall } from "@/lib/adminApi";

interface Customer {
  key: string;
  name: string;
  email: string | null;
  phone: string | null;
  is_registered: boolean;
  total_sessions: number;
  total_spent: number;
  last_booking: string;
}

export default function CustomersTab({ password }: { password: string }) {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const data = await adminCall<{ customers: Customer[] }>(password, "customers.list");
        setCustomers(data.customers);
      } catch (e: any) {
        toast.error(e.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [password]);

  const filtered = customers
    .filter((c) => {
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        c.name?.toLowerCase().includes(q) ||
        c.email?.toLowerCase().includes(q) ||
        c.phone?.includes(q)
      );
    })
    .sort((a, b) => b.total_spent - a.total_spent);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Input
          placeholder="חיפוש לפי שם / אימייל / טלפון"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-md"
        />
        <Badge variant="outline">{filtered.length} לקוחות</Badge>
      </div>

      <div className="bg-card border border-border overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-secondary/50 font-racing uppercase tracking-wider text-xs">
              <th className="p-3 text-right">לקוח</th>
              <th className="p-3 text-right">קשר</th>
              <th className="p-3 text-right">סשנים</th>
              <th className="p-3 text-right">סה״כ הוצאה</th>
              <th className="p-3 text-right">הזמנה אחרונה</th>
              <th className="p-3 text-right">סוג</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="p-6 text-center"><Loader2 className="h-4 w-4 animate-spin inline" /></td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={6} className="p-6 text-center text-muted-foreground">אין לקוחות</td></tr>
            ) : (
              filtered.map((c) => (
                <tr key={c.key} className="border-b border-border/50 last:border-b-0">
                  <td className="p-3 font-display flex items-center gap-2">
                    <User className="h-4 w-4 text-muted-foreground" />
                    {c.name || "—"}
                  </td>
                  <td className="p-3 text-xs">
                    {c.phone && (
                      <a href={`tel:${c.phone}`} className="flex items-center gap-1 text-primary hover:underline">
                        <Phone className="h-3 w-3" />
                        {c.phone}
                      </a>
                    )}
                    {c.email && (
                      <a href={`mailto:${c.email}`} className="flex items-center gap-1 text-muted-foreground hover:underline">
                        <Mail className="h-3 w-3" />
                        {c.email}
                      </a>
                    )}
                  </td>
                  <td className="p-3 font-display">{c.total_sessions}</td>
                  <td className="p-3 font-display text-gradient">{c.total_spent} ₪</td>
                  <td className="p-3 text-xs text-muted-foreground">{c.last_booking}</td>
                  <td className="p-3">
                    <Badge variant="outline" className="text-[10px]">
                      {c.is_registered ? "רשום" : "אורח"}
                    </Badge>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
