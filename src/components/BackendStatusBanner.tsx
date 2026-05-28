import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, RefreshCw, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  isBackendAvailable,
  subscribeBackendStatus,
  resetBackendStatus,
  pingBackend,
} from '@/lib/backend-status';

interface Props {
  onRetry?: () => void;
}

// Backoff exponentiel borné (en secondes)
const BACKOFF_SEQUENCE = [5, 10, 20, 40, 60];

export function BackendStatusBanner({ onRetry }: Props) {
  const [available, setAvailable] = useState(isBackendAvailable());
  const [countdown, setCountdown] = useState(BACKOFF_SEQUENCE[0]);
  const [checking, setChecking] = useState(false);
  const attemptRef = useRef(0);
  const tickRef = useRef<number | null>(null);

  useEffect(() => {
    setAvailable(isBackendAvailable());
    return subscribeBackendStatus((a) => {
      setAvailable(a);
      if (a) {
        attemptRef.current = 0;
        setCountdown(BACKOFF_SEQUENCE[0]);
      }
    });
  }, []);

  const tryNow = async (manual = false) => {
    if (checking) return;
    setChecking(true);
    if (manual) resetBackendStatus();
    const ok = await pingBackend();
    setChecking(false);
    if (ok) {
      attemptRef.current = 0;
      setCountdown(BACKOFF_SEQUENCE[0]);
      onRetry?.();
    } else {
      attemptRef.current = Math.min(attemptRef.current + 1, BACKOFF_SEQUENCE.length - 1);
      setCountdown(BACKOFF_SEQUENCE[attemptRef.current]);
    }
  };

  // Boucle de relance automatique avec backoff
  useEffect(() => {
    if (available) {
      if (tickRef.current) {
        window.clearInterval(tickRef.current);
        tickRef.current = null;
      }
      return;
    }
    if (tickRef.current) window.clearInterval(tickRef.current);
    tickRef.current = window.setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          tryNow(false);
          return BACKOFF_SEQUENCE[Math.min(attemptRef.current + 1, BACKOFF_SEQUENCE.length - 1)];
        }
        return c - 1;
      });
    }, 1000);
    return () => {
      if (tickRef.current) {
        window.clearInterval(tickRef.current);
        tickRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [available]);

  if (available) return null;

  return (
    <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 flex items-start gap-3">
      <AlertTriangle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
      <div className="flex-1 space-y-2">
        <p className="text-sm font-medium text-foreground">
          Service momentanément indisponible
        </p>
        <p className="text-xs text-muted-foreground leading-relaxed">
          {checking
            ? 'Vérification en cours…'
            : `Nouvelle tentative automatique dans ${countdown}s.`}
        </p>
        <Button
          size="sm"
          variant="outline"
          className="h-8 gap-2"
          disabled={checking}
          onClick={() => tryNow(true)}
        >
          {checking ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <RefreshCw className="w-3.5 h-3.5" />
          )}
          {checking ? 'Test en cours…' : `Réessayer maintenant (${countdown}s)`}
        </Button>
      </div>
    </div>
  );
}
