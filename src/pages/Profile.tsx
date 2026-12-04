import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router';
import { useProfile, useUpdateProfile } from '@/hooks/useProfile';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { uploadUserImage } from '@/lib/storage-upload';
import { logError } from '@/lib/error-log';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { compressImage, shortSlug } from '@/lib/image-utils';
import { toast } from 'sonner';
import { ArrowLeft, Camera, Save, Copy, Share2, Radio, ImagePlus, Trash2 } from 'lucide-react';
import { ShopCover } from '@/components/ShopCover';
import { Switch } from '@/components/ui/switch';
import { PhoneInput, splitPhone, toE164 } from '@/components/PhoneInput';
import { BackendStatusBanner } from '@/components/BackendStatusBanner';
import { OfflineQueueBanner } from '@/components/OfflineQueueBanner';
import { SyncRetryCard } from '@/components/SyncRetryCard';

import { useBackendAvailable } from '@/hooks/useBackendAvailable';
import { useLocalAccount, useLocalProfile } from '@/hooks/useLocalAccount';
import { setLocalProfile } from '@/lib/local-account';
import { enqueueProfile } from '@/lib/offline-queue';

const CATEGORIES = [
  'Coiffure & Beauté', 'Vêtements & Mode', 'Alimentation',
  'Électronique', 'Services', 'Artisanat', 'Autre'
];

export default function Profile() {
  const navigate = useNavigate();
  const { data: profile, isLoading } = useProfile();
  const updateProfile = useUpdateProfile();
  const { user } = useAuth();
  const backendAvailable = useBackendAvailable();
  const localAccount = useLocalAccount();
  const localProfile = useLocalProfile();
  const isLocalOnly = !user && !!localAccount;

  const [businessName, setBusinessName] = useState('');
  const [dial, setDial] = useState('+229');
  const [whatsapp, setWhatsapp] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [coverUrl, setCoverUrl] = useState('');
  const [welcomeMessage, setWelcomeMessage] = useState('');
  const [uploadingCover, setUploadingCover] = useState(false);
  const coverInput = useRef<HTMLInputElement>(null);
  const initializedProfile = useRef<string | null>(null);
  const [tiktokUrl, setTiktokUrl] = useState('');
  const [tiktokUsername, setTiktokUsername] = useState('');
  const [tiktokLiveUrl, setTiktokLiveUrl] = useState('');
  const [tiktokIsLive, setTiktokIsLive] = useState(false);
  const [instagramUrl, setInstagramUrl] = useState('');
  const [facebookUrl, setFacebookUrl] = useState('');
  const [marketplaceUrl, setMarketplaceUrl] = useState('');
  const [messengerUrl, setMessengerUrl] = useState('');
  const [telegramUrl, setTelegramUrl] = useState('');
  const [shareEnabled, setShareEnabled] = useState({
    whatsapp: true,
    telegram: true,
    messenger: true,
    instagram: true,
    tiktok: true,
    facebook: true,
    facebook_marketplace: true,
  });
  const [shareTemplate, setShareTemplate] = useState('');

  useEffect(() => {
    const source = profile ?? localProfile;
    const sourceId = profile?.id ?? localAccount?.id;
    if (source && sourceId && initializedProfile.current !== sourceId) {
      initializedProfile.current = sourceId;
      setBusinessName(source.business_name);
      const { dial: d, local } = splitPhone(source.whatsapp_number);
      setDial(d);
      setWhatsapp(local);
      setDescription(source.description ?? '');
      setCategory(source.category ?? '');
      setLogoUrl(source.logo_url ?? '');
      setCoverUrl(source.cover_url ?? '');
      setWelcomeMessage(source.welcome_message ?? '');
      const s = source as typeof source & {
        tiktok_url?: string | null;
        tiktok_username?: string | null;
        tiktok_live_url?: string | null;
        tiktok_is_live?: boolean | null;
        instagram_url?: string | null;
        facebook_url?: string | null;
        facebook_marketplace_url?: string | null;
        messenger_url?: string | null;
        telegram_url?: string | null;
        share_enabled_whatsapp?: boolean | null;
        share_enabled_telegram?: boolean | null;
        share_enabled_messenger?: boolean | null;
        share_enabled_instagram?: boolean | null;
        share_enabled_tiktok?: boolean | null;
        share_enabled_facebook?: boolean | null;
        share_enabled_facebook_marketplace?: boolean | null;
        share_message_template?: string | null;
      };
      setTiktokUrl(s.tiktok_url ?? '');
      setTiktokUsername(s.tiktok_username ?? '');
      setTiktokLiveUrl(s.tiktok_live_url ?? '');
      setTiktokIsLive(!!s.tiktok_is_live);
      setInstagramUrl(s.instagram_url ?? '');
      setFacebookUrl(s.facebook_url ?? '');
      setMarketplaceUrl(s.facebook_marketplace_url ?? '');
      setMessengerUrl(s.messenger_url ?? '');
      setTelegramUrl(s.telegram_url ?? '');
      setShareEnabled({
        whatsapp: s.share_enabled_whatsapp ?? true,
        telegram: s.share_enabled_telegram ?? true,
        messenger: s.share_enabled_messenger ?? true,
        instagram: s.share_enabled_instagram ?? true,
        tiktok: s.share_enabled_tiktok ?? true,
        facebook: s.share_enabled_facebook ?? true,
        facebook_marketplace: s.share_enabled_facebook_marketplace ?? true,
      });
      setShareTemplate(s.share_message_template ?? '');
    }
  }, [profile, localProfile, localAccount?.id]);

  const uploadCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!user || !backendAvailable) {
      toast.error('Connectez-vous avec une connexion Internet pour ajouter la couverture.');
      return;
    }
    if (!file.type.startsWith('image/')) {
      toast.error('Choisissez une image.');
      return;
    }
    setUploadingCover(true);
    try {
      let compressed = await compressImage(file, 1200, 0.7);
      if (compressed.size >= 200 * 1024) compressed = await compressImage(file, 960, 0.5);
      if (compressed.size >= 200 * 1024) compressed = await compressImage(file, 800, 0.35);
      if (compressed.size >= 200 * 1024) throw new Error('Image trop volumineuse ; choisissez une photo plus légère.');
      const url = await uploadUserImage({
        bucket: 'seller-logos', userId: user.id,
        fileName: `cover-${crypto.randomUUID()}.webp`, file: compressed,
      });
      setCoverUrl(url);
      toast.success('Couverture prête à sauvegarder !');
    } catch (err) {
      logError('upload', err, { details: { bucket: 'seller-logos', purpose: 'shop-cover' } });
      toast.error(err instanceof Error ? err.message : 'Impossible d’ajouter la couverture.');
    } finally {
      setUploadingCover(false);
    }
  };

  const uploadLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    // Mode hors ligne : on stocke en data URL locale
    if (isLocalOnly || !backendAvailable || !user) {
      setUploading(true);
      try {
        const compressed = await compressImage(file, 400);
        const reader = new FileReader();
        reader.onloadend = () => {
          setLogoUrl(reader.result as string);
          toast.success('Logo enregistré localement');
          setUploading(false);
        };
        reader.readAsDataURL(compressed);
      } catch {
        toast.error('Erreur image');
        setUploading(false);
      }
      return;
    }
    setUploading(true);
    try {
      const compressed = await compressImage(file, 400);
      const publicUrl = await uploadUserImage({
        bucket: 'seller-logos',
        userId: user.id,
        fileName: 'logo.webp',
        file: compressed,
        upsert: true,
      });
      setLogoUrl(publicUrl);
      toast.success('Logo mis à jour !');
    } catch (err) {
      logError('upload', err, { details: { bucket: 'seller-logos' } });
      toast.error('Erreur upload');
    }
    setUploading(false);
  };

  const handleSave = () => {
    if (uploading || uploadingCover) return;
    const slug = profile?.slug || localProfile?.slug || shortSlug(businessName);
    const fullWhatsapp = toE164(dial, whatsapp);
    const payload = {
      business_name: businessName,
      whatsapp_number: fullWhatsapp,
      description,
      category,
      logo_url: logoUrl,
      cover_url: coverUrl,
      welcome_message: welcomeMessage.trim(),
      slug,
      tiktok_url: tiktokUrl.trim() || null,
      tiktok_username: tiktokUsername.trim().replace(/^@/, '') || null,
      tiktok_live_url: tiktokLiveUrl.trim() || null,
      tiktok_is_live: tiktokIsLive,
      instagram_url: instagramUrl.trim() || null,
      facebook_url: facebookUrl.trim() || null,
      facebook_marketplace_url: marketplaceUrl.trim() || null,
      messenger_url: messengerUrl.trim() || null,
      telegram_url: telegramUrl.trim() || null,
      share_enabled_whatsapp: shareEnabled.whatsapp,
      share_enabled_telegram: shareEnabled.telegram,
      share_enabled_messenger: shareEnabled.messenger,
      share_enabled_instagram: shareEnabled.instagram,
      share_enabled_tiktok: shareEnabled.tiktok,
      share_enabled_facebook: shareEnabled.facebook,
      share_enabled_facebook_marketplace: shareEnabled.facebook_marketplace,
      share_message_template: shareTemplate.trim() || null,
    };

    if (isLocalOnly) {
      setLocalProfile(payload);
      enqueueProfile(payload);
      toast.success('Profil enregistré localement 📥', {
        description: 'Sera publié dès que le serveur répondra.',
      });
      return;
    }
    updateProfile.mutate(payload as any, {
      onSuccess: () => toast.success('Profil mis à jour !'),
      onError: () => {
        // Filet de secours : on garde la modif en local + queue
        setLocalProfile(payload);
        enqueueProfile(payload);
        toast.success('Enregistré localement, sync en attente');
      },
    });
  };

  const copyLink = () => {
    const slug = profile?.slug ?? localProfile?.slug;
    if (!slug) return;
    const url = `${window.location.origin}/shop/${slug}`;
    navigator.clipboard.writeText(url);
    toast.success('Lien copié !');
  };

  if (isLoading && !isLocalOnly) {
    return <div className="min-h-screen bg-background p-6 space-y-4">
      <Skeleton className="h-8 w-32" />
      <Skeleton className="h-24 w-24 rounded-full mx-auto" />
      <Skeleton className="h-12 w-full" />
    </div>;
  }

  const displaySlug = profile?.slug ?? localProfile?.slug;

  return (
    <div className="min-h-screen bg-background pb-8">
      <div className="flex items-center gap-3 px-6 py-4">
        <button onClick={() => navigate('/dashboard')} className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-xl font-bold text-foreground">Mon profil</h1>
      </div>

      <div className="px-6 space-y-6">
        {/* Logo */}
        <div className="flex flex-col items-center gap-3">
          <div className="relative">
            {logoUrl ? (
              <img src={logoUrl} alt="Logo" className="w-24 h-24 rounded-full object-cover border-4 border-primary/20" />
            ) : (
              <div className="w-24 h-24 rounded-full bg-muted flex items-center justify-center border-4 border-primary/20">
                <Camera className="w-8 h-8 text-muted-foreground" />
              </div>
            )}
            <label className="absolute bottom-0 right-0 w-8 h-8 bg-primary rounded-full flex items-center justify-center cursor-pointer">
              <Camera className="w-4 h-4 text-primary-foreground" />
              <input type="file" accept="image/*" className="hidden" onChange={uploadLogo} disabled={uploading} />
            </label>
          </div>
        </div>

        <BackendStatusBanner />
        <OfflineQueueBanner />
        <SyncRetryCard />


        {isLocalOnly && (
          <div className="rounded-xl border border-accent/40 bg-accent/10 p-3 text-sm text-foreground">
            Mode hors ligne — ton profil est sauvegardé sur cet appareil et publié dès que le serveur répond.
          </div>
        )}

        {/* Link */}
        {displaySlug && (
          <div className="flex items-center gap-2 bg-muted rounded-xl p-3">
            <p className="flex-1 text-sm text-foreground truncate">
              pacthrax.store/<span className="font-semibold text-primary">{displaySlug}</span>
            </p>
            <button onClick={copyLink} className="text-primary">
              <Copy className="w-5 h-5" />
            </button>
          </div>
        )}

        <div className="space-y-4">
          <section className="space-y-3 border-b border-border pb-6">
            <h2 className="text-base font-semibold">Couverture de ma boutique</h2>
            <div className="overflow-hidden rounded-lg">
              <ShopCover businessName={businessName} coverUrl={coverUrl} welcomeMessage={welcomeMessage} />
            </div>
            <input ref={coverInput} type="file" accept="image/*" aria-label="Photo de couverture" className="hidden" onChange={uploadCover} disabled={uploadingCover} />
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" onClick={() => coverInput.current?.click()} disabled={uploadingCover || !user || !backendAvailable}>
                <ImagePlus className="mr-2 h-4 w-4" />
                {uploadingCover ? 'Envoi en cours…' : coverUrl ? 'Remplacer la couverture' : 'Ajouter une couverture'}
              </Button>
              {coverUrl && <Button type="button" variant="ghost" aria-label="Retirer la couverture" title="Retirer la couverture" disabled={uploadingCover} onClick={() => setCoverUrl('')}><Trash2 className="h-4 w-4" /></Button>}
            </div>
            <label htmlFor="welcome-message" className="block text-sm font-medium">Message de bienvenue</label>
            <Textarea id="welcome-message" value={welcomeMessage} onChange={e => setWelcomeMessage(e.target.value)} maxLength={200} rows={3} placeholder={`Bienvenue chez ${businessName || 'nous'} !`} />
          </section>
          <div className="space-y-2">
            <label className="text-sm font-medium">Nom du business</label>
            <Input value={businessName} onChange={(e) => setBusinessName(e.target.value)} className="h-14 rounded-xl text-lg" maxLength={50} />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">WhatsApp</label>
            <PhoneInput dial={dial} local={whatsapp} onDialChange={setDial} onLocalChange={setWhatsapp} />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Description</label>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} className="rounded-xl" rows={3} maxLength={200} placeholder="Décris ton activité en quelques mots..." />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Catégorie</label>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategory(cat)}
                  className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                    category === cat ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Réseaux & ventes */}
        <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
          <div>
            <h2 className="text-base font-semibold text-foreground">Réseaux & ventes</h2>
            <p className="text-xs text-muted-foreground">
              Les boutons apparaîtront automatiquement sur votre boutique pour les réseaux renseignés.
            </p>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">TikTok</label>
            <Input
              value={tiktokUrl}
              onChange={(e) => setTiktokUrl(e.target.value)}
              placeholder="https://www.tiktok.com/@votreboutique"
              className="rounded-xl"
              inputMode="url"
              autoCapitalize="off"
            />
          </div>

          {/* TikTok Live */}
          <div className="space-y-3 rounded-xl border border-border/70 bg-muted/30 p-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${tiktokIsLive ? 'bg-red-500/15 text-red-500 animate-pulse' : 'bg-muted text-muted-foreground'}`}>
                  <Radio className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-medium">Je suis en LIVE TikTok</p>
                  <p className="text-[11px] text-muted-foreground">Un badge rouge apparaît sur ta boutique.</p>
                </div>
              </div>
              <Switch checked={tiktokIsLive} onCheckedChange={setTiktokIsLive} />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Nom d'utilisateur TikTok</label>
              <Input
                value={tiktokUsername}
                onChange={(e) => setTiktokUsername(e.target.value)}
                placeholder="@votreboutique"
                className="rounded-xl"
                autoCapitalize="off"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Lien du live (optionnel)</label>
              <Input
                value={tiktokLiveUrl}
                onChange={(e) => setTiktokLiveUrl(e.target.value)}
                placeholder="https://www.tiktok.com/@votreboutique/live"
                className="rounded-xl"
                inputMode="url"
                autoCapitalize="off"
              />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Instagram</label>
            <Input
              value={instagramUrl}
              onChange={(e) => setInstagramUrl(e.target.value)}
              placeholder="https://www.instagram.com/votreboutique"
              className="rounded-xl"
              inputMode="url"
              autoCapitalize="off"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Facebook (Page)</label>
            <Input
              value={facebookUrl}
              onChange={(e) => setFacebookUrl(e.target.value)}
              placeholder="https://www.facebook.com/votreboutique"
              className="rounded-xl"
              inputMode="url"
              autoCapitalize="off"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Facebook Marketplace</label>
            <Input
              value={marketplaceUrl}
              onChange={(e) => setMarketplaceUrl(e.target.value)}
              placeholder="https://www.facebook.com/marketplace/item/..."
              className="rounded-xl"
              inputMode="url"
              autoCapitalize="off"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Messenger</label>
            <Input
              value={messengerUrl}
              onChange={(e) => setMessengerUrl(e.target.value)}
              placeholder="https://m.me/votreboutique"
              className="rounded-xl"
              inputMode="url"
              autoCapitalize="off"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Telegram</label>
            <Input
              value={telegramUrl}
              onChange={(e) => setTelegramUrl(e.target.value)}
              placeholder="https://t.me/votreboutique"
              className="rounded-xl"
              inputMode="url"
              autoCapitalize="off"
            />
          </div>
        </div>

        {/* Partage sur les réseaux */}
        <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
          <div>
            <h2 className="text-base font-semibold text-foreground">Partage en un clic</h2>
            <p className="text-xs text-muted-foreground">
              Choisis les réseaux à ouvrir avec le bouton « Tout partager » et personnalise le message.
            </p>
          </div>

          <div className="space-y-2">
            {([
              ['whatsapp', 'WhatsApp'],
              ['telegram', 'Telegram'],
              ['messenger', 'Messenger'],
              ['instagram', 'Instagram'],
              ['tiktok', 'TikTok'],
              ['facebook', 'Facebook'],
              ['facebook_marketplace', 'Facebook Marketplace'],
            ] as const).map(([key, label]) => (
              <div key={key} className="flex items-center justify-between rounded-xl border border-border/60 bg-muted/30 px-3 py-2">
                <span className="text-sm font-medium">{label}</span>
                <Switch
                  checked={shareEnabled[key]}
                  onCheckedChange={(v) => setShareEnabled((s) => ({ ...s, [key]: v }))}
                />
              </div>
            ))}
          </div>

          <div className="space-y-2 pt-2">
            <label className="text-sm font-medium">Message par défaut</label>
            <Textarea
              value={shareTemplate}
              onChange={(e) => setShareTemplate(e.target.value)}
              className="rounded-xl font-mono text-xs"
              rows={6}
              maxLength={600}
              placeholder={'🛍️ {business} — Ma boutique PACTHRAX STORE\n\n✨ Produits phares :\n{products}\n\n👉 Commande ici : {link}'}
            />
            <p className="text-[11px] text-muted-foreground">
              Variables : <code>{'{business}'}</code>, <code>{'{link}'}</code>, <code>{'{products}'}</code>. Laisse vide pour utiliser le message par défaut.
            </p>
          </div>
        </div>


        <Button onClick={handleSave} disabled={uploading || uploadingCover || updateProfile.isPending || (!backendAvailable && !isLocalOnly)} className="w-full h-14 rounded-xl text-lg gap-2" size="lg">
          <Save className="w-5 h-5" />
          {updateProfile.isPending ? 'Sauvegarde...' : (isLocalOnly ? 'Enregistrer localement' : 'Sauvegarder')}
        </Button>
      </div>
    </div>
  );
}
