import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useUpdateProfile } from '@/hooks/useProfile';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { slugify } from '@/lib/image-utils';
import { Store, ArrowRight, Sparkles } from 'lucide-react';
import { PhoneInput } from '@/components/PhoneInput';

async function generateUniqueSlug(base: string): Promise<string> {
  const root = slugify(base) || 'boutique';
  let candidate = root;
  let suffix = 1;
  while (suffix < 50) {
    const { data, error } = await supabase
      .from('profiles')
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
  const [businessName, setBusinessName] = useState('');
  const [dial, setDial] = useState('+229');
  const [whatsapp, setWhatsapp] = useState('');
  const [category, setCategory] = useState('');
  const navigate = useNavigate();
  const { user } = useAuth();
  const updateProfile = useUpdateProfile();

  const handleSubmit = async () => {
    const localDigits = whatsapp.replace(/\D/g, '');
    if (!businessName.trim() || localDigits.length < 6) {
      toast.error('Remplis tous les champs');
      return;
    }
    let slug: string;
    try {
      slug = await generateUniqueSlug(businessName);
    } catch {
      toast.error('Impossible de générer le lien, réessaye');
      return;
    }
    const fullWhatsapp = `${dial}${localDigits}`;

    updateProfile.mutate(
      { business_name: businessName, whatsapp_number: fullWhatsapp, slug, category },
      {
        onSuccess: () => {
          const url = `${window.location.origin}/shop/${slug}`;
          navigator.clipboard?.writeText(url).catch(() => {});
          toast.success(`Boutique créée ! Lien copié : paylink.app/${slug}`);
          navigate('/dashboard');
        },
        onError: () => toast.error('Erreur, réessaye'),
      }
    );
  };

  return (
    <div className="min-h-screen bg-background flex flex-col px-6 py-8">
      <div className="w-full max-w-sm mx-auto space-y-8 flex-1">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-accent/20">
            <Sparkles className="w-7 h-7 text-accent" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">Configure ta boutique</h1>
          <p className="text-muted-foreground">3 infos et c'est parti !</p>
        </div>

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
            <div className="relative">
              <MessageCircle className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                type="tel"
                placeholder="+229 97 00 00 00"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                className="pl-11 h-14 text-lg rounded-xl"
              />
            </div>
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
          {updateProfile.isPending ? 'Création...' : 'Créer ma boutique'}
          <ArrowRight className="w-5 h-5" />
        </Button>
      </div>
    </div>
  );
}
