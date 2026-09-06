import { useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { ArrowLeft, Image as ImageIcon, Megaphone, Plus, Trash2, Video as VideoIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { ScheduleFields } from '@/components/admin/ScheduleFields';
import { localToIso } from '@/lib/schedule';
import { parseVideoEmbed } from '@/lib/video-embed';
import {
  useMyAds, useCreateAd, useToggleAd, useDeleteAd, uploadAdImage,
  type AdKind, type AdOrientation, type AdPlacement,
} from '@/hooks/useAds';
import { useAuth } from '@/hooks/useAuth';

const MAX_ADS = 3;

export default function SellerAds() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: ads, isLoading } = useMyAds(user?.id);
  const createAd = useCreateAd();
  const toggleAd = useToggleAd();
  const deleteAd = useDeleteAd();

  const [kind, setKind] = useState<AdKind>('image');
  const [orientation, setOrientation] = useState<AdOrientation>('landscape');
  const [placement, setPlacement] = useState<AdPlacement>('both');
  const [title, setTitle] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const reachedLimit = (ads?.length ?? 0) >= MAX_ADS;

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadAdImage(file);
      setMediaUrl(url);
      toast.success('Visuel envoyé');
    } catch {
      toast.error("Échec de l'envoi du visuel");
    } finally {
      setUploading(false);
    }
  };

  const submit = async () => {
    if (reachedLimit) {
      toast.error(`Maximum ${MAX_ADS} publicités actives`);
      return;
    }
    let media = mediaUrl;
    if (kind === 'video') {
      const embed = parseVideoEmbed(videoUrl);
      if (!embed) {
        toast.error('Lien vidéo non reconnu (YouTube, TikTok…)');
        return;
      }
      media = videoUrl.trim();
    }
    if (!media) {
      toast.error('Ajoute un visuel ou un lien vidéo');
      return;
    }
    try {
      await createAd.mutateAsync({
        title: title.trim() || null,
        kind,
        orientation,
        placement,
        media_url: media,
        link_url: linkUrl.trim() || null,
        priority: 0,
        is_active: true,
        starts_at: localToIso(startsAt),
        ends_at: localToIso(endsAt),
        owner_id: user!.id,
      } as any);
      toast.success('Publicité créée');
      setTitle(''); setLinkUrl(''); setVideoUrl(''); setMediaUrl('');
      setStartsAt(''); setEndsAt('');
      if (fileRef.current) fileRef.current.value = '';
    } catch (e: any) {
      toast.error(e?.message ?? 'Création impossible');
    }
  };

  return (
    <div className="min-h-screen bg-background pb-10">
      <div className="bg-primary px-6 pt-8 pb-10 rounded-b-3xl">
        <button onClick={() => navigate('/dashboard')} className="w-10 h-10 rounded-full bg-primary-foreground/20 flex items-center justify-center mb-4">
          <ArrowLeft className="w-5 h-5 text-primary-foreground" />
        </button>
        <div className="flex items-center gap-2">
          <Megaphone className="w-5 h-5 text-accent" />
          <h1 className="text-xl font-bold text-primary-foreground">Mes publicités</h1>
        </div>
        <p className="text-primary-foreground/80 text-sm mt-1">
          Formule Business : diffuse jusqu'à {MAX_ADS} bannières ou vidéos dans l'app.
        </p>
      </div>

      <div className="px-6 -mt-6 space-y-4">
        <Card>
          <CardContent className="p-5 space-y-4">
            <p className="font-semibold text-foreground">Nouvelle publicité</p>

            <div className="grid grid-cols-2 gap-2">
              <Button type="button" variant={kind === 'image' ? 'default' : 'outline'} onClick={() => setKind('image')} className="gap-2">
                <ImageIcon className="w-4 h-4" /> Image
              </Button>
              <Button type="button" variant={kind === 'video' ? 'default' : 'outline'} onClick={() => setKind('video')} className="gap-2">
                <VideoIcon className="w-4 h-4" /> Vidéo
              </Button>
            </div>

            <div className="space-y-2">
              <Label htmlFor="ad-title">Titre (optionnel)</Label>
              <Input id="ad-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Promo du weekend" />
            </div>

            {kind === 'image' ? (
              <div className="space-y-2">
                <Label htmlFor="ad-file">Visuel</Label>
                <Input id="ad-file" ref={fileRef} type="file" accept="image/*" onChange={handleUpload} />
                {uploading && <p className="text-xs text-muted-foreground">Envoi en cours…</p>}
                {mediaUrl && <img src={mediaUrl} alt="Aperçu de la publicité" className="rounded-xl w-full object-cover max-h-40" />}
              </div>
            ) : (
              <div className="space-y-2">
                <Label htmlFor="ad-video">Lien vidéo</Label>
                <Input id="ad-video" value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="https://www.tiktok.com/@…" />
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="ad-link">Lien au clic (optionnel)</Label>
              <Input id="ad-link" value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} placeholder="https://…" />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Format</Label>
                <RadioGroup value={orientation} onValueChange={(v) => setOrientation(v as AdOrientation)} className="flex gap-4">
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="landscape" id="o-l" /><Label htmlFor="o-l" className="text-sm">Paysage</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="portrait" id="o-p" /><Label htmlFor="o-p" className="text-sm">Portrait</Label>
                  </div>
                </RadioGroup>
              </div>
              <div className="space-y-2">
                <Label>Emplacement</Label>
                <RadioGroup value={placement} onValueChange={(v) => setPlacement(v as AdPlacement)} className="flex gap-3">
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="home" id="p-h" /><Label htmlFor="p-h" className="text-sm">Accueil</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="both" id="p-b" /><Label htmlFor="p-b" className="text-sm">Partout</Label>
                  </div>
                </RadioGroup>
              </div>
            </div>

            <ScheduleFields
              idPrefix="seller-ad"
              startValue={startsAt}
              endValue={endsAt}
              onStartChange={setStartsAt}
              onEndChange={setEndsAt}
            />


            <Button onClick={submit} disabled={createAd.isPending || uploading || reachedLimit} className="w-full h-12 rounded-xl gap-2">
              <Plus className="w-4 h-4" /> {reachedLimit ? `Limite de ${MAX_ADS} atteinte` : 'Publier'}
            </Button>
          </CardContent>
        </Card>

        <div className="space-y-3">
          <p className="font-semibold text-foreground">Mes campagnes</p>
          {isLoading ? (
            <Skeleton className="h-24 w-full rounded-xl" />
          ) : !ads?.length ? (
            <Card className="border-dashed">
              <CardContent className="p-6 text-center text-sm text-muted-foreground">
                Aucune publicité pour le moment.
              </CardContent>
            </Card>
          ) : (
            ads.map((ad) => (
              <Card key={ad.id}>
                <CardContent className="p-4 flex items-center gap-3">
                  {ad.kind === 'image' ? (
                    <img src={ad.media_url} alt={ad.title ?? 'Publicité'} className="w-16 h-16 rounded-lg object-cover" loading="lazy" />
                  ) : (
                    <div className="w-16 h-16 rounded-lg bg-muted flex items-center justify-center">
                      <VideoIcon className="w-6 h-6 text-muted-foreground" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-foreground truncate">{ad.title || 'Sans titre'}</p>
                    <Badge variant={ad.is_active ? 'default' : 'outline'} className="mt-1 text-[10px]">
                      {ad.is_active ? 'En ligne' : 'En pause'}
                    </Badge>
                  </div>
                  <Switch
                    checked={ad.is_active}
                    aria-label="Activer la publicité"
                    onCheckedChange={(v) => toggleAd.mutate({ id: ad.id, is_active: v })}
                  />
                  <button
                    aria-label="Supprimer la publicité"
                    onClick={() => deleteAd.mutate(ad.id)}
                    className="w-9 h-9 rounded-lg bg-destructive/10 text-destructive flex items-center justify-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
