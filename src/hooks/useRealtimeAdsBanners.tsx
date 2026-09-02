import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

/**
 * Met à jour automatiquement les bannières d'accueil et les blocs publicitaires
 * en arrière-plan (temps réel + refetch au retour d'onglet), sans recharger la page.
 */
export function useRealtimeAdsBanners() {
  const qc = useQueryClient();

  useEffect(() => {
    const invalidate = () => {
      qc.invalidateQueries({ queryKey: ['banners-active'] });
      qc.invalidateQueries({ queryKey: ['ads-active'] });
      qc.invalidateQueries({ queryKey: ['admin-banners'] });
      qc.invalidateQueries({ queryKey: ['admin-ads'] });
    };

    const channel = supabase
      .channel('banners-ads-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'banners' }, invalidate)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'ads' }, invalidate)
      .subscribe();

    const onFocus = () => invalidate();
    const onVisible = () => {
      if (document.visibilityState === 'visible') invalidate();
    };
    window.addEventListener('focus', onFocus);
    window.addEventListener('online', onFocus);
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      supabase.removeChannel(channel);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('online', onFocus);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [qc]);
}
