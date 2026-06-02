import { useEffect, useState } from 'react';
import { RefreshCw, AlertTriangle, ChevronDown, ChevronUp, Wifi } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import {
  listQueue,
  subscribeQueue,
  resetAllAttempts,
  requestSyncNow,
  type QueueItem,
} from '@/lib/offline-queue';
import {
  pingBackend,
  getLastBackendError,
  subscribeBackendError,
  type BackendError,
} from '@/lib/backend-status';

const STUCK_THRESHOLD = 3;

function labelFor(item: QueueItem): string {
  if (item.type === 'signup') return 'Inscription';
  if (item.type === 'profile') return 'Profil boutique';
  return `Produit « ${item.payload.name} »`;
}

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export function SyncRetryCard() {
  const [items, setItems] = useState<QueueItem[]>(() => listQueue());
  const [lastError, setLastError] = useState<BackendError | null>(() => getLastBackendError());
  const [retrying, setRetrying] = useState(false);
  const [showDetails, setShowDetails] = useState(false);

  useEffect(() => subscribeQueue(setItems), []);
  useEffect(() => subscribeBackendError(setLastError), []);

  const stuck = items.filter((i) => i.attempts >= STUCK_THRESHOLD);
  if (stuck.length === 0) return null;

  const handleRetry = async () => {
    setRetrying(true);
    resetAllAttempts();
    const ok = await pingBackend();
    requestSyncNow();
    if (!ok) {
      toast.error('Serveur encore injoignable', {
        description: 'Nouvelle tentative lancée — on réessaiera automatiquement.',
      });
    } else {
      toast.success('Nouvelle tentative de synchronisation en cours…');
    }
    setTimeout(() => setRetrying(false), 1500);
  };

  return (
    <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-4 space-y-3">
      <div className="flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
        <div className="space-y-1 text-sm flex-1">
          <p className="font-semibold text-foreground">Synchronisation bloquée</p>
          <p className="text-muted-foreground">
            {stuck.length} élément{stuck.length > 1 ? 's' : ''} n'{stuck.length > 1 ? 'ont' : 'a'} pas pu être publié
            {stuck.length > 1 ? 's' : ''} après plusieurs essais :
          </p>
          <ul className="list-disc list-inside text-foreground">
            {stuck.map((i) => (
              <li key={i.id}>
                {labelFor(i)} <span className="text-muted-foreground">({i.attempts} essais)</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setShowDetails((v) => !v)}
        className="flex items-center gap-1 text-xs font-medium text-foreground/80 hover:text-foreground"
      >
        {showDetails ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        Détails de l'erreur
      </button>

      {showDetails && (
        <div className="space-y-3 rounded-lg bg-background/60 border border-border p-3 text-xs">
          <div>
            <p className="font-semibold text-foreground mb-1">Dernier message du serveur</p>
            {lastError ? (
              <>
                <p className="text-muted-foreground">
                  {formatTime(lastError.at)}
                  {lastError.source ? ` · ${lastError.source}` : ''}
                </p>
                <p className="mt-1 font-mono text-[11px] text-foreground break-words whitespace-pre-wrap">
                  {lastError.message}
                </p>
              </>
            ) : (
              <p className="text-muted-foreground">Aucun message backend enregistré.</p>
            )}
          </div>

          <div>
            <p className="font-semibold text-foreground mb-1 flex items-center gap-1.5">
              <Wifi className="w-3.5 h-3.5" /> Conseils de connexion
            </p>
            <ul className="list-disc list-inside space-y-1 text-muted-foreground">
              <li>Vérifie que les données mobiles ou le Wi-Fi sont actifs.</li>
              <li>Active puis désactive le mode avion pour rafraîchir le réseau.</li>
              <li>Approche-toi d'une zone avec meilleur signal 3G/4G.</li>
              <li>Si tu utilises un VPN ou un proxy, désactive-le un instant.</li>
              <li>Ferme puis rouvre l'application si le problème persiste.</li>
            </ul>
          </div>
        </div>
      )}

      <Button
        onClick={handleRetry}
        disabled={retrying}
        variant="outline"
        className="w-full h-12 rounded-xl gap-2 border-destructive/40"
      >
        <RefreshCw className={`w-4 h-4 ${retrying ? 'animate-spin' : ''}`} />
        {retrying ? 'Tentative en cours…' : 'Réessayer la synchronisation'}
      </Button>
    </div>
  );
}
