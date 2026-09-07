import { supabase } from '@/integrations/supabase/client';

export type PromoKind = 'banner' | 'ad';

/**
 * Enregistre un clic sur une bannière d'accueil ou un bloc publicitaire.
 * Volontairement silencieux : un échec ne doit jamais bloquer la navigation.
 */
export async function trackPromoClick(kind: PromoKind, id: string): Promise<void> {
  try {
    await supabase.rpc('track_promo_click' as any, { _kind: kind, _id: id });
  } catch {
    // ignore
  }
}
