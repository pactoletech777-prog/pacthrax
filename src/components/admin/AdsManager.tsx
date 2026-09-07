import { useRef, useState } from 'react';
import {
  useAdminAds,
  useCreateAd,
  useToggleAd,
  useDeleteAd,
  useUpdateAdSchedule,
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
import { Image as ImageIcon, Video as VideoIcon, Trash2, Plus, CalendarClock, Check } from 'lucide-react';
import { ScheduleFields, ScheduleBadge } from '@/components/admin/ScheduleFields';
import { localToIso, isoToLocal } from '@/lib/schedule';
import { toast } from 'sonner';

export function AdsManager() {
  const { data: ads, isLoading } = useAdminAds();
  const createAd = useCreateAd();
  const toggleAd = useToggleAd();
  const deleteAd = useDeleteAd();
  const updateSchedule = useUpdateAdSchedule();

  const [kind, setKind] = useState<AdKind>('image');
  const [orientation, setOrientation] = useState<AdOrientation>('landscape');
  const [placement, setPlacement] = useState<AdPlacement>('both');
  const [title, setTitle] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [priority, setPriority] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [editing, setEditing] = useState<Record<string, { start: string; end: string }>>({});
  const fileRef = useRef<HTMLInputElement>(null);

  const reset = () => {
    setTitle('');
    setLinkUrl('');
    setVideoUrl('');
    setPriority(0);
    setStartsAt('');
    setEndsAt('');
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
        starts_at: localToIso(startsAt),
        ends_at: localToIso(endsAt),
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
        starts_at: localToIso(startsAt),
        ends_at: localToIso(endsAt),
      });
      toast.success('Publicité vidéo publiée !');
      reset();
    } catch (err: any) {
      toast.error(err?.message || 'Erreur');
    }
  };

  return (
    <div className="space-y-4">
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

          <ScheduleFields
            idPrefix="ad"
            startValue={startsAt}
            endValue={endsAt}
            onStartChange={setStartsAt}
            onEndChange={setEndsAt}
          />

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
                      <Badge variant="outline" className="text-[10px]">
                        {((ad as any).click_count ?? 0)} clic{(((ad as any).click_count ?? 0) > 1) ? 's' : ''}
                      </Badge>
                      <ScheduleBadge item={ad} />
                    </div>
                    {editing[ad.id] ? (
                      <div className="mt-2 space-y-2">
                        <ScheduleFields
                          idPrefix={`ad-${ad.id}`}
                          startValue={editing[ad.id].start}
                          endValue={editing[ad.id].end}
                          onStartChange={(v) => setEditing((s) => ({ ...s, [ad.id]: { ...s[ad.id], start: v } }))}
                          onEndChange={(v) => setEditing((s) => ({ ...s, [ad.id]: { ...s[ad.id], end: v } }))}
                        />
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            className="gap-1"
                            onClick={async () => {
                              try {
                                await updateSchedule.mutateAsync({
                                  id: ad.id,
                                  starts_at: localToIso(editing[ad.id].start),
                                  ends_at: localToIso(editing[ad.id].end),
                                });
                                setEditing((s) => { const n = { ...s }; delete n[ad.id]; return n; });
                                toast.success('Programmation enregistrée');
                              } catch (e: any) {
                                toast.error(e?.message || 'Erreur');
                              }
                            }}
                          >
                            <Check className="w-3.5 h-3.5" /> Enregistrer
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setEditing((s) => { const n = { ...s }; delete n[ad.id]; return n; })}
                          >
                            Annuler
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="mt-1 h-7 px-2 text-xs gap-1"
                        onClick={() =>
                          setEditing((s) => ({
                            ...s,
                            [ad.id]: { start: isoToLocal(ad.starts_at), end: isoToLocal(ad.ends_at) },
                          }))
                        }
                      >
                        <CalendarClock className="w-3.5 h-3.5" /> Programmer
                      </Button>
                    )}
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
  );
}

export default AdsManager;
