import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import {
  listQueue,
  removeItem,
  incrementAttempts,
  findSignup,
  findProfile,
  listProducts,
} from '@/lib/offline-queue';
import {
  isBackendAvailable,
  subscribeBackendStatus,
  markBackendAvailable,
  markBackendUnavailable,
  looksLikeBackendDown,
  pingBackend,
} from '@/lib/backend-status';

// Backoff exponentiel borné (ms) : 5s → 10s → 20s → 40s → 60s → 120s
const BACKOFF_MS = [5_000, 10_000, 20_000, 40_000, 60_000, 120_000];
// Quand tout va bien mais qu'on a encore des items, on retente plus vite
const HEALTHY_RETRY_MS = 8_000;

/**
 * Boucle de synchronisation en arrière-plan : tente de drainer la file
 * d'attente dès que le backend redevient disponible (et toutes les 20s par sécurité).
 */
export function useOfflineSync() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const running = useRef(false);
  const backoffIdx = useRef(0);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    let cancelled = false;

    function clearTimer() {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    }

    function scheduleNext(ms: number) {
      clearTimer();
      if (cancelled) return;
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        void drain();
      }, ms);
    }

    function onFailure() {
      backoffIdx.current = Math.min(backoffIdx.current + 1, BACKOFF_MS.length - 1);
      scheduleNext(BACKOFF_MS[backoffIdx.current]);
    }

    function onSuccess() {
      backoffIdx.current = 0;
      if (listQueue().length > 0) scheduleNext(HEALTHY_RETRY_MS);
      else clearTimer();
    }

    async function drain() {
      if (cancelled || running.current) return;
      if (listQueue().length === 0) {
        clearTimer();
        return;
      }
      // Si le backend est marqué KO, on tente un ping avant tout appel coûteux
      if (!isBackendAvailable()) {
        const ok = await pingBackend();
        if (!ok) {
          onFailure();
          return;
        }
      }
      running.current = true;
      let hadFailure = false;
      try {
        // 1) Signup si présent
        const signup = findSignup();
        if (signup) {
          try {
            incrementAttempts(signup.id);
            const { error } = await supabase.auth.signUp({
              email: signup.payload.email,
              password: signup.payload.password,
              options: { emailRedirectTo: `${window.location.origin}/setup` },
            });
            if (error) {
              if (looksLikeBackendDown(error)) {
                markBackendUnavailable();
                return;
              }
              // Email déjà inscrit → on tente une connexion
              const msg = (error.message || '').toLowerCase();
              if (msg.includes('already') || msg.includes('registered')) {
                const { error: signErr } = await supabase.auth.signInWithPassword({
                  email: signup.payload.email,
                  password: signup.payload.password,
                });
                if (!signErr) {
                  removeItem(signup.id);
                  toast.success('Compte synchronisé ✅');
                } else {
                  // Mauvais mot de passe : on abandonne pour éviter une boucle
                  removeItem(signup.id);
                  toast.error('Compte existant — connecte-toi manuellement');
                }
              } else {
                // Erreur métier : on retire pour ne pas boucler
                removeItem(signup.id);
                toast.error('Inscription rejetée : ' + error.message);
              }
            } else {
              markBackendAvailable();
              removeItem(signup.id);
              toast.success('Compte créé ✅ Synchronisation en cours…');
            }
          } catch (err) {
            if (looksLikeBackendDown(err)) {
              markBackendUnavailable();
              return;
            }
          }
        }

        // À partir d'ici on a besoin d'un user connecté
        const { data: { user: currentUser } } = await supabase.auth.getUser().catch(() => ({ data: { user: null } as { user: null } }));
        if (!currentUser) return;

        // 2) Profil
        const profile = findProfile();
        if (profile) {
          try {
            incrementAttempts(profile.id);
            const { error } = await supabase
              .from('profiles')
              .update(profile.payload)
              .eq('user_id', currentUser.id);
            if (error) {
              if (looksLikeBackendDown(error)) {
                markBackendUnavailable();
                return;
              }
              removeItem(profile.id);
              toast.error('Profil non synchronisé : ' + error.message);
            } else {
              markBackendAvailable();
              removeItem(profile.id);
              queryClient.invalidateQueries({ queryKey: ['profile'] });
              toast.success('Profil synchronisé ✅');
            }
          } catch (err) {
            if (looksLikeBackendDown(err)) {
              markBackendUnavailable();
              return;
            }
          }
        }

        // 3) Produits
        for (const item of listProducts()) {
          try {
            incrementAttempts(item.id);
            const { error } = await supabase.from('products').insert({
              seller_id: currentUser.id,
              ...item.payload,
            });
            if (error) {
              if (looksLikeBackendDown(error)) {
                markBackendUnavailable();
                return;
              }
              removeItem(item.id);
              toast.error(`Produit "${item.payload.name}" rejeté`);
              continue;
            }
            removeItem(item.id);
          } catch (err) {
            if (looksLikeBackendDown(err)) {
              markBackendUnavailable();
              return;
            }
          }
        }
        if (listProducts().length === 0) {
          queryClient.invalidateQueries({ queryKey: ['products'] });
        }
      } finally {
        running.current = false;
      }
    }

    // Déclenche au montage, à chaque changement de statut backend, et périodiquement
    drain();
    const unsub = subscribeBackendStatus((available) => {
      if (available) drain();
    });
    const interval = setInterval(drain, POLL_MS);
    const onOnline = () => drain();
    window.addEventListener('online', onOnline);

    return () => {
      cancelled = true;
      unsub();
      clearInterval(interval);
      window.removeEventListener('online', onOnline);
    };
  }, [user?.id, queryClient]);
}
