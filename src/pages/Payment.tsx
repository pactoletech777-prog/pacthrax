import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowLeft, Copy, Check, Clock, ShieldCheck, XCircle, Sparkles, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import { usePaymentSettings, useMyPaymentStatus } from '@/hooks/useShopPayment';
import { useCreateTransaction, useMyTransactions, usePaymentProviders } from '@/hooks/usePaymentTransactions';
import { COUNTRIES, METHOD_TYPE_LABEL, TX_STATUS_LABEL, methodsFor, providersForCountry } from '@/lib/payments/providers';
import { useMyPlan } from '@/hooks/usePlan';
import { PlanPicker } from '@/components/plan/PlanPicker';
import { PLANS, PlanId, expiryLabel, formatAmount } from '@/lib/plans';
import { useAuth } from '@/hooks/useAuth';
import { RedeemCodeCard } from '@/components/payment/RedeemCodeCard';

const OPERATORS = [
  { id: 'mtn', label: 'MTN MoMo', color: 'from-yellow-400 to-yellow-500' },
  { id: 'moov', label: 'Moov Money', color: 'from-blue-500 to-blue-600' },
  { id: 'celtiis', label: 'Celtiis Cash', color: 'from-red-500 to-red-600' },
  { id: 'autre', label: 'Autre', color: 'from-gray-500 to-gray-600' },
] as const;

export default function Payment() {
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const { data: settings, isLoading: sLoad } = usePaymentSettings();
  const { data: status, isLoading: stLoad } = useMyPaymentStatus();
  const createTx = useCreateTransaction();
  const { data: providers = [] } = usePaymentProviders();
  const { data: myTx } = useMyTransactions();

  const { plan: activePlan, expiresAt, expired } = useMyPlan();
  const [plan, setPlan] = useState<PlanId>('pro');
  const [country, setCountry] = useState('BJ');
  const [providerId, setProviderId] = useState('');
  const [methodId, setMethodId] = useState('');
  const [reference, setReference] = useState('');
  const [phone, setPhone] = useState('');
  const [copied, setCopied] = useState<string | null>(null);

  const availableProviders = useMemo(() => providersForCountry(providers, country), [providers, country]);
  const currentProvider = availableProviders.find((p) => p.id === providerId);
  const availableMethods = methodsFor(currentProvider, country);
  useEffect(() => {
    if (!availableProviders.some((p) => p.id === providerId)) setProviderId(availableProviders[0]?.id ?? '');
  }, [availableProviders, providerId]);
  useEffect(() => {
    if (!availableMethods.some((m) => m.id === methodId)) setMethodId(availableMethods[0]?.id ?? '');
  }, [availableMethods, methodId]);

  const pricing = settings?.plans;
  const fee = pricing?.[plan]?.amount ?? PLANS[plan].amount;
  const planDays = pricing?.[plan]?.days ?? PLANS[plan].days;
  const currency = pricing?.currency ?? settings?.fee?.currency ?? 'FCFA';
  const accounts = settings?.accounts ?? {};

  const numberFor = (op: string) =>
    op === 'mtn' ? accounts.mtn : op === 'moov' ? accounts.moov : op === 'celtiis' ? accounts.celtiis : '';

  const copyNumber = (n?: string) => {
    if (!n) return;
    navigator.clipboard.writeText(n);
    setCopied(n);
    toast.success('Numéro copié');
    setTimeout(() => setCopied(null), 1500);
  };

  const handleSubmit = async () => {
    if (!reference.trim() || reference.trim().length < 4) {
      toast.error('Colle la référence de transaction reçue par SMS');
      return;
    }
    try {
      await createTx.mutateAsync({ provider: providerId, method: methodId, country, plan, reference: reference.trim(), phone: phone.trim() });
      toast.success('Paiement enregistré : en attente de confirmation.', { duration: 4000 });
      setReference('');
    } catch (e: any) {
      toast.error(e?.message ?? 'Erreur');
    }
  };

  if (sLoad || stLoad) {
    return (
      <div className="min-h-screen bg-background p-6 space-y-4">
        <Skeleton className="h-32 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  const s = status?.payment_status ?? 'pending';
  const isPaid = !!activePlan;
  const isSubmitted = s === 'submitted';
  const isRejected = s === 'rejected';

  return (
    <div className="min-h-screen bg-background pb-10">
      {/* Hero Cosmic Neon */}
      <div className="relative overflow-hidden bg-gradient-to-br from-primary via-primary to-accent px-6 pt-8 pb-14 rounded-b-[2rem]">
        <div className="absolute inset-0 opacity-30 bg-[radial-gradient(circle_at_20%_20%,rgba(255,255,255,0.4),transparent_50%),radial-gradient(circle_at_80%_60%,rgba(255,255,255,0.25),transparent_50%)]" />
        <div className="relative">
          <button onClick={() => navigate('/dashboard')} className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center mb-4">
            <ArrowLeft className="w-5 h-5 text-white" />
          </button>
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="w-5 h-5 text-white" />
            <p className="text-xs uppercase tracking-widest text-white/80 font-semibold">Formule {PLANS[plan].label}</p>
          </div>
          <h1 className="text-3xl font-bold text-white leading-tight">
            {fee.toLocaleString('fr-FR')} <span className="text-xl font-medium">{currency}</span>
            <span className="text-sm font-medium text-white/80"> / {planDays} jours</span>
          </h1>
          <p className="text-white/90 text-sm mt-2 max-w-xs">
            Choisis ta formule, paie par Mobile Money, ta boutique s'ouvre après validation.
          </p>
        </div>
      </div>

      <div className="px-6 -mt-8 space-y-4">
        {/* Statut actuel */}
        {isPaid && (
          <Card className="border-primary/30 bg-primary/5">
            <CardContent className="p-5 flex items-start gap-3">
              <ShieldCheck className="w-6 h-6 text-primary flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-semibold text-foreground">
                  Formule {activePlan ? PLANS[activePlan].label : ''} active 🎉
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {expiresAt ? `${expiryLabel(expiresAt)} · jusqu'au ${new Date(expiresAt).toLocaleDateString('fr-FR')}` : 'Accès actif.'}
                </p>
                <Button className="mt-3" size="sm" onClick={() => navigate('/dashboard')}>
                  Aller au tableau de bord
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {isSubmitted && (
          <Card className="border-accent/30 bg-accent/5">
            <CardContent className="p-5 flex items-start gap-3">
              <Clock className="w-6 h-6 text-accent flex-shrink-0 mt-0.5 animate-pulse" />
              <div className="flex-1">
                <p className="font-semibold text-foreground">Paiement en cours de vérification</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Référence <span className="font-mono">{status?.payment_reference}</span> — envoyée le{' '}
                  {status?.payment_submitted_at ? new Date(status.payment_submitted_at).toLocaleString('fr-FR') : ''}.
                </p>
                <p className="text-xs text-muted-foreground mt-1">Réponse sous 24h. Tu recevras un mail à la validation.</p>
              </div>
            </CardContent>
          </Card>
        )}

        {isRejected && (
          <Card className="border-destructive/30 bg-destructive/5">
            <CardContent className="p-5 flex items-start gap-3">
              <XCircle className="w-6 h-6 text-destructive flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-semibold text-foreground">Paiement refusé</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {status?.payment_admin_note || "Nous n'avons pas retrouvé la transaction. Vérifie la référence et resoumets."}
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {!isPaid && (
          <>
            {expired && (
              <Card className="border-destructive/40 bg-destructive/5">
                <CardContent className="p-4 text-sm text-foreground">
                  Ta formule a expiré. Choisis une formule ci-dessous pour rouvrir ta boutique.
                </CardContent>
              </Card>
            )}

            {/* Choix de la formule */}
            <div className="space-y-2">
              <p className="font-semibold text-foreground">Choisis ta formule</p>
              <PlanPicker value={plan} onChange={setPlan} pricing={pricing} currentPlan={activePlan} />
            </div>

            {/* Déblocage instantané par code */}
            <RedeemCodeCard onSuccess={() => navigate('/paiement/succes')} />

            <div className="flex items-center gap-3 py-1">
              <div className="flex-1 h-px bg-border" />
              <span className="text-[11px] uppercase tracking-widest text-muted-foreground">ou</span>
              <div className="flex-1 h-px bg-border" />
            </div>

            {/* Étape 1 : envoyer l'argent */}
            <Card>
              <CardContent className="p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <Badge className="bg-primary text-primary-foreground">1</Badge>
                  <p className="font-semibold text-foreground">Paie {formatAmount(fee)} ({PLANS[plan].label})</p>
                </div>

                {(() => {
                  const sas = providers.find((p) => p.id === 'saspay' && p.is_enabled && p.payment_url);
                  if (!sas) return null;
                  return (
                    <>
                      <Button asChild className="w-full h-12">
                        <a href={sas.payment_url!} target="_blank" rel="noopener noreferrer"
                          onClick={() => { setProviderId('saspay'); setCountry('BJ'); }}>
                          Payer avec SasPay
                          <ExternalLink className="ml-2 h-4 w-4 shrink-0" aria-hidden="true" />
                        </a>
                      </Button>
                      <div role="note" className="rounded-lg border border-accent/40 bg-accent/5 p-3 text-sm text-foreground space-y-2">
                        <p>Bénéficiaire : <b>PACTHRAX</b>. Saisis exactement {formatAmount(fee)} et vérifie les frais affichés par SasPay avant de confirmer.</p>
                        <p>Après paiement, choisis « SasPay » à l'étape 2 et colle ta référence. Ta formule reste bloquée jusqu'à la vérification par l'administrateur.</p>
                      </div>
                    </>
                  );
                })()}

                <p className="text-sm font-medium text-muted-foreground">Ou envoie le montant par Mobile Money au numéro ci-dessous</p>
                <div className="grid gap-2">
                  {(['mtn', 'moov', 'celtiis'] as const).map((op) => {
                    const n = numberFor(op);
                    if (!n) return null;
                    const meta = OPERATORS.find((o) => o.id === op)!;
                    return (
                      <button
                        key={op}
                        onClick={() => copyNumber(n)}
                        className={`w-full flex items-center gap-3 p-3 rounded-xl bg-gradient-to-r ${meta.color} text-white shadow-sm active:scale-[.98] transition`}
                      >
                        <div className="flex-1 text-left">
                          <p className="text-[11px] uppercase tracking-wider opacity-90">{meta.label}</p>
                          <p className="text-lg font-bold font-mono">{n}</p>
                        </div>
                        {copied === n ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5 opacity-90" />}
                      </button>
                    );
                  })}
                  {!accounts.mtn && !accounts.moov && !accounts.celtiis && (
                    <div className="p-4 rounded-xl bg-muted text-sm text-muted-foreground">
                      Numéros MoMo non encore configurés. Contacte le support PACTHRAX STORE.
                    </div>
                  )}
                </div>

                {accounts.instructions && (
                  <p className="text-xs text-muted-foreground leading-relaxed">{accounts.instructions}</p>
                )}
              </CardContent>
            </Card>

            {/* Étape 2 : pays / agrégateur / moyen + référence */}
            <Card>
              <CardContent className="p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <Badge className="bg-primary text-primary-foreground">2</Badge>
                  <p className="font-semibold text-foreground">Déclare ton paiement</p>
                </div>

                <label className="block text-xs font-medium text-muted-foreground">Pays
                  <select value={country} onChange={(e) => setCountry(e.target.value)}
                    className="mt-1 w-full h-12 rounded-xl border border-border bg-card text-foreground px-3 text-base">
                    {COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.flag} {c.label}</option>)}
                  </select>
                </label>

                <label className="block text-xs font-medium text-muted-foreground">Agrégateur
                  <select value={providerId} onChange={(e) => setProviderId(e.target.value)}
                    className="mt-1 w-full h-12 rounded-xl border border-border bg-card text-foreground px-3 text-base">
                    {availableProviders.length === 0 && <option value="">Aucun disponible pour ce pays</option>}
                    {availableProviders.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
                  </select>
                </label>

                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-1">Moyen de paiement</p>
                  <div className="grid grid-cols-2 gap-2">
                    {availableMethods.map((m) => (
                      <button key={m.id} type="button" onClick={() => setMethodId(m.id)}
                        className={`px-2 py-2 rounded-lg text-xs font-medium border transition text-left ${
                          methodId === m.id ? 'bg-primary text-primary-foreground border-primary' : 'bg-card text-foreground border-border'}`}>
                        {m.label}<span className="block opacity-70 text-[10px]">{METHOD_TYPE_LABEL[m.type]}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <Input placeholder="Référence de transaction (SMS) — ex : ABC123456789" value={reference}
                  onChange={(e) => setReference(e.target.value)} className="h-12 text-base font-mono" maxLength={64} />
                <Input placeholder="Ton numéro payeur (optionnel)" value={phone}
                  onChange={(e) => setPhone(e.target.value)} className="h-12 text-base" inputMode="tel" maxLength={20} />

                <Button onClick={handleSubmit} disabled={createTx.isPending || !providerId || !methodId}
                  className="w-full h-13 rounded-xl text-base">
                  {createTx.isPending ? 'Envoi…' : 'Envoyer pour vérification'}
                </Button>

                <p className="text-[11px] text-muted-foreground text-center">
                  Ta boutique et ton bouton WhatsApp s'ouvrent uniquement quand le paiement est confirmé.
                </p>
              </CardContent>
            </Card>

            {myTx && myTx.length > 0 && (
              <Card><CardContent className="p-4 space-y-2">
                <p className="font-semibold text-sm text-foreground">Mes paiements</p>
                {myTx.map((t) => (
                  <div key={t.id} className="flex justify-between text-xs">
                    <span className="text-muted-foreground">{new Date(t.created_at).toLocaleDateString('fr-FR')} · {t.amount.toLocaleString('fr-FR')} {t.currency}</span>
                    <span className="font-medium text-foreground">{TX_STATUS_LABEL[t.status]}</span>
                  </div>
                ))}
              </CardContent></Card>
            )}
          </>
        )}

        <button
          onClick={() => signOut().then(() => navigate('/login'))}
          className="w-full text-center text-xs text-muted-foreground underline pt-2"
        >
          Se déconnecter
        </button>
      </div>
    </div>
  );
}
