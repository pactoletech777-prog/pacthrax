import { useEffect, useState } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { isBackendAvailable, subscribeBackendStatus, resetBackendStatus } from '@/lib/backend-status';

interface Props {
  onRetry?: () => void;
}

export function BackendStatusBanner({ onRetry }: Props) {
  const [available, setAvailable] = useState(isBackendAvailable());

  useEffect(() => {
    setAvailable(isBackendAvailable());
    return subscribeBackendStatus(setAvailable);
  }, []);

  if (available) return null;

  return (
    <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 flex items-start gap-3">
      <AlertTriangle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
      <div className="flex-1 space-y-2">
        <p className="text-sm font-medium text-foreground">
          Service momentanément indisponible
        </p>
        <p className="text-xs text-muted-foreground leading-relaxed">
          Nous n'arrivons pas à joindre le serveur. Vérifie ta connexion ou réessaie dans un instant.
        </p>
        <Button
          size="sm"
          variant="outline"
          className="h-8 gap-2"
          onClick={() => {
            resetBackendStatus();
            onRetry?.();
          }}
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Réessayer
        </Button>
      </div>
    </div>
  );
}
