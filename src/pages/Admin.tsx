import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useIsAdmin, useAllProfiles, useAllOrders } from '@/hooks/useAdmin';
import { useAdminBanners, useCreateBanner, useToggleBanner, useDeleteBanner, uploadBannerImage } from '@/hooks/useBanners';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft, Users, ShoppingBag, Crown, TrendingUp, Image, Link2, Trash2, Plus, Copy, Check } from 'lucide-react';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';
import { formatPrice } from '@/lib/image-utils';

export default function Admin() {
  const navigate = useNavigate();
  const { data: isAdmin, isLoading: adminLoading } = useIsAdmin();
  const { data: profiles, isLoading: profilesLoading } = useAllProfiles();
  const { data: orders } = useAllOrders();
  const { data: banners, isLoading: bannersLoading } = useAdminBanners();
  const createBanner = useCreateBanner();
  const toggleBanner = useToggleBanner();
  const deleteBanner = useDeleteBanner();
  const qc = useQueryClient();

  const [bannerTitle, setBannerTitle] = useState('');
  const [bannerLink, setBannerLink] = useState('');
  const [uploading, setUploading] = useState(false);
  const [copied, setCopied] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const inviteLink = `${window.location.origin}/login`;

  const togglePremium = async (userId: string, current: boolean) => {
    const { error } = await supabase
      .from('profiles')
      .update({ is_premium: !current } as any)
      .eq('user_id', userId);
    if (error) {
      toast.error('Erreur lors de la mise à jour');
      return;
    }
    toast.success(!current ? 'Compte passé en premium' : 'Compte repassé en gratuit');
    qc.invalidateQueries({ queryKey: ['admin-profiles'] });
  };

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const image_url = await uploadBannerImage(file);
      await createBanner.mutateAsync({ title: bannerTitle, image_url, link_url: bannerLink });
      setBannerTitle('');
      setBannerLink('');
      toast.success('Bannière ajoutée !');
    } catch {
      toast.error("Erreur lors de l'upload");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const copyInviteLink = () => {
    navigator.clipboard.writeText(inviteLink);
    setCopied(true);
    toast.success('Lien copié !');
    setTimeout(() => setCopied(false), 2000);
  };

  if (adminLoading) {
    return (
      <div className="min-h-screen bg-background p-6 space-y-4">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-32 w-full rounded-xl" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <Card>
          <CardContent className="p-8 text-center">
            <p className="text-lg font-semibold text-destructive">Accès refusé</p>
            <p className="text-sm text-muted-foreground mt-2">Vous n'avez pas les droits administrateur.</p>
            <Button onClick={() => navigate('/dashboard')} className="mt-4">Retour</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const totalUsers = profiles?.length ?? 0;
  const premiumUsers = profiles?.filter((p: any) => p.is_premium).length ?? 0;
  const totalOrders = orders?.length ?? 0;
  const totalRevenue = orders?.reduce((sum, o: any) => sum + (o.products?.price ?? 0), 0) ?? 0;

  return (
    <div className="min-h-screen bg-background pb-6">
      {/* Header */}
      <div className="bg-primary px-6 pt-8 pb-10 rounded-b-3xl">
        <div className="flex items-center gap-3 mb-6">
          <button onClick={() => navigate('/dashboard')} className="w-10 h-10 rounded-full bg-primary-foreground/20 flex items-center justify-center">
            <ArrowLeft className="w-5 h-5 text-primary-foreground" />
          </button>
          <h1 className="text-xl font-bold text-primary-foreground">Administration</h1>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Card className="bg-primary-foreground/15 border-0">
            <CardContent className="p-3">
              <Users className="w-5 h-5 text-accent mb-1" />
              <p className="text-2xl font-bold text-primary-foreground">{totalUsers}</p>
              <p className="text-xs text-primary-foreground/70">Utilisateurs</p>
            </CardContent>
          </Card>
          <Card className="bg-primary-foreground/15 border-0">
            <CardContent className="p-3">
              <Crown className="w-5 h-5 text-accent mb-1" />
              <p className="text-2xl font-bold text-primary-foreground">{premiumUsers}</p>
              <p className="text-xs text-primary-foreground/70">Premium</p>
            </CardContent>
          </Card>
          <Card className="bg-primary-foreground/15 border-0">
            <CardContent className="p-3">
              <ShoppingBag className="w-5 h-5 text-accent mb-1" />
              <p className="text-2xl font-bold text-primary-foreground">{totalOrders}</p>
              <p className="text-xs text-primary-foreground/70">Commandes</p>
            </CardContent>
          </Card>
          <Card className="bg-primary-foreground/15 border-0">
            <CardContent className="p-3">
              <TrendingUp className="w-5 h-5 text-accent mb-1" />
              <p className="text-2xl font-bold text-primary-foreground">{formatPrice(totalRevenue)}</p>
              <p className="text-xs text-primary-foreground/70">Revenus totaux</p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Invite Link */}
      <div className="px-6 -mt-4 mb-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <Link2 className="w-4 h-4 text-primary" />
              <p className="text-sm font-semibold text-foreground">Lien d'invitation</p>
            </div>
            <p className="text-xs text-muted-foreground mb-3">
              Partagez ce lien pour inviter des commerçants, artisans et freelances à rejoindre PayLink.
            </p>
            <div className="flex gap-2">
              <Input value={inviteLink} readOnly className="text-xs bg-muted" />
              <Button size="icon" variant="outline" onClick={copyInviteLink} className="flex-shrink-0">
                {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <div className="px-6">
        <Tabs defaultValue="users" className="w-full">
          <TabsList className="w-full rounded-xl">
            <TabsTrigger value="users" className="flex-1">Utilisateurs</TabsTrigger>
            <TabsTrigger value="orders" className="flex-1">Commandes</TabsTrigger>
            <TabsTrigger value="banners" className="flex-1">Bannières</TabsTrigger>
          </TabsList>

          <TabsContent value="users" className="mt-4 space-y-3">
            {profilesLoading ? (
              [1, 2, 3].map(i => <Skeleton key={i} className="h-20 w-full rounded-xl" />)
            ) : (
              profiles?.map((p: any) => (
                <Card key={p.id}>
                  <CardContent className="p-4 flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-foreground truncate">
                          {p.business_name || 'Sans nom'}
                        </p>
                        {p.is_premium && (
                          <Badge className="bg-accent text-accent-foreground text-[10px]">Premium</Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">{p.phone || p.whatsapp_number || '—'}</p>
                      <p className="text-xs text-muted-foreground">{p.category || 'Sans catégorie'}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">{p.is_premium ? 'Payant' : 'Gratuit'}</span>
                      <Switch
                        checked={p.is_premium}
                        onCheckedChange={() => togglePremium(p.user_id, p.is_premium)}
                      />
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          <TabsContent value="orders" className="mt-4 space-y-3">
            {orders?.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">Aucune commande</p>
            ) : (
              orders?.slice(0, 50).map((order: any) => (
                <Card key={order.id}>
                  <CardContent className="p-3 flex items-center justify-between">
                    <div>
                      <p className="font-medium text-foreground text-sm">{order.products?.name ?? 'Produit'}</p>
                      <p className="text-xs text-muted-foreground">
                        {order.customer_name || 'Client'} • {new Date(order.created_at).toLocaleDateString('fr-FR')}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={order.status === 'delivered' ? 'default' : order.status === 'confirmed' ? 'secondary' : 'outline'} className="text-[10px]">
                        {order.status === 'pending' ? 'En attente' : order.status === 'confirmed' ? 'Confirmée' : 'Livrée'}
                      </Badge>
                      <span className="text-sm font-semibold text-primary">
                        {formatPrice(order.products?.price ?? 0)}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          <TabsContent value="banners" className="mt-4 space-y-4">
            {/* Add banner form */}
            <Card>
              <CardContent className="p-4 space-y-3">
                <div className="flex items-center gap-2 mb-1">
                  <Image className="w-4 h-4 text-primary" />
                  <p className="text-sm font-semibold text-foreground">Nouvelle bannière</p>
                </div>
                <Input
                  placeholder="Titre (optionnel)"
                  value={bannerTitle}
                  onChange={e => setBannerTitle(e.target.value)}
                />
                <Input
                  placeholder="Lien externe (optionnel)"
                  value={bannerLink}
                  onChange={e => setBannerLink(e.target.value)}
                />
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleBannerUpload}
                />
                <Button
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading}
                  className="w-full gap-2"
                >
                  <Plus className="w-4 h-4" />
                  {uploading ? 'Upload en cours…' : 'Choisir une image et publier'}
                </Button>
              </CardContent>
            </Card>

            {/* Existing banners */}
            {bannersLoading ? (
              [1, 2].map(i => <Skeleton key={i} className="h-24 w-full rounded-xl" />)
            ) : !banners?.length ? (
              <p className="text-center text-muted-foreground py-8">Aucune bannière</p>
            ) : (
              banners.map((b: any) => (
                <Card key={b.id} className="overflow-hidden">
                  <img src={b.image_url} alt={b.title} className="w-full h-28 object-cover" />
                  <CardContent className="p-3 flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{b.title || 'Sans titre'}</p>
                      <p className="text-xs text-muted-foreground truncate">{b.link_url || 'Pas de lien'}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={b.is_active}
                        onCheckedChange={(val) => toggleBanner.mutate({ id: b.id, is_active: val })}
                      />
                      <Button
                        size="icon"
                        variant="ghost"
                        className="text-destructive"
                        onClick={() => {
                          deleteBanner.mutate(b.id);
                          toast.success('Bannière supprimée');
                        }}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
