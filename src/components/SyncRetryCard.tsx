import { useEffect, useState } from 'react';
import { RefreshCw, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import {
  listQueue,
  subscribeQueue,
  resetAllAttempts,
  requestSyncNow,
  type QueueItem,
} from '@/lib/offline-queue';
import { pingBackend } from '@/lib/backend-status';

const STUCK_THRESHOLD = 3;

function labelFor(item: QueueItem): string {
  if (item.type === 'signup') return 'Inscription';
  if (item.type === 'profile') return 'Profil boutique';
  return `Produit « ${item.payload.name} »`;
}

export function SyncRetryCard() {
  const [items, setItems] = useState<QueueItem[]>(() => listQueue());
  const [retrying, setRetrying] = useState(false);

  useEffect(() => subscribeQueue(setItems), []);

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
        <div className="space-y-1 text-sm">
          <p className="font-semibold text-foreground">
            Synchronisation bloquée
          </p>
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
