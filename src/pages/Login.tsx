import { useState } from 'react';
import { useNavigate } from 'react-router';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { Mail, Lock, ArrowRight, ShoppingBag, UserPlus, LogIn } from 'lucide-react';
import { Seo } from '@/components/Seo';

import { retryAuthCall, friendlyAuthErrorMessage, isTransientAuthError } from '@/lib/auth-retry';
import { isBackendAvailable } from '@/lib/backend-status';
import { BackendStatusBanner } from '@/components/BackendStatusBanner';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleSubmit = async () => {
    if (!email.trim() || !password.trim()) {
      toast.error('Remplis tous les champs');
      return;
    }
    if (password.length < 6) {
      toast.error('Le mot de passe doit faire au moins 6 caractères');
      return;
    }
    if (!isBackendAvailable()) {
      toast.error("Service indisponible. Réessaie dans un instant.");
      return;
    }

    setLoading(true);
    setStatusMsg(null);

    const call = isSignUp
      ? () =>
          supabase.auth.signUp({
            email,
            password,
            options: { emailRedirectTo: `${window.location.origin}/setup` },
          })
      : () => supabase.auth.signInWithPassword({ email, password });

    const { result, attempts } = await retryAuthCall(call, {
      maxAttempts: 3,
      onAttempt: (attempt, max) => {
        if (attempt > 1) setStatusMsg(`Connexion instable, nouvelle tentative (${attempt}/${max})…`);
      },
    });

    setLoading(false);
    setStatusMsg(null);

    if (result.error) {
      const msg = isSignUp
        ? friendlyAuthErrorMessage(result.error, attempts, 3)
        : isTransientAuthError(result.error)
          ? friendlyAuthErrorMessage(result.error, attempts, 3)
          : 'Email ou mot de passe incorrect';
      if (isTransientAuthError(result.error)) {
        toast.error(msg, {
          description: 'Vérifie ta connexion internet puis appuie à nouveau.',
          action: { label: 'Réessayer', onClick: () => handleSubmit() },
        });
      } else {
        toast.error(msg);
      }
    } else if (isSignUp) {
      toast.success('Compte créé ! 🎉');
      navigate('/setup');
    } else {
      navigate('/dashboard');
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-6">
      <Seo
        title="Connexion vendeur — PACTHRAX STORE"
        description="Connecte-toi à ton compte PACTHRAX STORE ou crée ta boutique en ligne gratuite pour vendre tes produits via WhatsApp en quelques minutes."
        path="/login"
      />
      <div className="w-full max-w-sm space-y-8">

        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary">
            <ShoppingBag className="w-8 h-8 text-primary-foreground" />
          </div>
          <h1 className="text-3xl font-bold text-foreground">PACTHRAX STORE — Vendez sur WhatsApp</h1>
          <p className="text-muted-foreground text-lg">
            {isSignUp ? 'Crée ton compte vendeur' : 'Connecte-toi à ta boutique'}
          </p>
        </div>

        {/* Tabs */}
        <div className="flex bg-muted rounded-xl p-1">
          <button
            onClick={() => setIsSignUp(false)}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg text-sm font-semibold transition-colors ${
              !isSignUp ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'
            }`}
          >
            <LogIn className="w-4 h-4" />
            Connexion
          </button>
          <button
            onClick={() => setIsSignUp(true)}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg text-sm font-semibold transition-colors ${
              isSignUp ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'
            }`}
          >
            <UserPlus className="w-4 h-4" />
            Inscription
          </button>
        </div>

        <div className="space-y-4">
          <BackendStatusBanner onRetry={handleSubmit} />

          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">Email</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                type="email"
                placeholder="ton@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="pl-11 h-14 text-lg rounded-xl"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">Mot de passe</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                type="password"
                placeholder="••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pl-11 h-14 text-lg rounded-xl"
                onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
              />
            </div>
            {!isSignUp && (
              <button
                type="button"
                className="text-sm text-primary underline py-1"
                onClick={async () => {
                  if (!email.trim()) { toast.error('Saisis ton email d’abord'); return; }
                  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
                    redirectTo: `${window.location.origin}/reset-password`,
                  });
                  if (error) toast.error('Envoi impossible, réessaye');
                  else toast.success('Email de réinitialisation envoyé 📩');
                }}
              >
                Mot de passe oublié ?
              </button>
            )}
          </div>

          <Button
            onClick={handleSubmit}
            disabled={loading}
            className="w-full h-14 text-lg rounded-xl gap-2"
            size="lg"
          >
            {loading ? (statusMsg ?? 'Chargement...') : isSignUp ? 'Créer mon compte' : 'Se connecter'}
            <ArrowRight className="w-5 h-5" />
          </Button>

          {statusMsg && (
            <p className="text-center text-xs text-muted-foreground animate-pulse">{statusMsg}</p>
          )}
        </div>
      </div>
    </div>
  );
}
