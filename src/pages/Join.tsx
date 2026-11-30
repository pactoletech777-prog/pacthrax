import { brandedStorage } from '@/lib/branded-storage';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { Mail, Lock, ArrowRight, ShoppingBag, UserPlus, Zap, Share2, BarChart3 } from 'lucide-react';
import { retryAuthCall, friendlyAuthErrorMessage, isTransientAuthError } from '@/lib/auth-retry';
import { isBackendAvailable } from '@/lib/backend-status';
import { BackendStatusBanner } from '@/components/BackendStatusBanner';
import { OfflineQueueBanner } from '@/components/OfflineQueueBanner';
import { enqueueSignup, setPendingSignupPassword } from '@/lib/offline-queue';
import { createLocalAccount } from '@/lib/local-account';
import { PhoneInput, toE164 } from '@/components/PhoneInput';

export default function Join() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [dial, setDial] = useState('+229');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const navigate = useNavigate();
  const phoneE164 = toE164(dial, phone);

  const handleSignUp = async () => {
    if (!email.trim() || !password.trim()) {
      toast.error('Remplis tous les champs');
      return;
    }
    if (password.length < 6) {
      toast.error('Le mot de passe doit faire au moins 6 caractères');
      return;
    }
    if (!isBackendAvailable()) {
      enqueueSignup({ email });
      setPendingSignupPassword(password);
      createLocalAccount(email);
      toast.success('Compte créé en mode hors ligne 📥', {
        description: 'Tu peux configurer ta boutique tout de suite. On synchronise dès que le serveur répond.',
      });
      navigate('/setup?offline=1');
      return;
    }

    setLoading(true);
    setStatusMsg(null);
    const refCode = (() => { try { return brandedStorage.getItem('pacthrax_ref') || undefined; } catch { return undefined; } })();
    const { result, attempts } = await retryAuthCall(
      () =>
        supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/setup`,
            data: {
              ...(phoneE164 ? { phone: phoneE164 } : {}),
              ...(refCode ? { ref: refCode } : {}),
            },
          },
        }),
      {
        maxAttempts: 3,
        onAttempt: (attempt, max) => {
          if (attempt > 1) {
            setStatusMsg(`Connexion instable, nouvelle tentative (${attempt}/${max})…`);
          }
        },
      },
    );
    setLoading(false);
    setStatusMsg(null);

    if (result.error) {
      const msg = friendlyAuthErrorMessage(result.error, attempts, 3);
      if (isTransientAuthError(result.error)) {
        enqueueSignup({ email });
        setPendingSignupPassword(password);
        createLocalAccount(email);
        toast.success('Compte créé en mode hors ligne 📥', {
          description: 'Tu peux configurer ta boutique. On synchronise dès que le serveur répond.',
        });
        navigate('/setup?offline=1');
        return;
      } else {
        toast.error(msg);
      }
    } else {
      try { brandedStorage.removeItem('pacthrax_ref'); } catch { /* ignore */ }
      toast.success('Compte créé ! 🎉 Bienvenue sur PACTHRAX STORE');
      navigate('/setup');
    }
  };

  const benefits = [
    { icon: Zap, text: 'Boutique en ligne en 2 minutes' },
    { icon: Share2, text: 'Vends via WhatsApp facilement' },
    { icon: BarChart3, text: 'Suis tes ventes en temps réel' },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Hero */}
      <div className="bg-primary px-6 pt-10 pb-12 rounded-b-[2.5rem] text-center">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-primary-foreground/20 mb-4">
          <ShoppingBag className="w-7 h-7 text-primary-foreground" />
        </div>
        <h1 className="text-2xl font-bold text-primary-foreground mb-2">Rejoins PACTHRAX STORE 🚀</h1>
        <p className="text-primary-foreground/80 text-sm max-w-xs mx-auto leading-relaxed">
          Crée ta boutique en ligne gratuitement et commence à vendre via WhatsApp dès aujourd'hui
        </p>
      </div>

      {/* Benefits */}
      <div className="px-6 -mt-5 space-y-2 mb-6">
        {benefits.map(({ icon: Icon, text }) => (
          <div key={text} className="flex items-center gap-3 bg-card rounded-xl p-3 shadow-sm border">
            <div className="w-9 h-9 rounded-lg bg-accent/20 flex items-center justify-center flex-shrink-0">
              <Icon className="w-5 h-5 text-accent" />
            </div>
            <p className="text-sm font-medium text-foreground">{text}</p>
          </div>
        ))}
      </div>

      {/* Sign-up form */}
      <div className="px-6 flex-1">
        <div className="space-y-4">
          <BackendStatusBanner onRetry={handleSignUp} />
          <OfflineQueueBanner />

          <div className="flex items-center gap-2 mb-1">
            <UserPlus className="w-5 h-5 text-primary" />
            <h2 className="font-semibold text-foreground">Crée ton compte vendeur</h2>
          </div>

          <div className="space-y-2">
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                type="email"
                placeholder="ton@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="pl-11 h-13 text-base rounded-xl"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                type="password"
                placeholder="Mot de passe (6 caractères min.)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pl-11 h-13 text-base rounded-xl"
                onKeyDown={(e) => e.key === 'Enter' && handleSignUp()}
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-muted-foreground pl-1">
              Numéro WhatsApp (optionnel)
            </label>
            <PhoneInput
              dial={dial}
              local={phone}
              onDialChange={setDial}
              onLocalChange={setPhone}
              placeholder="97 00 00 00"
            />
            <p className="text-[11px] text-muted-foreground pl-1">
              Tu pourras le saisir plus tard si tu préfères.
            </p>
          </div>

          <Button
            onClick={handleSignUp}
            disabled={loading}
            className="w-full h-14 text-lg rounded-xl gap-2"
            size="lg"
          >
            {loading ? (statusMsg ?? 'Création en cours...') : 'Créer ma boutique gratuite'}
            <ArrowRight className="w-5 h-5" />
          </Button>

          {statusMsg && (
            <p className="text-center text-xs text-muted-foreground animate-pulse">{statusMsg}</p>
          )}

          <p className="text-center text-xs text-muted-foreground">
            Gratuit • Sans carte bancaire • Prêt en 2 min
          </p>

          <p className="text-center text-sm text-muted-foreground pt-2">
            Déjà inscrit ?{' '}
            <button onClick={() => navigate('/login')} className="text-primary font-semibold underline">
              Se connecter
            </button>
          </p>
        </div>
      </div>

      <div className="h-6" />
    </div>
  );
}
