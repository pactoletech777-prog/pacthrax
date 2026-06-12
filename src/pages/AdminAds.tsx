import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useIsAdmin } from '@/hooks/useAdmin';
import {
  useAdminAds,
  useCreateAd,
  useToggleAd,
  useDeleteAd,
  uploadAdImage,
  type AdKind,
  type AdOrientation,
  type AdPlacement,
} from '@/hooks/useAds';
import { parseVideoEmbed } from '@/lib/video-embed';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { ArrowLeft, Image as ImageIcon, Video as VideoIcon, Trash2, Plus, Megaphone } from 'lucide-react';
import { toast } from 'sonner';

export default function AdminAds() {
  const navigate = useNavigate();
  const { data: isAdmin, isLoading: adminLoading } = useIsAdmin();
  const { data: ads, isLoading } = useAdminAds();
  const createAd = useCreateAd();
  const toggleAd = useToggleAd();
  const deleteAd = useDeleteAd();

  const [kind, setKind] = useState<AdKind>('image');
  const [orientation, setOrientation] = useState<AdOrientation>('landscape');
  const [placement, setPlacement] = useState<AdPlacement>('both');
  const [title, setTitle] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [priority, setPriority] = useState(0);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const reset = () => {
    setTitle('');
    setLinkUrl('');
    setVideoUrl('');
    setPriority(0);
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const media_url = await uploadAdImage(file);
      await createAd.mutateAsync({
        title: title || null,
        kind: 'image',
        orientation,
        placement,
        media_url,
        link_url: linkUrl || null,
        priority,
      });
      toast.success('Publicité image publiée !');
      reset();
    } catch (err: any) {
      toast.error(err?.message || "Erreur lors de l'upload");
    } finally {
      setUploading(false);
    }
  };

  const handleVideoSubmit = async () => {
    const parsed = parseVideoEmbed(videoUrl);
    if (!parsed) {
      toast.error('URL YouTube ou Vimeo invalide');
      return;
    }
    try {
      await createAd.mutateAsync({
        title: title || null,
        kind: 'video',
        orientation,
        placement,
        media_url: videoUrl,
        link_url: null,
        priority,
      });
      toast.success('Publicité vidéo publiée !');
      reset();
    } catch (err: any) {
      toast.error(err?.message || 'Erreur');
    }
  };

  if (adminLoading) {
    return (
      <div className="min-h-screen bg-background p-6 space-y-4">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <Card>
          <CardContent className="p-8 text-center">
            <p className="text-lg font-semibold text-destructive">Accès refusé</p>
            <p className="text-sm text-muted-foreground mt-2">Réservé aux administrateurs.</p>
            <Button onClick={() => navigate('/dashboard')} className="mt-4">Retour</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-10">
      {/* Header */}
      <div className="bg-primary px-6 pt-8 pb-8 rounded-b-3xl">
        <div className="flex items-center gap-3 mb-2">
          <button
            onClick={() => navigate('/admin')}
            className="w-10 h-10 rounded-full bg-primary-foreground/20 flex items-center justify-center"
          >
            <ArrowLeft className="w-5 h-5 text-primary-foreground" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-primary-foreground flex items-center gap-2">
              <Megaphone className="w-5 h-5" /> Régie publicitaire
            </h1>
            <p className="text-xs text-primary-foreground/80">Bannières et vidéos sponsorisées</p>
          </div>
        </div>
      </div>

      <div className="px-6 -mt-4 space-y-4">
        {/* Create form */}
        <Card>
          <CardContent className="p-4 space-y-4">
            <p className="text-sm font-semibold text-foreground">Nouvelle publicité</p>

            <div className="space-y-2">
              <Label>Type</Label>
              <RadioGroup value={kind} onValueChange={(v) => setKind(v as AdKind)} className="flex gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <RadioGroupItem value="image" id="kind-image" />
                  <ImageIcon className="w-4 h-4" /> Image
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <RadioGroupItem value="video" id="kind-video" />
                  <VideoIcon className="w-4 h-4" /> Vidéo
                </label>
              </RadioGroup>
            </div>

            <div className="space-y-2">
              <Label>Orientation</Label>
              <RadioGroup value={orientation} onValueChange={(v) => setOrientation(v as AdOrientation)} className="flex gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <RadioGroupItem value="landscape" id="ori-l" /> Paysage
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <RadioGroupItem value="portrait" id="ori-p" /> Portrait
                </label>
              </RadioGroup>
            </div>

            <div className="space-y-2">
              <Label>Emplacement</Label>
              <RadioGroup value={placement} onValueChange={(v) => setPlacement(v as AdPlacement)} className="flex flex-wrap gap-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <RadioGroupItem value="home" id="pl-h" /> Accueil
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <RadioGroupItem value="shop" id="pl-s" /> Boutiques
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <RadioGroupItem value="both" id="pl-b" /> Les deux
                </label>
              </RadioGroup>
            </div>

            <div className="space-y-2">
              <Label htmlFor="ad-title">Titre (optionnel)</Label>
              <Input id="ad-title" value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="ad-priority">Priorité</Label>
              <Input
                id="ad-priority"
                type="number"
                value={priority}
                onChange={(e) => setPriority(Number(e.target.value) || 0)}
              />
            </div>

            {kind === 'image' ? (
              <>
                <div className="space-y-2">
                  <Label htmlFor="ad-link">Lien externe (optionnel)</Label>
                  <Input
                    id="ad-link"
                    placeholder="https://..."
                    value={linkUrl}
                    onChange={(e) => setLinkUrl(e.target.value)}
                  />
                </div>
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                <Button onClick={() => fileRef.current?.click()} disabled={uploading} className="w-full gap-2">
                  <Plus className="w-4 h-4" />
                  {uploading ? 'Upload en cours…' : "Choisir l'image et publier"}
                </Button>
              </>
            ) : (
              <>
                <div className="space-y-2">
                  <Label htmlFor="ad-video">URL YouTube ou Vimeo</Label>
                  <Input
                    id="ad-video"
                    placeholder="https://youtu.be/... ou https://vimeo.com/..."
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                  />
                </div>
                <Button onClick={handleVideoSubmit} disabled={createAd.isPending} className="w-full gap-2">
                  <Plus className="w-4 h-4" />
                  {createAd.isPending ? 'Publication…' : 'Publier la vidéo'}
                </Button>
              </>
            )}
          </CardContent>
        </Card>

        {/* List */}
        <div className="space-y-3">
          <p className="text-sm font-semibold text-foreground px-1">Publicités existantes</p>
          {isLoading ? (
            [1, 2].map((i) => <Skeleton key={i} className="h-28 w-full rounded-xl" />)
          ) : !ads?.length ? (
            <p className="text-center text-muted-foreground py-8">Aucune publicité</p>
          ) : (
            ads.map((ad) => {
              const parsed = ad.kind === 'video' ? parseVideoEmbed(ad.media_url) : null;
              const preview = ad.kind === 'image' ? ad.media_url : parsed?.thumbnailUrl || '';
              return (
                <Card key={ad.id} className="overflow-hidden">
                  <div className="flex gap-3 p-3">
                    <div
                      className={`flex-shrink-0 rounded-lg overflow-hidden bg-muted ${
                        ad.orientation === 'portrait' ? 'w-14 h-24' : 'w-24 h-14'
                      }`}
                    >
                      {preview ? (
                        <img src={preview} alt="" className="w-full h-full object-cover" loading="lazy" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <VideoIcon className="w-5 h-5 text-muted-foreground" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{ad.title || 'Sans titre'}</p>
                      <div className="flex flex-wrap gap-1 mt-1">
                        <Badge variant="secondary" className="text-[10px]">
                          {ad.kind === 'image' ? 'Image' : 'Vidéo'}
                        </Badge>
                        <Badge variant="secondary" className="text-[10px]">
                          {ad.orientation === 'portrait' ? 'Portrait' : 'Paysage'}
                        </Badge>
                        <Badge variant="outline" className="text-[10px]">
                          {ad.placement === 'home' ? 'Accueil' : ad.placement === 'shop' ? 'Boutiques' : 'Partout'}
                        </Badge>
                        {ad.priority > 0 && (
                          <Badge variant="outline" className="text-[10px]">P{ad.priority}</Badge>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <Switch
                        checked={ad.is_active}
                        onCheckedChange={(v) => toggleAd.mutate({ id: ad.id, is_active: v })}
                      />
                      <Button
                        size="icon"
                        variant="ghost"
                        className="text-destructive h-8 w-8"
                        onClick={() => {
                          if (confirm('Supprimer cette publicité ?')) {
                            deleteAd.mutate(ad.id);
                          }
                        }}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
