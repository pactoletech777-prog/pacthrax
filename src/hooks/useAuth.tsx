import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { markBackendAvailable, markBackendUnavailable, looksLikeBackendDown } from '@/lib/backend-status';

interface AuthContextType {
  session: Session | null;
  user: User | null;
  loading: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  session: null,
  user: null,
  loading: true,
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setLoading(false);
    });

    // Timeout de sécurité : si le backend ne répond pas, on débloque l'UI
    const safety = setTimeout(() => setLoading(false), 5000);

    supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        markBackendAvailable();
        setSession(session);
      })
      .catch((err) => {
        if (looksLikeBackendDown(err)) markBackendUnavailable();
      })
      .finally(() => {
        clearTimeout(safety);
        setLoading(false);
      });

    return () => {
      subscription.unsubscribe();
      clearTimeout(safety);
    };
  }, []);

  const signOut = async () => {
    try {
      await supabase.auth.signOut();
    } catch {
      /* ignore */
    }
  };

  return (
    <AuthContext.Provider value={{ session, user: session?.user ?? null, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
