import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useAuth } from '@/hooks/useAuth';
import { useUpdateProfile } from '@/hooks/useProfile';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { slugify } from '@/lib/image-utils';
import { Store, ArrowRight, Sparkles } from 'lucide-react';
import { PhoneInput, toE164 } from '@/components/PhoneInput';
import { BackendStatusBanner } from '@/components/BackendStatusBanner';
import { OfflineQueueBanner } from '@/components/OfflineQueueBanner';
import { isBackendAvailable, looksLikeBackendDown } from '@/lib/backend-status';
import { enqueueProfile, findProfile } from '@/lib/offline-queue';
import { setLocalProfile, getLocalAccount } from '@/lib/local-account';
import { useLocalAccount } from '@/hooks/useLocalAccount';

async function generateUniqueSlug(base: string): Promise<string> {
  const root = slugify(base) || 'boutique';
  let candidate = root;
  let suffix = 1;
  while (suffix < 50) {
    const { data, error } = await (supabase as any)
      .from('public_shops')
      .select('id')
      .eq('slug', candidate)
      .maybeSingle();
    if (error) throw error;
    if (!data) return candidate;
    suffix += 1;
    candidate = `${root}-${suffix}`;
  }
  return `${root}-${Math.random().toString(36).slice(2, 6)}`;
}

const CATEGORIES = [
  'Coiffure & Beauté', 'Vêtements & Mode', 'Alimentation',
  'Électronique', 'Services', 'Artisanat', 'Autre'
];

export default function Setup() {
  const [searchParams] = useSearchParams();
  const offlineHint = searchParams.get('offline') === '1';

  const [businessName, setBusinessName] = useState('');
  const [dial, setDial] = useState('+229');
  const [whatsapp, setWhatsapp] = useState('');
  const [category, setCategory] = useState('');
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const localAccount = useLocalAccount();
  const updateProfile = useUpdateProfile();

  // Préremplit depuis un brouillon hors ligne déjà sauvegardé
  useEffect(() => {
    const draft = findProfile();
    if (draft) {
      setBusinessName(draft.payload.business_name || '');
      setWhatsapp(draft.payload.whatsapp_number?.replace(/^\+\d{1,4}/, '') || '');
      setCategory(draft.payload.category || '');
      return;
    }
    // Sinon, préremplit depuis le téléphone fourni à l'inscription
    const metaPhone = (user?.user_metadata as { phone?: string } | undefined)?.phone;
    if (metaPhone) {
      const m = metaPhone.match(/^(\+\d{1,4})(.*)$/);
      if (m) {
        setDial(m[1]);
        setWhatsapp(m[2]);
      }
    }
  }, [user]);

  const saveOffline = (slug: string) => {
    const fullWhatsapp = toE164(dial, whatsapp);
    const payload = { business_name: businessName, whatsapp_number: fullWhatsapp, slug, category };
    enqueueProfile(payload);
    // Si un compte local existe (ou pas de user), on sauvegarde aussi pour l'UI hors ligne
    if (!user || getLocalAccount()) setLocalProfile(payload);
    toast.success('Boutique enregistrée hors ligne 📥', {
      description: 'Tes infos seront publiées dès que le serveur répondra.',
    });
    // Compte local ou réel : on accède au dashboard. Sinon login.
    navigate(user || getLocalAccount() ? '/dashboard' : '/login');
  };

  const handleSubmit = async () => {
    const fullWhatsapp = toE164(dial, whatsapp);
    const localDigits = whatsapp.replace(/\D/g, '');
    if (!businessName.trim() || localDigits.length < 6 || !fullWhatsapp) {
      toast.error('Remplis tous les champs');
      return;
    }

    // Cas hors ligne : on enregistre tel quel
    if (!isBackendAvailable() || !user) {
      const fallbackSlug = slugify(businessName) || 'boutique';
      saveOffline(fallbackSlug);
      return;
    }

    let slug: string;
    try {
      slug = await generateUniqueSlug(businessName);
    } catch (err) {
      if (looksLikeBackendDown(err)) {
        saveOffline(slugify(businessName) || 'boutique');
        return;
      }
      toast.error('Impossible de générer le lien, réessaye');
      return;
    }

    updateProfile.mutate(
      { business_name: businessName, whatsapp_number: fullWhatsapp, slug, category },
      {
        onSuccess: () => {
          const url = `${window.location.origin}/shop/${slug}`;
          navigator.clipboard?.writeText(url).catch(() => {});
          toast.success(`Boutique créée ! Lien copié : paylink.app/${slug}`);
          navigate('/dashboard');
        },
        onError: (err) => {
          if (looksLikeBackendDown(err)) {
            saveOffline(slug);
          } else {
            toast.error('Erreur, réessaye');
          }
        },
      }
    );
  };

  if (authLoading) return null;

  return (
    <div className="min-h-screen bg-background flex flex-col px-6 py-8">
      <div className="w-full max-w-sm mx-auto space-y-6 flex-1">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-accent/20">
            <Sparkles className="w-7 h-7 text-accent" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">Configure ta boutique</h1>
          <p className="text-muted-foreground">3 infos et c'est parti !</p>
        </div>

        <BackendStatusBanner />
        <OfflineQueueBanner />

        {offlineHint && !user && (
          <div className="rounded-xl border border-accent/40 bg-accent/10 p-3 text-sm text-foreground">
            Mode hors ligne : tu peux préparer ta boutique. Tout sera publié dès que le serveur répondra.
          </div>
        )}

        <div className="space-y-5">
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">Nom de ton business</label>
            <div className="relative">
              <Store className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                placeholder="Ex: Coiffure Adja"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className="pl-11 h-14 text-lg rounded-xl"
                maxLength={50}
              />
            </div>
            {businessName && (
              <p className="text-xs text-muted-foreground">
                Ton lien : paylink.app/<span className="text-primary font-medium">{slugify(businessName)}</span>
              </p>
            )}
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">Numéro WhatsApp</label>
            <PhoneInput
              dial={dial}
              local={whatsapp}
              onDialChange={setDial}
              onLocalChange={setWhatsapp}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">Catégorie</label>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategory(cat)}
                  className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                    category === cat
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground hover:bg-muted/80'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </div>

        <Button
          onClick={handleSubmit}
          disabled={updateProfile.isPending}
          className="w-full h-14 text-lg rounded-xl gap-2"
          size="lg"
        >
          {updateProfile.isPending ? 'Création...' : (!user || !isBackendAvailable() ? 'Enregistrer hors ligne' : 'Créer ma boutique')}
          <ArrowRight className="w-5 h-5" />
        </Button>

        {(!user || !isBackendAvailable()) && (
          <button
            onClick={() => navigate('/products/new')}
            className="w-full text-sm text-primary underline py-2"
          >
            Ajouter un produit en mode hors ligne
          </button>
        )}
      </div>
    </div>
  );
}
