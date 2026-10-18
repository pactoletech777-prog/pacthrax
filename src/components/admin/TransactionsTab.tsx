import { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { useAdminTransactions, useSetTransactionStatus, usePaymentProviders, useToggleProvider } from '@/hooks/usePaymentTransactions';
import { TX_STATUS_LABEL, TxStatus } from '@/lib/payments/providers';
import { PLANS } from '@/lib/plans';

const FILTERS: (TxStatus | 'ALL')[] = ['PENDING', 'SUCCESS', 'FAILED', 'ALL'];

export function TransactionsTab() {
  const focusId = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('tx') : null;
  const [filter, setFilter] = useState<TxStatus | 'ALL'>(focusId ? 'ALL' : 'PENDING');
  const { data: txs, isLoading } = useAdminTransactions(filter);
  useEffect(() => {
    if (focusId && txs?.length) document.getElementById(`tx-${focusId}`)?.scrollIntoView({ block: 'center' });
  }, [focusId, txs]);
  const { data: providers } = usePaymentProviders();
  const setStatus = useSetTransactionStatus();
  const toggle = useToggleProvider();

  const act = async (id: string, status: TxStatus) => {
    try { await setStatus.mutateAsync({ id, status }); toast.success(`Transaction : ${TX_STATUS_LABEL[status]}`); }
    catch (e: any) { toast.error(e?.message ?? 'Erreur'); }
  };

  return (
    <div className="space-y-4">
      <Card><CardContent className="p-4 space-y-2">
        <p className="font-semibold text-sm text-foreground">Agrégateurs</p>
        <p className="text-[11px] text-muted-foreground">Les clés API se configurent côté serveur (secrets), jamais ici.</p>
        {providers?.map((p) => (
          <div key={p.id} className="flex items-center justify-between text-sm">
            <span className="text-foreground">{p.label} <span className="text-muted-foreground text-xs">({p.countries.join(', ')} · {p.mode})</span></span>
            <Switch checked={p.is_enabled} disabled={p.mode !== 'manual'}
              onCheckedChange={(v) => toggle.mutate({ id: p.id, is_enabled: v })} />
          </div>
        ))}
        <p className="text-[11px] text-muted-foreground">Les agrégateurs automatiques s'activeront une fois leurs clés et leur notification de paiement branchées.</p>
      </CardContent></Card>

      <div className="flex gap-2 flex-wrap">
        {FILTERS.map((f) => (
          <Button key={f} size="sm" variant={filter === f ? 'default' : 'outline'} onClick={() => setFilter(f)}>
            {f === 'ALL' ? 'Toutes' : TX_STATUS_LABEL[f]}
          </Button>
        ))}
      </div>

      {isLoading && <p className="text-sm text-muted-foreground">Chargement…</p>}
      {txs?.length === 0 && <p className="text-sm text-muted-foreground">Aucune transaction.</p>}
      {txs?.map((t) => (
        <Card key={t.id} id={`tx-${t.id}`} className={t.id === focusId ? 'ring-2 ring-primary' : ''}><CardContent className="p-4 space-y-2 text-sm">
          <div className="flex justify-between items-center">
            <span className="font-semibold text-foreground">{t.amount.toLocaleString('fr-FR')} {t.currency} · {PLANS[t.product]?.label}</span>
            <Badge variant={t.status === 'SUCCESS' ? 'default' : t.status === 'PENDING' ? 'secondary' : 'destructive'}>{TX_STATUS_LABEL[t.status]}</Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            {t.provider} · {t.method} · {t.country} · réf. <span className="font-mono">{t.reference ?? '—'}</span>
            {t.payer_phone ? ` · ${t.payer_phone}` : ''}
          </p>
          <p className="text-[11px] text-muted-foreground">
            Créée {new Date(t.created_at).toLocaleString('fr-FR')}
            {t.validated_at ? ` · validée ${new Date(t.validated_at).toLocaleString('fr-FR')}` : ''} · ID {t.id.slice(0, 8)}
          </p>
          {t.status === 'PENDING' && (
            <div className="flex gap-2 flex-wrap">
              <Button size="sm" onClick={() => act(t.id, 'SUCCESS')}>Valider</Button>
              <Button size="sm" variant="destructive" onClick={() => act(t.id, 'FAILED')}>Refuser</Button>
              <Button size="sm" variant="outline" onClick={() => act(t.id, 'EXPIRED')}>Expirée</Button>
              <Button size="sm" variant="outline" onClick={() => act(t.id, 'CANCELLED')}>Annuler</Button>
            </div>
          )}
          {t.status === 'SUCCESS' && (
            <Button size="sm" variant="outline" onClick={() => act(t.id, 'REFUNDED')}>Marquer remboursée</Button>
          )}
        </CardContent></Card>
      ))}
    </div>
  );
}
