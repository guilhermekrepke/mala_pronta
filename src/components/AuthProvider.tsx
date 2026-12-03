"use client";

import type { Session, SupabaseClient, User } from "@supabase/supabase-js";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { createSupabaseClient } from "@/lib/supabase";

type AuthContextValue = {
  client: SupabaseClient | null;
  configured: boolean;
  user: User | null;
  loading: boolean;
  error: string;
  recoveryMode: boolean;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const client = useMemo(() => createSupabaseClient(), []);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(Boolean(client));
  const [error, setError] = useState("");
  const [recoveryMode, setRecoveryMode] = useState(false);

  useEffect(() => {
    if (!client) return;

    let active = true;
    const { data: { subscription } } = client.auth.onAuthStateChange((event, session: Session | null) => {
      if (!active) return;
      setUser(session?.user ?? null);
      setRecoveryMode(event === "PASSWORD_RECOVERY");
      setLoading(false);
      setError("");
    });

    client.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return;
      if (sessionError) {
        setError(sessionError.message);
      } else {
        setUser(data.session?.user ?? null);
      }
      setLoading(false);
    }).catch((reason: unknown) => {
      if (!active) return;
      setError(reason instanceof Error ? reason.message : "Não foi possível verificar sua sessão.");
      setLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [client]);

  const configured = Boolean(client);
  const value = useMemo(
    () => ({ client, configured, user, loading, error, recoveryMode }),
    [client, configured, user, loading, error, recoveryMode],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth precisa ser usado dentro de AuthProvider.");
  return context;
}
