import { useEffect, useMemo, useRef, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Copy, Check, Ban, Download, Plus, QrCode, KeyRound } from 'lucide-react';
import { toast } from 'sonner';
import { PLAN_ORDER, PLANS, PlanId } from '@/lib/plans';
import {
  useActivationCodes,
  useGenerateActivationCodes,
  useRevokeActivationCode,
  formatCode,
  qrPayloadFor,
  type ActivationCode,
} from '@/hooks/useActivationCodes';

function QrPreview({ code }: { code: ActivationCode }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const QR = await import('qrcode');
      if (cancelled || !ref.current) return;
      await QR.toCanvas(ref.current, qrPayloadFor(code.code), { width: 96, margin: 1 });
    })();
    return () => { cancelled = true; };
  }, [code.code]);
  return (
    <div className="rounded-lg bg-white p-1 ring-1 ring-primary/20">
      <canvas ref={ref} />
    </div>
  );
}

export function ActivationCodesTab() {
  const { data: codes, isLoading } = useActivationCodes();
  const gen = useGenerateActivationCodes();
  const revoke = useRevokeActivationCode();
  const [count, setCount] = useState('10');
  const [note, setNote] = useState('');
  const [plan, setPlan] = useState<PlanId>('pro');
  const [copied, setCopied] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'unused' | 'used' | 'revoked'>('unused');

  const filtered = useMemo(
    () => (codes ?? []).filter((c) => filter === 'all' || c.status === filter),
    [codes, filter],
  );

  const copy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(text);
    toast.success('Copié');
    setTimeout(() => setCopied(null), 1500);
  };

  const handleGenerate = async () => {
    const n = parseInt(count, 10);
    if (!n || n < 1 || n > 500) return toast.error('Entre 1 et 500');
    try {
      const created = await gen.mutateAsync({ count: n, note: note.trim() || undefined, plan });
      toast.success(`${created.length} codes générés`);
      setNote('');
    } catch (e: any) {
      toast.error(e?.message ?? 'Erreur');
    }
  };

  const exportCsv = () => {
    const rows = [['code', 'status', 'expires_at', 'note', 'qr_url']];
    (codes ?? []).forEach((c) =>
      rows.push([formatCode(c.code), c.status, c.expires_at, c.note ?? '', qrPayloadFor(c.code)]),
    );
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `activation-codes-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const stats = useMemo(() => {
    const c = codes ?? [];
    return {
      total: c.length,
      unused: c.filter((x) => x.status === 'unused').length,
      used: c.filter((x) => x.status === 'used').length,
      revoked: c.filter((x) => x.status === 'revoked').length,
    };
  }, [codes]);

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-5 space-y-3">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-primary" />
            <p className="font-semibold text-foreground">Générer des codes d'activation</p>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Input
              type="number"
              min={1}
              max={500}
              value={count}
              onChange={(e) => setCount(e.target.value)}
              placeholder="Nb"
              className="col-span-1"
            />
            <Input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Note (ex : Lot juillet)"
              className="col-span-2"
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            {PLAN_ORDER.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => setPlan(id)}
                className={`px-2 py-2 rounded-lg text-xs font-medium border transition ${plan === id ? 'bg-primary text-primary-foreground border-primary' : 'bg-card text-foreground border-border'}`}
              >
                {PLANS[id].label}
                <span className="block text-[10px] opacity-80">{PLANS[id].days} j</span>
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <Button onClick={handleGenerate} disabled={gen.isPending} className="flex-1 gap-2">
              <Plus className="w-4 h-4" />
              {gen.isPending ? 'Génération…' : 'Générer'}
            </Button>
            <Button variant="outline" onClick={exportCsv} className="gap-2">
              <Download className="w-4 h-4" /> CSV
            </Button>
          </div>
          <p className="text-[11px] text-muted-foreground">
            Chaque nouveau code sécurisé (24 caractères) est valable 60 jours et active la formule {PLANS[plan].label} ({PLANS[plan].days} jours).
          </p>
        </CardContent>
      </Card>

      <div className="grid grid-cols-4 gap-2 text-center">
        {(['all', 'unused', 'used', 'revoked'] as const).map((k) => (
          <button
            key={k}
            onClick={() => setFilter(k)}
            className={`p-2 rounded-lg text-xs font-medium border transition ${
              filter === k ? 'bg-primary text-primary-foreground border-primary' : 'bg-card border-border'
            }`}
          >
            <div className="text-base font-bold">
              {k === 'all' ? stats.total : k === 'unused' ? stats.unused : k === 'used' ? stats.used : stats.revoked}
            </div>
            <div className="capitalize">{k === 'all' ? 'Tous' : k === 'unused' ? 'Libres' : k === 'used' ? 'Utilisés' : 'Révoqués'}</div>
          </button>
        ))}
      </div>

      {isLoading ? (
        <Skeleton className="h-40 w-full rounded-xl" />
      ) : filtered.length === 0 ? (
        <Card><CardContent className="p-6 text-center text-sm text-muted-foreground">Aucun code</CardContent></Card>
      ) : (
        <div className="space-y-2">
          {filtered.map((c) => {
            const expired = new Date(c.expires_at) < new Date();
            return (
              <Card key={c.id}>
                <CardContent className="p-3 flex items-center gap-3">
                  <QrPreview code={c} />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-mono text-sm font-bold break-all">{formatCode(c.code)}</p>
                      <Badge
                        variant="outline"
                        className={
                          c.status === 'used'
                            ? 'border-muted text-muted-foreground'
                            : c.status === 'revoked'
                            ? 'border-destructive text-destructive'
                            : expired
                            ? 'border-destructive text-destructive'
                            : 'border-primary text-primary'
                        }
                      >
                        {c.status === 'used' ? 'utilisé' : c.status === 'revoked' ? 'révoqué' : expired ? 'expiré' : 'libre'}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {(c as any).plan ? `${PLANS[(c as any).plan as PlanId].label} · ` : ''}{c.note ? `${c.note} · ` : ''}exp. {new Date(c.expires_at).toLocaleDateString('fr-FR')}
                    </p>
                  </div>
                  <div className="flex flex-col gap-1">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 gap-1"
                      onClick={() => copy(formatCode(c.code))}
                    >
                      {copied === formatCode(c.code) ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 gap-1"
                      onClick={() => copy(qrPayloadFor(c.code))}
                      title="Copier le lien QR"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                    </Button>
                    {c.status === 'unused' && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 text-destructive"
                        onClick={() => revoke.mutate(c.id)}
                      >
                        <Ban className="w-3.5 h-3.5" />
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
