import { Page } from '@playwright/test';

export const SUPABASE_URL = process.env.VITE_SUPABASE_URL ?? 'https://cmpokrilqonwacfcbutg.supabase.co';
export const PROJECT_REF = new URL(SUPABASE_URL).hostname.split('.')[0];
export const USER_ID = '11111111-1111-1111-1111-111111111111';

export function fakeSession(userId = USER_ID) {
  return {
    access_token: 'test-access-token',
    refresh_token: 'test-refresh-token',
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    user: {
      id: userId,
      aud: 'authenticated',
      role: 'authenticated',
      email: 'vendeur@test.dev',
      app_metadata: {},
      user_metadata: {},
      created_at: new Date().toISOString(),
    },
  };
}

/** Injecte une session utilisateur avant le chargement de l'app. */
export async function signInAs(page: Page, userId = USER_ID) {
  await page.addInitScript(
    ([key, session]) => window.localStorage.setItem(key as string, session as string),
    [`sb-${PROJECT_REF}-auth-token`, JSON.stringify(fakeSession(userId))],
  );
}

type TableHandler = (url: URL) => unknown;

/**
 * Intercepte l'API backend. Toute table non déclarée renvoie un tableau vide,
 * ce qui évite les appels réseau réels pendant les tests.
 */
export async function stubBackend(page: Page, tables: Record<string, TableHandler | unknown> = {}) {
  await page.route('**/rest/v1/**', async (route) => {
    const url = new URL(route.request().url());
    const table = url.pathname.split('/rest/v1/')[1]?.split('?')[0] ?? '';
    const entry = tables[table];
    let body = typeof entry === 'function' ? (entry as TableHandler)(url) : (entry ?? []);
    // PostgREST renvoie un objet (et non un tableau) quand .single()/.maybeSingle() est utilisé
    const accept = route.request().headers()['accept'] ?? '';
    if (accept.includes('vnd.pgrst.object')) {
      body = Array.isArray(body) ? (body[0] ?? null) : body;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify(body ?? []),
    });
  });
  await page.route('**/auth/v1/**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify({ user: fakeSession().user, session: fakeSession() }),
    }),
  );
}

export function profileRow(overrides: Record<string, unknown> = {}) {
  return {
    id: '22222222-2222-2222-2222-222222222222',
    user_id: USER_ID,
    business_name: 'Boutique Test',
    phone: '+22990000000',
    whatsapp_number: '+22990000000',
    description: 'Boutique de test',
    logo_url: null,
    slug: 'boutique-test',
    category: 'Autre',
    is_premium: false,
    payment_status: 'paid',
    referral_points: 0,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    ...overrides,
  };
}
