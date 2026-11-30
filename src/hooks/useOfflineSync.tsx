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
  getPendingSignupPassword,
  setPendingSignupPassword,
} from '@/lib/offline-queue';
import { getLocalAccount, clearLocalAccount } from '@/lib/local-account';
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
// Seuil au-delà duquel on considère un item comme "échec persistant"
const PERSISTENT_FAILURE_ATTEMPTS = 5;
// Anti-spam : on n'alerte qu'une fois par item bloqué
const persistentNotified = new Set<string>();

type DrainSummary = {
  signupSynced: boolean;
  profileSynced: boolean;
  productsSynced: number;
};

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

    function notifySummary(summary: DrainSummary) {
      const parts: string[] = [];
      if (summary.signupSynced) parts.push('compte');
      if (summary.profileSynced) parts.push('profil');
      if (summary.productsSynced > 0) {
        parts.push(`${summary.productsSynced} produit${summary.productsSynced > 1 ? 's' : ''}`);
      }
      if (parts.length === 0) return;
      const remaining = listQueue().length;
      toast.success('Synchronisation réussie ✅', {
        description:
          `Publié : ${parts.join(', ')}.` +
          (remaining > 0 ? ` ${remaining} élément${remaining > 1 ? 's' : ''} en attente.` : ''),
      });
    }

    function notifyPersistentFailures() {
      const stuck = listQueue().filter(
        (i) => i.attempts >= PERSISTENT_FAILURE_ATTEMPTS && !persistentNotified.has(i.id),
      );
      if (stuck.length === 0) return;
      stuck.forEach((i) => persistentNotified.add(i.id));
      const labels = stuck.map((i) =>
        i.type === 'signup' ? 'inscription' : i.type === 'profile' ? 'profil' : `produit "${i.payload.name}"`,
      );
      toast.error('Échec persistant de la synchronisation ⚠️', {
        description:
          `Toujours bloqué après ${PERSISTENT_FAILURE_ATTEMPTS} tentatives : ${labels.join(', ')}. ` +
          `Nouvelle tentative automatique dès que le serveur répond.`,
        duration: 10_000,
      });
    }

    async function drain() {
      if (cancelled || running.current) return;
      if (listQueue().length === 0) {
        clearTimer();
        return;
      }
      if (!isBackendAvailable()) {
        const ok = await pingBackend();
        if (!ok) {
          onFailure();
          notifyPersistentFailures();
          return;
        }
      }
      running.current = true;
      let hadFailure = false;
      const summary: DrainSummary = { signupSynced: false, profileSynced: false, productsSynced: 0 };
      try {
        // 1) Signup
        const signup = findSignup();
        if (signup) {
          try {
            const pendingPassword = getPendingSignupPassword();
            if (!pendingPassword) {
              // Le mot de passe n'est jamais persisté : on demande une ressaisie.
              removeItem(signup.id);
              persistentNotified.delete(signup.id);
              toast.info('Reconnecte-toi pour finaliser ton inscription', {
                description: 'Par sécurité, ton mot de passe n’est pas conservé sur cet appareil.',
              });
              return;
            }
            incrementAttempts(signup.id);
            const { error } = await supabase.auth.signUp({
              email: signup.payload.email,
              password: pendingPassword,
              options: { emailRedirectTo: `${window.location.origin}/setup` },
            });
            if (error) {
              if (looksLikeBackendDown(error)) {
                markBackendUnavailable();
                hadFailure = true;
                return;
              }
              const msg = (error.message || '').toLowerCase();
              if (msg.includes('already') || msg.includes('registered')) {
                const { error: signErr } = await supabase.auth.signInWithPassword({
                  email: signup.payload.email,
                  password: pendingPassword,
                });
                removeItem(signup.id);
                persistentNotified.delete(signup.id);
                setPendingSignupPassword(null);
                if (!signErr) summary.signupSynced = true;
                else toast.error('Compte existant — connecte-toi manuellement');
              } else {
                removeItem(signup.id);
                persistentNotified.delete(signup.id);
                setPendingSignupPassword(null);
                toast.error('Inscription rejetée : ' + error.message);
              }
            } else {
              markBackendAvailable();
              removeItem(signup.id);
              persistentNotified.delete(signup.id);
              setPendingSignupPassword(null);
              summary.signupSynced = true;
            }
          } catch (err) {
            if (looksLikeBackendDown(err)) {
              markBackendUnavailable();
              hadFailure = true;
              return;
            }
          }
        }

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
                hadFailure = true;
                return;
              }
              removeItem(profile.id);
              persistentNotified.delete(profile.id);
              toast.error('Profil non synchronisé : ' + error.message);
            } else {
              markBackendAvailable();
              removeItem(profile.id);
              persistentNotified.delete(profile.id);
              queryClient.invalidateQueries({ queryKey: ['profile'] });
              summary.profileSynced = true;
            }
          } catch (err) {
            if (looksLikeBackendDown(err)) {
              markBackendUnavailable();
              hadFailure = true;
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
                hadFailure = true;
                return;
              }
              removeItem(item.id);
              persistentNotified.delete(item.id);
              toast.error(`Produit "${item.payload.name}" rejeté`);
              continue;
            }
            removeItem(item.id);
            persistentNotified.delete(item.id);
            summary.productsSynced += 1;
          } catch (err) {
            if (looksLikeBackendDown(err)) {
              markBackendUnavailable();
              hadFailure = true;
              return;
            }
          }
        }
        if (summary.productsSynced > 0) {
          queryClient.invalidateQueries({ queryKey: ['products'] });
        }
        if (!hadFailure && listQueue().length === 0 && getLocalAccount()) {
          clearLocalAccount();
        }
      } finally {
        running.current = false;
        notifySummary(summary);
        if (hadFailure) notifyPersistentFailures();
        if (!cancelled) {
          if (hadFailure || !isBackendAvailable()) onFailure();
          else onSuccess();
        }
      }
    }

    void drain();
    const unsub = subscribeBackendStatus((available) => {
      if (available) {
        backoffIdx.current = 0;
        void drain();
      }
    });
    const onOnline = () => {
      backoffIdx.current = 0;
      void drain();
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') void drain();
    };
    const onFocus = () => void drain();
    const onManualSync = () => {
      backoffIdx.current = 0;
      persistentNotified.clear();
      void drain();
    };

    window.addEventListener('online', onOnline);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onFocus);
    window.addEventListener('pacthrax:sync-now', onManualSync);


    return () => {
      cancelled = true;
      clearTimer();
      unsub();
      window.removeEventListener('online', onOnline);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('pacthrax:sync-now', onManualSync);

    };
  }, [user?.id, queryClient]);
}
