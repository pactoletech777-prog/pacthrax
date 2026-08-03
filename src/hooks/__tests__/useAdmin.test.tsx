import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createElement, type ReactNode } from 'react';

const maybeSingleMock = vi.fn();

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: () => ({
      select: () => ({
        eq: () => ({
          eq: () => ({ maybeSingle: maybeSingleMock }),
        }),
      }),
    }),
  },
}));

vi.mock('../useAuth', () => ({
  useAuth: () => ({ user: { id: 'admin-user' }, session: null, loading: false, signOut: vi.fn() }),
}));

import { useIsAdmin } from '../useAdmin';

function wrapper({ children }: { children: ReactNode }) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return createElement(QueryClientProvider, { client: qc }, children);
}

describe('useIsAdmin', () => {
  beforeEach(() => maybeSingleMock.mockReset());

  it('révèle l’option admin quand le rôle admin existe', async () => {
    maybeSingleMock.mockResolvedValue({ data: { role: 'admin' }, error: null });
    const { result } = renderHook(() => useIsAdmin(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toBe(true);
  });

  it('masque l’option admin pour un vendeur standard', async () => {
    maybeSingleMock.mockResolvedValue({ data: null, error: null });
    const { result } = renderHook(() => useIsAdmin(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toBe(false);
  });

  // Régression : un 403 sur la vérification de rôle faisait disparaître l’admin silencieusement
  it('remonte une erreur backend au lieu de la masquer', async () => {
    maybeSingleMock.mockResolvedValue({ data: null, error: new Error('permission denied') });
    const { result } = renderHook(() => useIsAdmin(), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});
