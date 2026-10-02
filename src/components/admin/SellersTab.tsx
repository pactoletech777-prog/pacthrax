import { useMemo, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { ExternalLink } from 'lucide-react';

type Filter = 'all' | 'paid' | 'unpaid';

const STATUS_LABEL: Record<string, string> = {
  paid: 'Payé',
  offered: 'Offert',
  submitted: 'À valider',
  rejected: 'Rejeté',
  pending: 'Non payé',
};

export function SellersTab({ profiles }: { profiles: any[] | undefined }) {
  const [filter, setFilter] = useState<Filter>('all');
  const [q, setQ] = useState('');

  const isPaid = (p: any) => p.payment_status === 'paid' || p.payment_status === 'offered';
  const shops = useMemo(() => (profiles ?? []).filter((p) => p.slug), [profiles]);
  const paidCount = shops.filter(isPaid).length;

  const list = shops.filter((p) => {
    if (filter === 'paid' && !isPaid(p)) return false;
    if (filter === 'unpaid' && isPaid(p)) return false;
    const s = q.trim().toLowerCase();
    return !s || `${p.business_name} ${p.slug} ${p.whatsapp_number}`.toLowerCase().includes(s);
  });

  const chip = (v: Filter, label: string) => (
    <button
      onClick={() => setFilter(v)}
      className={`px-3 py-1.5 rounded-full text-xs font-medium ${filter === v ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}
    >
      {label}
    </button>
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {chip('all', `Toutes (${shops.length})`)}
        {chip('paid', `Payées (${paidCount})`)}
        {chip('unpaid', `Non payées (${shops.length - paidCount})`)}
      </div>
      <Input placeholder="Rechercher une boutique…" value={q} onChange={(e) => setQ(e.target.value)} />
      {list.length === 0 && <p className="text-sm text-muted-foreground text-center py-6">Aucune boutique</p>}
      {list.map((p) => (
        <Card key={p.user_id}>
          <CardContent className="p-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-semibold text-foreground truncate">{p.business_name || 'Sans nom'}</p>
              <p className="text-xs text-muted-foreground truncate">
                {p.category || '—'} • {p.whatsapp_number || '—'}
              </p>
              <p className="text-xs text-muted-foreground">
                {p.plan ? `Formule ${p.plan}` : 'Aucune formule'}
                {p.plan_expires_at ? ` • jusqu'au ${new Date(p.plan_expires_at).toLocaleDateString('fr-FR')}` : ''}
              </p>
            </div>
            <div className="flex flex-col items-end gap-2 shrink-0">
              <Badge variant={isPaid(p) ? 'default' : p.payment_status === 'rejected' ? 'destructive' : 'outline'}>
                {STATUS_LABEL[p.payment_status] ?? p.payment_status}
              </Badge>
              <a href={`/shop/${p.slug}`} target="_blank" rel="noreferrer" className="text-xs text-primary inline-flex items-center gap-1">
                Voir <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
