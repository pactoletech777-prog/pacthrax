import { useEffect, useState } from 'react';
import { Wifi, WifiOff, RefreshCw, CheckCircle2 } from 'lucide-react';
import { isBackendAvailable, subscribeBackendStatus } from '@/lib/backend-status';
import { listQueue, subscribeQueue, type QueueItem } from '@/lib/offline-queue';
import { getLocalAccount, subscribeLocalAccount } from '@/lib/local-account';
import { useAuth } from '@/hooks/useAuth';

/**
 * Indicateur sticky du statut réseau / synchronisation.
 * Visible sur toutes les pages quand le contexte l'exige (hors ligne, sync en cours, ou compte local).
 */
export function SyncStatusIndicator() {
  const { user } = useAuth();
  const [backendAvailable, setBackendAvailable] = useState(isBackendAvailable());
  const [queueItems, setQueueItems] = useState<QueueItem[]>(listQueue());
  const [hasLocalAccount, setHasLocalAccount] = useState(!!getLocalAccount());

  useEffect(() => {
    const unsubBackend = subscribeBackendStatus(setBackendAvailable);
    const unsubQueue = subscribeQueue(setQueueItems);
    const unsubLocal = subscribeLocalAccount(() => setHasLocalAccount(!!getLocalAccount()));
    return () => {
      unsubBackend();
      unsubQueue();
      unsubLocal();
    };
  }, []);

  const hasQueue = queueItems.length > 0;
  const isLoggedIn = !!user;
  const showIndicator = !backendAvailable || hasLocalAccount || hasQueue || isLoggedIn;

  if (!showIndicator) return null;

  // État déterminé par priorité
  let status: 'offline' | 'syncing' | 'online' = 'online';
  if (!backendAvailable) {
    status = 'offline';
  } else if (hasQueue || hasLocalAccount) {
    status = 'syncing';
  }

  const config = {
    offline: {
      icon: WifiOff,
      label: 'Hors ligne',
      sub: 'Tes données restent sur ce téléphone',
      bg: 'bg-destructive/15',
      border: 'border-destructive/30',
      text: 'text-destructive',
      dot: 'bg-destructive',
    },
    syncing: {
      icon: RefreshCw,
      label: 'En synchronisation',
      sub: `${queueItems.length} élément${queueItems.length > 1 ? 's' : ''} en attente`,
      bg: 'bg-amber-500/15',
      border: 'border-amber-500/30',
      text: 'text-amber-400',
      dot: 'bg-amber-400',
    },
    online: {
      icon: CheckCircle2,
      label: 'En ligne',
      sub: 'Tout est synchronisé',
      bg: 'bg-emerald-500/15',
      border: 'border-emerald-500/30',
      text: 'text-emerald-400',
      dot: 'bg-emerald-400',
    },
  }[status];

  const Icon = config.icon;

  return (
    <div
      className={`sticky top-0 z-50 w-full border-b ${config.bg} ${config.border} backdrop-blur-md`}
    >
      <div className="mx-auto max-w-xl px-4 py-1.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className={`relative flex h-2.5 w-2.5`}>
            <span
              className={`animate-ping absolute inline-flex h-full w-full rounded-full ${config.dot} opacity-75`}
            />
            <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${config.dot}`} />
          </span>
          <Icon
            className={`w-3.5 h-3.5 ${config.text} ${status === 'syncing' ? 'animate-spin' : ''}`}
          />
          <span className={`text-xs font-semibold ${config.text}`}>{config.label}</span>
        </div>
        <span className={`text-[10px] ${config.text} opacity-80 truncate max-w-[55%]`}>
          {config.sub}
        </span>
      </div>
    </div>
  );
}
