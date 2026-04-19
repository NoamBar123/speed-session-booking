import { supabase } from "@/integrations/supabase/client";

const FUNCTION_URL = `https://${import.meta.env.VITE_SUPABASE_PROJECT_ID}.supabase.co/functions/v1/admin`;

export async function adminCall<T = any>(password: string, action: string, body: Record<string, any> = {}): Promise<T> {
  const res = await fetch(FUNCTION_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-admin-password": password,
    },
    body: JSON.stringify({ action, ...body }),
  });
  if (res.status === 401) {
    const e: any = new Error("סיסמה שגויה");
    e.code = "UNAUTHORIZED";
    throw e;
  }
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || "שגיאה");
  }
  return data as T;
}
