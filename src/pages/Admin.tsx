import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { useIsAdmin, useAllProfiles, useAllOrders } from '@/hooks/useAdmin';
import { useAdminBanners, useCreateBanner, useToggleBanner, useDeleteBanner, useUpdateBannerSchedule, uploadBannerImage } from '@/hooks/useBanners';
import { ScheduleFields, ScheduleBadge } from '@/components/admin/ScheduleFields';
import { localToIso, isoToLocal } from '@/lib/schedule';
import { PLAN_ORDER, PLANS, PlanId } from '@/lib/plans';
import { useAdminPendingPayments, useValidatePayment, usePaymentSettings, useUpdatePaymentSettings } from '@/hooks/useShopPayment';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { SellersTab } from '@/components/admin/SellersTab';
import { TransactionsTab } from '@/components/admin/TransactionsTab';
import { ArrowLeft, Users, ShoppingBag, Crown, TrendingUp, Image, Link2, Trash2, Plus, Copy, Check, Megaphone, Wallet, CheckCircle2, XCircle, Gift, Settings2, KeyRound, AlertTriangle } from 'lucide-react';
import { ActivationCodesTab } from '@/components/admin/ActivationCodesTab';
import { ErrorLogsTab } from '@/components/admin/ErrorLogsTab';
import { AdsManager } from '@/components/admin/AdsManager';

import { useErrorLogs, summarizeErrors } from '@/hooks/useErrorLogs';
import { logError } from '@/lib/error-log';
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
  const updateBannerSchedule = useUpdateBannerSchedule();
  const qc = useQueryClient();

  const { data: pendingPayments } = useAdminPendingPayments();
  const validatePayment = useValidatePayment();
  const { data: paySettings } = usePaymentSettings();
  const updatePaySettings = useUpdatePaymentSettings();
  const { data: errorLogs } = useErrorLogs(150);
  const errorStats = summarizeErrors(errorLogs);



  const [bannerTitle, setBannerTitle] = useState('');
  const [bannerLink, setBannerLink] = useState('');
  const [bannerStart, setBannerStart] = useState('');
  const [bannerEnd, setBannerEnd] = useState('');
  const [bannerEdit, setBannerEdit] = useState<Record<string, { start: string; end: string }>>({});
  const [uploading, setUploading] = useState(false);
  const [copied, setCopied] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const [feeAmount, setFeeAmount] = useState<string>('');
  const [planChoice, setPlanChoice] = useState<Record<string, PlanId>>({});
  const [mtn, setMtn] = useState('');
  const [moov, setMoov] = useState('');
  const [celtiis, setCeltiis] = useState('');
  const [instructions, setInstructions] = useState('');
  const [rejectNote, setRejectNote] = useState<Record<string, string>>({});
  const [planPrices, setPlanPrices] = useState<Record<PlanId, { amount: string; days: string }>>({
    basic: { amount: '', days: '' },
    pro: { amount: '', days: '' },
    business: { amount: '', days: '' },
  });

  useEffect(() => {
    if (paySettings) {
      setFeeAmount(String(paySettings.fee.amount ?? ''));
      setMtn(paySettings.accounts.mtn ?? '');
      setMoov(paySettings.accounts.moov ?? '');
      setCeltiis(paySettings.accounts.celtiis ?? '');
      setInstructions(paySettings.accounts.instructions ?? '');
      const p = (paySettings as any).plans ?? {};
      setPlanPrices({
        basic: { amount: String(p.basic?.amount ?? PLANS.basic.amount), days: String(p.basic?.days ?? PLANS.basic.days) },
        pro: { amount: String(p.pro?.amount ?? PLANS.pro.amount), days: String(p.pro?.days ?? PLANS.pro.days) },
        business: { amount: String(p.business?.amount ?? PLANS.business.amount), days: String(p.business?.days ?? PLANS.business.days) },
      });
    }
  }, [paySettings]);

  const saveSettings = async () => {
    try {
      await updatePaySettings.mutateAsync({
        fee: { amount: parseInt(feeAmount || '0', 10), currency: 'FCFA', enabled: true },
        accounts: { mtn: mtn.trim(), moov: moov.trim(), celtiis: celtiis.trim(), instructions: instructions.trim() },
        plans: {
          currency: 'FCFA',
          basic: { label: PLANS.basic.label, amount: parseInt(planPrices.basic.amount || '0', 10), days: parseInt(planPrices.basic.days || '0', 10) },
          pro: { label: PLANS.pro.label, amount: parseInt(planPrices.pro.amount || '0', 10), days: parseInt(planPrices.pro.days || '0', 10) },
          business: { label: PLANS.business.label, amount: parseInt(planPrices.business.amount || '0', 10), days: parseInt(planPrices.business.days || '0', 10) },
        },
      } as any);
      toast.success('Paramètres sauvegardés');
    } catch (e: any) {
      toast.error(e?.message ?? 'Erreur');
    }
  };

  const decide = async (userId: string, decision: 'paid' | 'rejected' | 'offered') => {
    try {
      await validatePayment.mutateAsync({ userId, decision, note: rejectNote[userId], plan: planChoice[userId] ?? null });
      toast.success(decision === 'paid' ? 'Paiement validé ✅' : decision === 'offered' ? 'Accès offert 🎁' : 'Paiement rejeté');
    } catch (e: any) {
      toast.error(e?.message ?? 'Erreur');
    }
  };

  const inviteLink = `${window.location.origin}/join`;

  const togglePremium = async (userId: string, current: boolean) => {
    const { error } = await supabase
      .from('profiles')
      .update({ is_premium: !current } as any)
      .eq('user_id', userId);
    if (error) {
      logError('admin', error, { details: { action: 'toggle-premium', userId } });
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
      await createBanner.mutateAsync({
        title: bannerTitle,
        image_url,
        link_url: bannerLink,
        starts_at: localToIso(bannerStart),
        ends_at: localToIso(bannerEnd),
      });
      setBannerTitle('');
      setBannerLink('');
      setBannerStart('');
      setBannerEnd('');
      toast.success('Bannière ajoutée !');
    } catch (err) {
      logError('upload', err, { details: { bucket: 'banners', action: 'admin-banner' } });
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
              Partagez ce lien pour inviter des commerçants, artisans et freelances à rejoindre PACTHRAX STORE.
            </p>
            <div className="flex gap-2">
              <Input value={inviteLink} readOnly className="text-xs bg-muted" />
              <Button size="icon" variant="outline" onClick={copyInviteLink} className="flex-shrink-0">
                {copied ? <Check className="w-4 h-4 text-primary" /> : <Copy className="w-4 h-4" />}
              </Button>
              <Button
                size="icon"
                className="flex-shrink-0 bg-[#25D366] hover:bg-[#20bd5a] text-white"
                onClick={() => {
                  const text = encodeURIComponent(
                    `🚀 Rejoins PACTHRAX STORE et crée ta boutique en ligne gratuitement !\n\n👉 ${inviteLink}`
                  );
                  window.open(`https://wa.me/?text=${text}`, '_blank');
                }}
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                </svg>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>




      {/* Tabs */}
      <div className="px-6">
        <Tabs defaultValue={new URLSearchParams(window.location.search).get('tab') ?? 'payments'} className="w-full">
          <TabsList className="w-full rounded-xl flex-wrap h-auto">
            <TabsTrigger value="payments" className="flex-1 gap-1">
              <Wallet className="w-3.5 h-3.5" />
              Paiements
              {pendingPayments && pendingPayments.filter((p: any) => p.payment_status === 'submitted').length > 0 && (
                <Badge className="ml-1 h-4 min-w-4 px-1 text-[10px] bg-destructive text-destructive-foreground">
                  {pendingPayments.filter((p: any) => p.payment_status === 'submitted').length}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="transactions" className="flex-1">Transactions</TabsTrigger>
            <TabsTrigger value="sellers" className="flex-1">Vendeurs</TabsTrigger>
            <TabsTrigger value="users" className="flex-1">Utilisateurs</TabsTrigger>
            <TabsTrigger value="codes" className="flex-1 gap-1"><KeyRound className="w-3.5 h-3.5" />Codes</TabsTrigger>
            <TabsTrigger value="orders" className="flex-1">Commandes</TabsTrigger>
            <TabsTrigger value="banners" className="flex-1">Bannières</TabsTrigger>
            <TabsTrigger value="settings" className="flex-1 gap-1"><Settings2 className="w-3.5 h-3.5" />Config</TabsTrigger>
            <TabsTrigger value="errors" className="flex-1 gap-1">
              <AlertTriangle className="w-3.5 h-3.5" />
              Erreurs
              {errorStats.total24h > 0 && (
                <Badge className="ml-1 h-4 min-w-4 px-1 text-[10px] bg-destructive text-destructive-foreground">
                  {errorStats.total24h}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="transactions" className="mt-4">
            <TransactionsTab />
          </TabsContent>
          <TabsContent value="sellers" className="mt-4">
            <SellersTab profiles={profiles as any[]} />
          </TabsContent>

          <TabsContent value="errors" className="mt-4">
            <ErrorLogsTab />
          </TabsContent>

          <TabsContent value="codes" className="mt-4">
            <ActivationCodesTab />
          </TabsContent>


          <TabsContent value="payments" className="mt-4 space-y-3">
            {!pendingPayments?.length ? (
              <Card><CardContent className="p-8 text-center text-sm text-muted-foreground">Aucun paiement à traiter 🎉</CardContent></Card>
            ) : (
              pendingPayments.map((p: any) => (
                <Card key={p.user_id} className={p.payment_status === 'submitted' ? 'border-accent/40' : ''}>
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-foreground truncate">{p.business_name || 'Sans nom'}</p>
                        <p className="text-xs text-muted-foreground">{p.phone || '—'}</p>
                      </div>
                      <Badge variant={p.payment_status === 'submitted' ? 'default' : p.payment_status === 'rejected' ? 'destructive' : 'outline'}>
                        {p.payment_status === 'submitted' ? 'À valider' : p.payment_status === 'rejected' ? 'Rejeté' : 'En attente'}
                      </Badge>
                    </div>
                    {p.payment_status !== 'pending' && (
                      <div className="bg-muted rounded-lg p-3 text-xs space-y-1">
                        <div className="flex justify-between"><span className="text-muted-foreground">Opérateur</span><span className="font-medium uppercase">{p.payment_operator || '—'}</span></div>
                        <div className="flex justify-between"><span className="text-muted-foreground">Référence</span><span className="font-mono font-medium">{p.payment_reference || '—'}</span></div>
                        <div className="flex justify-between"><span className="text-muted-foreground">Numéro payeur</span><span className="font-medium">{p.payment_phone || '—'}</span></div>
                        <div className="flex justify-between"><span className="text-muted-foreground">Montant</span><span className="font-medium">{formatPrice(p.payment_amount || 0)}</span></div>
                        <div className="flex justify-between"><span className="text-muted-foreground">Envoyé le</span><span className="font-medium">{p.payment_submitted_at ? new Date(p.payment_submitted_at).toLocaleString('fr-FR') : '—'}</span></div>
                      </div>
                    )}
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground">
                        Formule demandée : <span className="font-medium text-foreground">{p.payment_plan ? PLANS[p.payment_plan as PlanId].label : '—'}</span>
                      </p>
                      <div className="grid grid-cols-3 gap-2">
                        {PLAN_ORDER.map((id) => {
                          const selected = (planChoice[p.user_id] ?? p.payment_plan ?? 'pro') === id;
                          return (
                            <button
                              key={id}
                              type="button"
                              onClick={() => setPlanChoice({ ...planChoice, [p.user_id]: id })}
                              className={`px-2 py-2 rounded-lg text-xs font-medium border transition ${selected ? 'bg-primary text-primary-foreground border-primary' : 'bg-card text-foreground border-border'}`}
                            >
                              {PLANS[id].label}
                              <span className="block text-[10px] opacity-80">{PLANS[id].days} j</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <Input
                      placeholder="Note (visible si rejet)"
                      value={rejectNote[p.user_id] || ''}
                      onChange={(e) => setRejectNote({ ...rejectNote, [p.user_id]: e.target.value })}
                      className="h-9 text-xs"
                    />
                    <div className="grid grid-cols-3 gap-2">
                      <Button size="sm" onClick={() => decide(p.user_id, 'paid')} className="gap-1">
                        <CheckCircle2 className="w-4 h-4" />Valider
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => decide(p.user_id, 'offered')} className="gap-1">
                        <Gift className="w-4 h-4" />Offrir
                      </Button>
                      <Button size="sm" variant="destructive" onClick={() => decide(p.user_id, 'rejected')} className="gap-1">
                        <XCircle className="w-4 h-4" />Rejeter
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          <TabsContent value="settings" className="mt-4 space-y-3">
            <Card>
              <CardContent className="p-4 space-y-3">
                <p className="text-sm font-semibold">Tarif d'ouverture de boutique</p>
                <div className="flex items-center gap-2">
                  <Input type="number" min={0} value={feeAmount} onChange={(e) => setFeeAmount(e.target.value)} placeholder="2000" />
                  <span className="text-sm text-muted-foreground">FCFA</span>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 space-y-3">
                <p className="text-sm font-semibold">Tarifs des formules</p>
                {PLAN_ORDER.map((id) => (
                  <div key={id} className="grid grid-cols-[1fr_auto_auto] items-center gap-2">
                    <span className="text-sm text-foreground">{PLANS[id].label}</span>
                    <Input
                      type="number"
                      min={0}
                      className="w-28"
                      value={planPrices[id].amount}
                      onChange={(e) => setPlanPrices({ ...planPrices, [id]: { ...planPrices[id], amount: e.target.value } })}
                      placeholder="FCFA"
                    />
                    <Input
                      type="number"
                      min={1}
                      className="w-20"
                      value={planPrices[id].days}
                      onChange={(e) => setPlanPrices({ ...planPrices, [id]: { ...planPrices[id], days: e.target.value } })}
                      placeholder="jours"
                    />
                  </div>
                ))}
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 space-y-3">
                <p className="text-sm font-semibold">Numéros MoMo affichés aux vendeurs</p>
                <Input placeholder="MTN MoMo — ex : +229 XX XX XX XX" value={mtn} onChange={(e) => setMtn(e.target.value)} />
                <Input placeholder="Moov Money" value={moov} onChange={(e) => setMoov(e.target.value)} />
                <Input placeholder="Celtiis Cash (optionnel)" value={celtiis} onChange={(e) => setCeltiis(e.target.value)} />
                <Textarea
                  placeholder="Instructions affichées sous les numéros"
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  rows={3}
                />
                <Button onClick={saveSettings} disabled={updatePaySettings.isPending} className="w-full">
                  {updatePaySettings.isPending ? 'Sauvegarde…' : 'Sauvegarder'}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>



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
            <Tabs defaultValue="home" className="w-full">
              <TabsList className="w-full rounded-xl">
                <TabsTrigger value="home" className="flex-1 gap-1"><Image className="w-3.5 h-3.5" />Accueil</TabsTrigger>
                <TabsTrigger value="ads" className="flex-1 gap-1"><Megaphone className="w-3.5 h-3.5" />Publicités</TabsTrigger>
              </TabsList>

              <TabsContent value="home" className="mt-4 space-y-4">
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
                <ScheduleFields
                  idPrefix="banner"
                  startValue={bannerStart}
                  endValue={bannerEnd}
                  onStartChange={setBannerStart}
                  onEndChange={setBannerEnd}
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
                      <p className="text-xs font-medium text-foreground mt-1">
                        {(b.click_count ?? 0).toLocaleString('fr-FR')} clic{(b.click_count ?? 0) > 1 ? 's' : ''}
                      </p>
                      <div className="mt-1"><ScheduleBadge item={b} /></div>
                      {bannerEdit[b.id] ? (
                        <div className="mt-2 space-y-2">
                          <ScheduleFields
                            idPrefix={`banner-${b.id}`}
                            startValue={bannerEdit[b.id].start}
                            endValue={bannerEdit[b.id].end}
                            onStartChange={(v) => setBannerEdit(s => ({ ...s, [b.id]: { ...s[b.id], start: v } }))}
                            onEndChange={(v) => setBannerEdit(s => ({ ...s, [b.id]: { ...s[b.id], end: v } }))}
                          />
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              onClick={async () => {
                                try {
                                  await updateBannerSchedule.mutateAsync({
                                    id: b.id,
                                    starts_at: localToIso(bannerEdit[b.id].start),
                                    ends_at: localToIso(bannerEdit[b.id].end),
                                  });
                                  setBannerEdit(s => { const n = { ...s }; delete n[b.id]; return n; });
                                  toast.success('Programmation enregistrée');
                                } catch (e: any) {
                                  toast.error(e?.message ?? 'Erreur');
                                }
                              }}
                            >
                              Enregistrer
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => setBannerEdit(s => { const n = { ...s }; delete n[b.id]; return n; })}>
                              Annuler
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="mt-1 h-7 px-2 text-xs"
                          onClick={() => setBannerEdit(s => ({ ...s, [b.id]: { start: isoToLocal(b.starts_at), end: isoToLocal(b.ends_at) } }))}
                        >
                          Programmer
                        </Button>
                      )}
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

              <TabsContent value="ads" className="mt-4">
                <AdsManager />
              </TabsContent>
            </Tabs>
          </TabsContent>

        </Tabs>
      </div>
    </div>
  );
}
