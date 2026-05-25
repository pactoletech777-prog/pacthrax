import { useEffect, useState } from 'react';
import { CloudOff } from 'lucide-react';
import { listQueue, subscribeQueue, type QueueItem } from '@/lib/offline-queue';

export function OfflineQueueBanner() {
  const [items, setItems] = useState<QueueItem[]>(listQueue());

  useEffect(() => subscribeQueue(setItems), []);

  if (items.length === 0) return null;

  const labels: string[] = [];
  if (items.some((i) => i.type === 'signup')) labels.push('1 inscription');
  const profileCount = items.filter((i) => i.type === 'profile').length;
  if (profileCount) labels.push('1 profil');
  const productCount = items.filter((i) => i.type === 'product').length;
  if (productCount) labels.push(`${productCount} produit${productCount > 1 ? 's' : ''}`);

  return (
    <div className="rounded-xl border border-accent/40 bg-accent/10 p-3 flex items-start gap-3">
      <CloudOff className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
      <div className="flex-1">
        <p className="text-sm font-medium text-foreground">
          {labels.join(' · ')} en attente de synchronisation
        </p>
        <p className="text-xs text-muted-foreground leading-relaxed mt-0.5">
          Tes données sont enregistrées sur ton téléphone et seront envoyées dès que le serveur répondra.
        </p>
      </div>
    </div>
  );
}
