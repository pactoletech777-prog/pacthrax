import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  CheckCircle2,
  Sparkles,
  ExternalLink,
  Copy,
  Check,
  Share2,
  Store,
  LayoutDashboard,
  AlertTriangle,
} from 'lucide-react';
import { toast } from 'sonner';
import { useProfile } from '@/hooks/useProfile';
import { MultiShareCard } from '@/components/share/MultiShareCard';
import { PACTHRAX STOREQrDialog } from '@/components/share/PACTHRAX STOREQrDialog';

export default function PaymentSuccess() {
  const navigate = useNavigate();
  const { data: profile, isLoading } = useProfile();
  const [copied, setCopied] = useState(false);

  const slug = profile?.slug ?? '';
  const publicUrl = slug ? `${window.location.origin}/shop/${slug}` : '';

  useEffect(() => {
    if (!isLoading && profile && !['paid', 'offered'].includes(profile.payment_status)) {
      navigate('/paiement', { replace: true });
    }
  }, [isLoading, profile, navigate]);

  const copyLink = () => {
    if (!publicUrl) return;
    navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    toast.success('Lien copié');
    setTimeout(() => setCopied(false), 1600);
  };

  const share = async () => {
    if (!publicUrl) return;
    const shareData = {
      title: profile?.business_name || 'Ma boutique PACTHRAX STORE',
      text: `Découvre ma boutique sur PACTHRAX STORE : ${profile?.business_name ?? ''}`,
      url: publicUrl,
    };
    try {
      if (navigator.share) await navigator.share(shareData);
      else copyLink();
    } catch { /* user cancelled */ }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background p-6 space-y-4">
        <Skeleton className="h-48 w-full rounded-2xl" />
        <Skeleton className="h-40 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-10">
      {/* Hero */}
      <div className="relative overflow-hidden bg-gradient-to-br from-primary via-primary to-accent px-6 pt-10 pb-16 rounded-b-[2rem]">
        <div className="absolute inset-0 opacity-30 bg-[radial-gradient(circle_at_20%_20%,rgba(255,255,255,0.4),transparent_50%),radial-gradient(circle_at_80%_60%,rgba(255,255,255,0.25),transparent_50%)]" />
        <div className="relative text-center">
          <div className="mx-auto w-16 h-16 rounded-full bg-white/25 backdrop-blur flex items-center justify-center mb-3">
            <CheckCircle2 className="w-9 h-9 text-white" />
          </div>
          <div className="inline-flex items-center gap-1 bg-white/20 rounded-full px-3 py-1 mb-2">
            <Sparkles className="w-3 h-3 text-white" />
            <span className="text-[11px] uppercase tracking-widest text-white font-semibold">Boutique activée</span>
          </div>
          <h1 className="text-2xl font-bold text-white leading-tight">
            Félicitations, tout est prêt !
          </h1>
          <p className="text-white/90 text-sm mt-2 max-w-xs mx-auto">
            Ton compte est débloqué. Partage ton lien public et commence à vendre.
          </p>
        </div>
      </div>

      <div className="px-6 -mt-10 space-y-4">
        {/* Carte infos boutique */}
        <Card className="border-primary/30 shadow-lg">
          <CardContent className="p-5 space-y-4">
            <div className="flex items-center gap-3">
              {profile?.logo_url ? (
                <img
                  src={profile.logo_url}
                  alt={profile.business_name}
                  className="w-14 h-14 rounded-xl object-cover border"
                />
              ) : (
                <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Store className="w-7 h-7 text-primary" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-foreground truncate">
                  {profile?.business_name || 'Ta boutique'}
                </p>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {profile?.category && (
                    <Badge variant="secondary" className="text-[10px]">{profile.category}</Badge>
                  )}
                  <Badge className="bg-emerald-500/15 text-emerald-600 border-emerald-500/30 text-[10px]">
                    <CheckCircle2 className="w-3 h-3 mr-1" /> Active
                  </Badge>
                </div>
              </div>
            </div>

            {profile?.description && (
              <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3">
                {profile.description}
              </p>
            )}

            <div className="grid grid-cols-2 gap-2 pt-1">
              <div className="rounded-lg bg-muted/50 p-2.5">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">WhatsApp</p>
                <p className="text-sm font-medium truncate">{profile?.whatsapp_number || '—'}</p>
              </div>
              <div className="rounded-lg bg-muted/50 p-2.5">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Téléphone</p>
                <p className="text-sm font-medium truncate">{profile?.phone || '—'}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Lien public */}
        {publicUrl ? (
          <Card className="border-accent/30 bg-accent/5">
            <CardContent className="p-5 space-y-3">
              <div className="flex items-center gap-2">
                <ExternalLink className="w-4 h-4 text-accent" />
                <p className="font-semibold text-foreground">Ton lien PACTHRAX STORE public</p>
              </div>
              <button
                onClick={copyLink}
                className="w-full text-left rounded-xl bg-background border p-3 flex items-center gap-2 active:scale-[.99] transition"
              >
                <span className="flex-1 text-sm font-mono truncate">{publicUrl}</span>
                {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4 text-muted-foreground" />}
              </button>

              <div className="grid grid-cols-3 gap-2">
                <Button
                  variant="outline"
                  className="h-12 rounded-xl gap-2 px-2"
                  onClick={share}
                >
                  <Share2 className="w-4 h-4" /> Partager
                </Button>
                <PACTHRAX STOREQrDialog
                  publicUrl={publicUrl}
                  businessName={profile?.business_name}
                  className="h-12 rounded-xl gap-2 px-2 w-full"
                />
                <Button
                  className="h-12 rounded-xl gap-2 px-2"
                  onClick={() => window.open(publicUrl, '_blank')}
                >
                  <ExternalLink className="w-4 h-4" /> Voir
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="border-amber-500/40 bg-amber-500/5">
            <CardContent className="p-5 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-semibold text-foreground">Choisis d'abord ton lien PACTHRAX STORE</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Complète ton profil pour générer ton lien public partageable.
                </p>
                <Button size="sm" className="mt-3" onClick={() => navigate('/setup')}>
                  Configurer ma boutique
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {profile && publicUrl && (
          <MultiShareCard
            userId={profile.user_id}
            businessName={profile.business_name || 'Ma boutique'}
            publicUrl={publicUrl}
            social={{
              whatsapp_number: profile.whatsapp_number,
              tiktok_url: profile.tiktok_url,
              instagram_url: profile.instagram_url,
              facebook_url: profile.facebook_url,
              facebook_marketplace_url: profile.facebook_marketplace_url,
              messenger_url: profile.messenger_url,
              telegram_url: profile.telegram_url,
            }}
            enabled={{
              whatsapp: (profile as any).share_enabled_whatsapp ?? true,
              telegram: (profile as any).share_enabled_telegram ?? true,
              messenger: (profile as any).share_enabled_messenger ?? true,
              instagram: (profile as any).share_enabled_instagram ?? true,
              tiktok: (profile as any).share_enabled_tiktok ?? true,
              facebook: (profile as any).share_enabled_facebook ?? true,
              facebook_marketplace: (profile as any).share_enabled_facebook_marketplace ?? true,
            }}
            messageTemplate={(profile as any).share_message_template ?? null}
          />
        )}



        <Button
          variant="ghost"
          className="w-full h-12 rounded-xl gap-2"
          onClick={() => navigate('/dashboard')}
        >
          <LayoutDashboard className="w-4 h-4" /> Aller au tableau de bord
        </Button>
      </div>
    </div>
  );
}
