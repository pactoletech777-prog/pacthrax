import { useNavigate } from 'react-router';
import { useAuth } from '@/hooks/useAuth';
import { useProfile } from '@/hooks/useProfile';
import { useMyProducts } from '@/hooks/useProducts';
import { useMyOrders } from '@/hooks/useOrders';
import { useIsAdmin } from '@/hooks/useAdmin';
import { useRealtimeOrders } from '@/hooks/useRealtimeOrders';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { formatPrice } from '@/lib/image-utils';
import {
  Plus, Eye, Share2, ShoppingBag, Package, TrendingUp,
  LogOut, User, ChevronRight, ClipboardList, BarChart3, Settings, Bell, Truck, Gift, Sparkles, Radio, QrCode
} from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { useUpdateProfile } from '@/hooks/useProfile';
import BannerCarousel from '@/components/BannerCarousel';
import { BackendStatusBanner } from '@/components/BackendStatusBanner';
import { OfflineQueueBanner } from '@/components/OfflineQueueBanner';
import { useBackendAvailable } from '@/hooks/useBackendAvailable';
import { useLocalAccount, useLocalProfile, useLocalProducts } from '@/hooks/useLocalAccount';
import { toast } from 'sonner';
import { useEffect, useRef } from 'react';
import { MultiShareCard } from '@/components/share/MultiShareCard';
import { useMyPlan } from '@/hooks/usePlan';
import { LockedHint } from '@/components/plan/PlanGate';
import { PLANS, expiryLabel } from '@/lib/plans';
import { Megaphone, Crown, Lock } from 'lucide-react';
import { PACTHRAX STOREQrDialog } from '@/components/share/PACTHRAX STOREQrDialog';

export default function Dashboard() {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { data: profile, isLoading: profileLoading } = useProfile();
  const { data: products, isLoading: productsLoading } = useMyProducts();
  const { data: orders } = useMyOrders();
  const { data: isAdmin } = useIsAdmin();
  const backendAvailable = useBackendAvailable();
  const localAccount = useLocalAccount();
  const localProfile = useLocalProfile();
  const localProducts = useLocalProducts();
  const isLocalOnly = !user && !!localAccount;
  const displayProfile = profile ?? (localProfile ? { ...localProfile, business_name: localProfile.business_name } : null);
  const displayProducts = products ?? localProducts;
  const updateProfile = useUpdateProfile();
  const { plan, daysLeft: planDaysLeft, expiresAt, can } = useMyPlan();
  const goLocked = (path: string, allowed: boolean) => () => navigate(allowed ? path : '/paiement');
  const isLive = !!(profile as any)?.tiktok_is_live;
  const toggleLive = (v: boolean) => {
    if (!profile) return;
    updateProfile.mutate({ tiktok_is_live: v } as any, {
      onSuccess: () => toast.success(v ? '🔴 LIVE TikTok signalé sur ta boutique' : 'LIVE désactivé'),
      onError: () => toast.error('Impossible de mettre à jour le statut'),
    });
  };

  // Enable realtime notifications
  useRealtimeOrders();

  const pendingCount = orders?.filter((o: any) => o.status === 'pending').length ?? 0;

  useEffect(() => {
    if (profile && !profile.business_name) {
      navigate('/setup');
    }
  }, [profile, navigate]);

  const totalOrders = orders?.length ?? 0;
  const totalRevenue = orders?.reduce((sum, o: any) => sum + (o.products?.price ?? 0), 0) ?? 0;

  const shareRef = useRef<HTMLDivElement | null>(null);
  const shareLink = () => {
    if (!displayProfile?.slug) {
      toast.error("Configure d'abord ton lien PACTHRAX STORE");
      return;
    }
    shareRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  if (profileLoading) {
    return (
      <div className="min-h-screen bg-background p-6 space-y-4">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-32 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-6">
      {/* Header */}
      <div className="bg-primary px-6 pt-8 pb-12 rounded-b-3xl">
        <div className="flex items-center justify-between mb-6">
          <div>
            <p className="text-primary-foreground/70 text-sm">Bienvenue 👋</p>
            <h1 className="text-xl font-bold text-primary-foreground">
              {displayProfile?.business_name || 'Ma boutique'}
            </h1>
          </div>
          <div className="flex gap-2">
            <button onClick={() => navigate('/orders')} className="w-10 h-10 rounded-full bg-primary-foreground/20 flex items-center justify-center relative">
              <Bell className="w-5 h-5 text-primary-foreground" />
              {pendingCount > 0 && (
                <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center animate-pulse">
                  {pendingCount}
                </span>
              )}
            </button>
            <button onClick={() => navigate('/profile')} className="w-10 h-10 rounded-full bg-primary-foreground/20 flex items-center justify-center">
              <User className="w-5 h-5 text-primary-foreground" />
            </button>
            <button onClick={signOut} className="w-10 h-10 rounded-full bg-primary-foreground/20 flex items-center justify-center">
              <LogOut className="w-5 h-5 text-primary-foreground" />
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3">
          <Card className="bg-primary-foreground/15 border-0 backdrop-blur-sm">
            <CardContent className="p-4">
              <ShoppingBag className="w-6 h-6 text-accent mb-2" />
              <p className="text-2xl font-bold text-primary-foreground">{totalOrders}</p>
              <p className="text-xs text-primary-foreground/70">Commandes</p>
            </CardContent>
          </Card>
          <Card className="bg-primary-foreground/15 border-0 backdrop-blur-sm">
            <CardContent className="p-4">
              <TrendingUp className="w-6 h-6 text-accent mb-2" />
              <p className="text-2xl font-bold text-primary-foreground">{formatPrice(totalRevenue)}</p>
              <p className="text-xs text-primary-foreground/70">Revenus estimés</p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Banners */}
      <div className="-mt-4 mb-2">
        <BannerCarousel />
      </div>

      {/* Actions */}
      <div className="px-6 space-y-4">
        <BackendStatusBanner />
        <OfflineQueueBanner />
        {isLocalOnly && (
          <div className="rounded-xl border border-accent/40 bg-accent/10 p-3 text-sm text-foreground">
            Mode hors ligne actif — ton compte et tes produits restent sur cet appareil et seront synchronisés dès que le serveur répondra.
          </div>
        )}
        {plan && (
          <button
            onClick={() => navigate('/paiement')}
            className="w-full text-left rounded-2xl border border-primary/30 bg-primary/5 p-4 flex items-center gap-3 active:scale-[0.99] transition-transform"
          >
            <div className="w-11 h-11 rounded-xl bg-primary text-primary-foreground flex items-center justify-center">
              <Crown className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-foreground text-sm">Formule {PLANS[plan].label}</p>
              <p className="text-xs text-muted-foreground">
                {expiresAt ? expiryLabel(expiresAt) : 'Accès actif'}
                {plan !== 'business' ? ' · Améliore ta formule' : ''}
              </p>
            </div>
            {planDaysLeft !== null && planDaysLeft <= 3 && (
              <Badge className="bg-destructive text-destructive-foreground">Bientôt fini</Badge>
            )}
            <ChevronRight className="w-5 h-5 text-muted-foreground" />
          </button>
        )}

        <div className="grid grid-cols-2 gap-3">
          <Button onClick={() => navigate('/products/new')} className="h-20 flex-col gap-1 rounded-xl shadow-sm" variant="default">
            <Plus className="w-6 h-6" />
            <span className="text-xs">Ajouter</span>
          </Button>
          <Button onClick={() => navigate('/orders')} className="h-20 flex-col gap-1 rounded-xl relative shadow-sm" variant="outline">
            <ClipboardList className="w-6 h-6" />
            <span className="text-xs">Commandes</span>
            {pendingCount > 0 && (
              <Badge className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center text-[10px] bg-destructive text-destructive-foreground animate-pulse">
                {pendingCount}
              </Badge>
            )}
          </Button>
          <Button onClick={() => displayProfile?.slug && navigate(`/shop/${displayProfile.slug}`)} className="h-20 flex-col gap-1 rounded-xl shadow-sm" variant="outline">
            <Eye className="w-6 h-6" />
            <span className="text-xs">Ma boutique</span>
          </Button>
          <Button onClick={shareLink} className="h-20 flex-col gap-1 rounded-xl bg-accent text-accent-foreground hover:bg-accent/90 shadow-sm">
            <Share2 className="w-6 h-6" />
            <span className="text-xs">Partager</span>
          </Button>
          {displayProfile?.slug && (
            <PACTHRAX STOREQrDialog
              publicUrl={`${window.location.origin}/shop/${displayProfile.slug}`}
              businessName={displayProfile?.business_name}
              className="h-14 rounded-xl gap-2 col-span-2"
              variant="outline"
            />
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Button onClick={goLocked('/drivers', can('drivers'))} variant="outline" className="h-14 rounded-xl gap-2 flex-col">
            <span className="flex items-center gap-2">
              {can('drivers') ? <Truck className="w-5 h-5" /> : <Lock className="w-4 h-4" />}
              Livreurs
            </span>
            {!can('drivers') && <LockedHint feature="drivers" />}
          </Button>
          <Button onClick={goLocked('/stats', can('stats'))} variant="outline" className="h-14 rounded-xl gap-2 flex-col">
            <span className="flex items-center gap-2">
              {can('stats') ? <BarChart3 className="w-5 h-5" /> : <Lock className="w-4 h-4" />}
              Statistiques
            </span>
            {!can('stats') && <LockedHint feature="stats" />}
          </Button>
        </div>

        {can('own_ads') && (
          <Button onClick={() => navigate('/mes-publicites')} variant="outline" className="w-full h-14 rounded-xl gap-2 border-accent text-accent">
            <Megaphone className="w-5 h-5" />
            Mes publicités
          </Button>
        )}

        {profile?.slug && (
          <div ref={shareRef} className="scroll-mt-4">
            <MultiShareCard
              userId={profile.user_id}
              businessName={profile.business_name || 'Ma boutique'}
              publicUrl={`${window.location.origin}/shop/${profile.slug}`}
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
                messenger: can('share_all') && ((profile as any).share_enabled_messenger ?? true),
                instagram: can('share_all') && ((profile as any).share_enabled_instagram ?? true),
                tiktok: can('share_all') && ((profile as any).share_enabled_tiktok ?? true),
                facebook: can('share_all') && ((profile as any).share_enabled_facebook ?? true),
                facebook_marketplace: can('share_all') && ((profile as any).share_enabled_facebook_marketplace ?? true),
              }}
              messageTemplate={(profile as any).share_message_template ?? null}
            />
          </div>
        )}


        {profile && can('tiktok_live') && (
          <div className={`rounded-2xl p-4 border flex items-center gap-3 ${isLive ? 'border-red-500/50 bg-red-500/10' : 'border-border bg-card'}`}>
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${isLive ? 'bg-red-500 text-white animate-pulse' : 'bg-muted text-muted-foreground'}`}>
              <Radio className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-foreground text-sm">Signaler mon LIVE TikTok</p>
              <p className="text-xs text-muted-foreground">{isLive ? 'Un badge rouge est visible sur ta boutique.' : 'Actives quand tu démarres ton live.'}</p>
            </div>
            <Switch checked={isLive} disabled={updateProfile.isPending || !backendAvailable} onCheckedChange={toggleLive} />
          </div>
        )}

        <button
          onClick={goLocked('/parrainage', can('referral'))}
          className="w-full text-left rounded-2xl p-4 bg-gradient-to-br from-primary via-primary to-accent/70 text-primary-foreground shadow-lg relative overflow-hidden active:scale-[0.99] transition-transform"
        >
          <div className="absolute inset-0 opacity-30 pointer-events-none" style={{ background: 'radial-gradient(circle at 90% 0%, hsl(var(--accent) / 0.6), transparent 50%)' }} />
          <div className="relative flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-primary-foreground/20 flex items-center justify-center">
              <Gift className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold flex items-center gap-1">Parrainage <Sparkles className="w-3.5 h-3.5 text-accent" /></p>
              <p className="text-xs text-primary-foreground/80">Gagne du Premium et de la visibilité en invitant tes amis.</p>
            </div>
            <ChevronRight className="w-5 h-5" />
          </div>
          <div className="relative mt-3 flex items-center justify-between text-xs">
            <span className="rounded-full bg-primary-foreground/15 px-2.5 py-1">
              {(profile as any)?.referral_points ?? 0} pts
            </span>
            <span className="text-primary-foreground/80">Voir mon lien & QR →</span>
          </div>
        </button>

        {isAdmin && (
          <Button onClick={() => navigate('/admin')} variant="outline" className="w-full h-14 rounded-xl gap-2 border-accent text-accent">
            <Settings className="w-5 h-5" />
            Administration
          </Button>
        )}

        {/* Products */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold text-foreground">Mes produits</h2>
            <button onClick={() => navigate('/products')} className="text-sm text-primary flex items-center gap-1">
              Tout voir <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {productsLoading && !isLocalOnly ? (
            <div className="space-y-3">
              {[1, 2].map((i) => <Skeleton key={i} className="h-20 w-full rounded-xl" />)}
            </div>
          ) : !displayProducts?.length ? (
            <Card className="border-dashed">
              <CardContent className="p-8 text-center">
                <Package className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                <p className="text-muted-foreground font-medium">Aucun produit</p>
                <p className="text-sm text-muted-foreground mb-4">Ajoute ton premier produit !</p>
                <Button onClick={() => navigate('/products/new')} className="rounded-xl">
                  <Plus className="w-4 h-4 mr-2" /> Ajouter un produit
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {displayProducts.slice(0, 5).map((product: any) => (
                <Card key={product.id} className="overflow-hidden cursor-pointer hover:shadow-md transition-shadow" onClick={() => !String(product.id).startsWith('lp-') && navigate(`/products/edit/${product.id}`)}>
                  <CardContent className="p-3 flex items-center gap-3">
                    {product.image_url ? (
                      <img src={product.image_url} alt={product.name} className="w-14 h-14 rounded-lg object-cover" loading="lazy" />
                    ) : (
                      <div className="w-14 h-14 rounded-lg bg-muted flex items-center justify-center">
                        <Package className="w-6 h-6 text-muted-foreground" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-foreground truncate">{product.name}</p>
                      <p className="text-sm font-semibold text-primary">{formatPrice(product.price)}</p>
                      <p className={`text-xs ${product.stock > 0 ? 'text-muted-foreground' : 'text-destructive font-medium'}`}>
                        {product.stock > 0 ? `Stock : ${product.stock}` : 'Rupture de stock'}
                      </p>
                    </div>
                    <ChevronRight className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Recent orders */}
        {orders && orders.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-semibold text-foreground">Commandes récentes</h2>
              <button onClick={() => navigate('/orders')} className="text-sm text-primary flex items-center gap-1">
                Tout voir <ChevronRight className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2">
              {orders.slice(0, 5).map((order: any) => (
                <Card key={order.id} className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate('/orders')}>
                  <CardContent className="p-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {order.products?.image_url ? (
                        <img src={order.products.image_url} alt="" className="w-10 h-10 rounded-lg object-cover" loading="lazy" />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center">
                          <Package className="w-4 h-4 text-muted-foreground" />
                        </div>
                      )}
                      <div>
                        <p className="font-medium text-foreground text-sm">{order.products?.name ?? 'Produit'}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(order.created_at).toLocaleDateString('fr-FR')}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-sm font-semibold text-primary">
                        {formatPrice(order.products?.price ?? 0)}
                      </span>
                      {order.status === 'pending' && (
                        <p className="text-[10px] text-amber-600 font-medium">En attente</p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
