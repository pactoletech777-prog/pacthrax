import { describe, it, expect, beforeEach, vi } from 'vitest';

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    auth: { getSession: async () => ({ data: { session: null } }) },
    from: () => ({ insert: async () => ({ error: null }) }),
  },
}));

import { logError, getLocalErrors, clearLocalErrors, subscribeErrors } from '@/lib/error-log';

describe('error-log', () => {
  beforeEach(() => {
    clearLocalErrors();
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('enregistre une erreur upload localement', () => {
    logError('upload', new Error('storage down'), { details: { bucket: 'product-images' } });
    const entries = getLocalErrors();
    expect(entries[0].area).toBe('upload');
    expect(entries[0].message).toBe('storage down');
  });

  it('notifie les abonnés (alertes)', () => {
    const seen: string[] = [];
    const off = subscribeErrors((e) => seen.push(e.area));
    logError('cart', 'panier cassé');
    logError('admin', 'role refusé', { severity: 'critical' });
    off();
    logError('shop', 'ignorée');
    expect(seen).toEqual(['cart', 'admin']);
  });

  it('conserve les erreurs les plus récentes en premier', () => {
    logError('cart', 'première');
    logError('cart', 'seconde');
    expect(getLocalErrors()[0].message).toBe('seconde');
  });
});
