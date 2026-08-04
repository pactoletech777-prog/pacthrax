import { useState } from 'react';
import { useErrorLogs, summarizeErrors, type ErrorLogRow } from '@/hooks/useErrorLogs';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertTriangle, RefreshCw, ShieldCheck } from 'lucide-react';

const AREAS = ['all', 'upload', 'cart', 'admin', 'auth', 'payment', 'shop', 'app', 'network'] as const;

const severityVariant = (s: string) =>
  s === 'critical' ? 'destructive' : s === 'error' ? 'default' : 'secondary';

export function ErrorLogsTab() {
  const { data, isLoading, refetch, isFetching } = useErrorLogs(150);
  const [area, setArea] = useState<(typeof AREAS)[number]>('all');
  const stats = summarizeErrors(data);
  const rows: ErrorLogRow[] = (data ?? []).filter((r) => area === 'all' || r.area === area);

  return (
    <div className="space-y-4">
      {stats.total24h > 0 ? (
        <Card className="border-destructive/40 bg-destructive/5">
          <CardContent className="p-4 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-destructive mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold text-foreground">
                {stats.total24h} erreur{stats.total24h > 1 ? 's' : ''} sur 24h
                {stats.critical24h > 0 ? ` · ${stats.critical24h} critique(s)` : ''}
              </p>
              <div className="flex flex-wrap gap-1">
                {Object.entries(stats.byArea).map(([a, n]) => (
                  <Badge key={a} variant="outline">{a} : {n}</Badge>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-primary/30">
          <CardContent className="p-4 flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-primary" />
            <p className="text-sm text-foreground">Aucune erreur signalée sur les 24 dernières heures.</p>
          </CardContent>
        </Card>
      )}

      <div className="flex items-center gap-2 flex-wrap">
        {AREAS.map((a) => (
          <Button
            key={a}
            size="sm"
            variant={area === a ? 'default' : 'outline'}
            className="rounded-full h-8"
            onClick={() => setArea(a)}
          >
            {a === 'all' ? 'Tout' : a}
          </Button>
        ))}
        <Button
          size="sm"
          variant="ghost"
          className="ml-auto gap-1"
          onClick={() => refetch()}
          disabled={isFetching}
          aria-label="Rafraîchir le journal"
        >
          <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} /> Rafraîchir
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-16 w-full rounded-xl" />
          <Skeleton className="h-16 w-full rounded-xl" />
        </div>
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">Aucune erreur enregistrée pour ce filtre.</p>
      ) : (
        rows.map((r) => (
          <Card key={r.id}>
            <CardContent className="p-3 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant={severityVariant(r.severity) as any}>{r.severity}</Badge>
                <Badge variant="outline">{r.area}</Badge>
                <span className="text-xs text-muted-foreground">
                  {new Date(r.created_at).toLocaleString('fr-FR')}
                </span>
              </div>
              <p className="text-sm font-medium text-foreground break-words">{r.message}</p>
              <p className="text-xs text-muted-foreground break-all">
                {r.route ?? '—'} {r.app_version ? `· v${r.app_version}` : ''}
              </p>
              {r.details ? (
                <pre className="text-[11px] bg-muted rounded-lg p-2 overflow-x-auto">
                  {JSON.stringify(r.details, null, 1)}
                </pre>
              ) : null}
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
