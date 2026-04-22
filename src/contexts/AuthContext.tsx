import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Session, User } from "@supabase/supabase-js";

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  loading: boolean;
}

const AuthContext = createContext<AuthContextValue>({ user: null, session: null, loading: true });

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const shouldKeepSession = () => localStorage.getItem("drs-remember-me") !== "false";
    const hasActiveBrowserSession = () => sessionStorage.getItem("drs-session-active") === "true";

    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      setUser(s?.user ?? null);

      if (s?.user) {
        if (shouldKeepSession()) {
          sessionStorage.removeItem("drs-session-active");
        } else {
          sessionStorage.setItem("drs-session-active", "true");
        }
      } else {
        sessionStorage.removeItem("drs-session-active");
      }
    });

    supabase.auth.getSession().then(async ({ data }) => {
      const existingSession = data.session;

      if (existingSession && !shouldKeepSession() && !hasActiveBrowserSession()) {
        await supabase.auth.signOut();
        setSession(null);
        setUser(null);
        setLoading(false);
        return;
      }

      setSession(existingSession);
      setUser(existingSession?.user ?? null);
      setLoading(false);
    });

    return () => sub.subscription.unsubscribe();
  }, []);

  return <AuthContext.Provider value={{ user, session, loading }}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);
