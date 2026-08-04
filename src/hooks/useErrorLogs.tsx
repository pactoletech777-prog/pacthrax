import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useIsAdmin } from './useAdmin';
import type { ErrorArea, ErrorSeverity } from '@/lib/error-log';

export interface ErrorLogRow {
  id: string;
  created_at: string;
  user_id: string | null;
  area: ErrorArea;
  severity: ErrorSeverity;
  message: string;
  details: Record<string, unknown> | null;
  route: string | null;
  user_agent: string | null;
  app_version: string | null;
}

/** Journal des erreurs (admin uniquement), rafraîchi automatiquement. */
export function useErrorLogs(limit = 100) {
  const { data: isAdmin } = useIsAdmin();
  return useQuery({
    queryKey: ['error-logs', limit],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('error_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);
      if (error) throw error;
      return (data ?? []) as ErrorLogRow[];
    },
    enabled: !!isAdmin,
    refetchInterval: 30_000,
  });
}

/** Nombre d'erreurs des dernières 24h, par zone — sert d'alerte de régression. */
export function summarizeErrors(rows: ErrorLogRow[] | undefined) {
  const since = Date.now() - 24 * 60 * 60 * 1000;
  const last24h = (rows ?? []).filter((r) => new Date(r.created_at).getTime() >= since);
  const byArea: Record<string, number> = {};
  for (const r of last24h) byArea[r.area] = (byArea[r.area] ?? 0) + 1;
  return {
    total24h: last24h.length,
    critical24h: last24h.filter((r) => r.severity === 'critical').length,
    byArea,
  };
}
