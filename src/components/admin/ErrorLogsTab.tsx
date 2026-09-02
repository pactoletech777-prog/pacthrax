import { useState } from 'react';
import { useErrorLogs, summarizeErrors, type ErrorLogRow } from '@/hooks/useErrorLogs';
import { useRealtimeErrorLogs } from '@/hooks/useRealtimeErrorLogs';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertTriangle, RefreshCw, ShieldCheck, Radio, WifiOff } from 'lucide-react';

const AREAS = ['all', 'upload', 'cart', 'admin', 'auth', 'payment', 'shop', 'app', 'network'] as const;
const SEVERITIES = ['all', 'critical', 'error', 'warning'] as const;

const severityVariant = (s: string) =>
  s === 'critical' ? 'destructive' : s === 'error' ? 'default' : 'secondary';

/** Histogramme des erreurs par heure sur 24h. */
function hourlyBuckets(rows: ErrorLogRow[]) {
  const now = Date.now();
  const buckets = Array.from({ length: 24 }, () => 0);
  for (const r of rows) {
    const diffH = Math.floor((now - new Date(r.created_at).getTime()) / 3_600_000);
    if (diffH >= 0 && diffH < 24) buckets[23 - diffH] += 1;
  }
  return buckets;
}

export function ErrorLogsTab() {
  const { data, isLoading, refetch, isFetching } = useErrorLogs(150);
  const [alerts, setAlerts] = useState(true);
  const { status, lastEventAt } = useRealtimeErrorLogs({ alert: alerts });
  const [area, setArea] = useState<(typeof AREAS)[number]>('all');
  const [severity, setSeverity] = useState<(typeof SEVERITIES)[number]>('all');

  const stats = summarizeErrors(data);
  const all = data ?? [];
  const lastHour = all.filter((r) => Date.now() - new Date(r.created_at).getTime() < 3_600_000);
  const buckets = hourlyBuckets(all);
  const maxBucket = Math.max(1, ...buckets);
  const rows: ErrorLogRow[] = all.filter(
    (r) => (area === 'all' || r.area === area) && (severity === 'all' || r.severity === severity),
  );

  return (
    <div className="space-y-4">
      {/* Barre d'état temps réel */}
      <Card>
        <CardContent className="p-3 flex items-center gap-3 flex-wrap">
          <span className="flex items-center gap-2 text-sm font-medium text-foreground">
            {status === 'live' ? (
              <>
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-60" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-primary" />
                </span>
                <Radio className="w-4 h-4 text-primary" /> Surveillance en direct
              </>
            ) : status === 'connecting' ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin text-muted-foreground" /> Connexion au flux…
              </>
            ) : (
              <>
                <WifiOff className="w-4 h-4 text-destructive" /> Flux temps réel indisponible
              </>
            )}
          </span>
          <span className="text-xs text-muted-foreground">
            {lastEventAt ? `Dernier événement : ${new Date(lastEventAt).toLocaleTimeString('fr-FR')}` : 'Aucun événement depuis l’ouverture'}
          </span>
          <label className="ml-auto flex items-center gap-2 text-xs text-muted-foreground">
            Alertes
            <Switch checked={alerts} onCheckedChange={setAlerts} aria-label="Activer les alertes temps réel" />
          </label>
        </CardContent>
      </Card>

      {/* Compteurs */}
      <div className="grid grid-cols-3 gap-2">
        {[
          { label: 'Dernière heure', value: lastHour.length },
          { label: '24 heures', value: stats.total24h },
          { label: 'Critiques 24h', value: stats.critical24h },
        ].map((k) => (
          <Card key={k.label}>
            <CardContent className="p-3">
              <p className="text-xl font-bold text-foreground">{k.value}</p>
              <p className="text-[11px] text-muted-foreground">{k.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Histogramme 24h */}
      <Card>
        <CardContent className="p-3">
          <p className="text-xs text-muted-foreground mb-2">Erreurs par heure (24h)</p>
          <div className="flex items-end gap-[3px] h-16" aria-hidden="true">
            {buckets.map((n, i) => (
              <div
                key={i}
                className={`flex-1 rounded-t ${n > 0 ? 'bg-destructive/70' : 'bg-muted'}`}
                style={{ height: `${Math.max(4, (n / maxBucket) * 100)}%` }}
                title={`${n} erreur(s)`}
              />
            ))}
          </div>
        </CardContent>
      </Card>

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
        {SEVERITIES.map((s) => (
          <Button
            key={s}
            size="sm"
            variant={severity === s ? 'default' : 'outline'}
            className="rounded-full h-8"
            onClick={() => setSeverity(s)}
          >
            {s === 'all' ? 'Toutes gravités' : s}
          </Button>
        ))}
      </div>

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
