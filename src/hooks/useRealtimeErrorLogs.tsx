import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useIsAdmin } from './useAdmin';
import type { ErrorLogRow } from './useErrorLogs';

export type LiveStatus = 'connecting' | 'live' | 'offline';

/**
 * Flux temps réel du journal d'erreurs (admin uniquement).
 * - Injecte les nouvelles lignes directement dans le cache react-query (pas d'attente du polling)
 * - Alerte immédiatement l'admin sur les erreurs critiques
 */
export function useRealtimeErrorLogs(options: { alert?: boolean } = {}) {
  const { alert = true } = options;
  const { data: isAdmin } = useIsAdmin();
  const qc = useQueryClient();
  const [status, setStatus] = useState<LiveStatus>('connecting');
  const [lastEventAt, setLastEventAt] = useState<number | null>(null);
  const alertRef = useRef(alert);
  alertRef.current = alert;

  useEffect(() => {
    if (!isAdmin) {
      setStatus('offline');
      return;
    }
    setStatus('connecting');

    const channel = supabase
      .channel('error-logs-live')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'error_logs' },
        (payload) => {
          const row = payload.new as ErrorLogRow;
          setLastEventAt(Date.now());

          // Mise à jour immédiate de toutes les listes en cache
          qc.setQueriesData<ErrorLogRow[]>({ queryKey: ['error-logs'] }, (old) => {
            if (!old) return old;
            if (old.some((r) => r.id === row.id)) return old;
            return [row, ...old].slice(0, 300);
          });

          if (alertRef.current && (row.severity === 'critical' || row.severity === 'error')) {
            toast[row.severity === 'critical' ? 'error' : 'warning'](
              row.severity === 'critical' ? '🚨 Erreur critique' : '⚠️ Nouvelle erreur',
              { description: `${row.area} · ${row.message.slice(0, 120)}`, duration: 10000 },
            );
          }
        },
      )
      .subscribe((s) => {
        if (s === 'SUBSCRIBED') setStatus('live');
        else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT' || s === 'CLOSED') setStatus('offline');
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isAdmin, qc]);

  return { status, lastEventAt };
}
