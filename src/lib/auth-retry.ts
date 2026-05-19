import type { AuthError } from '@supabase/supabase-js';
import { markBackendUnavailable, markBackendAvailable, looksLikeBackendDown } from './backend-status';

/**
 * Détermine si une erreur Supabase Auth est temporaire (réseau, 5xx, timeout...).
 */
export function isTransientAuthError(error: AuthError | null | undefined): boolean {
  if (!error) return false;
  const status = (error as any).status as number | undefined;
  const msg = (error.message || '').toLowerCase();

  if (
    msg.includes('failed to fetch') ||
    msg.includes('networkerror') ||
    msg.includes('network request failed') ||
    msg.includes('timeout') ||
    msg.includes('timed out') ||
    msg.includes('load failed') ||
    msg.includes('temporarily') ||
    msg.includes('try again')
  ) {
    return true;
  }

  if (status && (status === 408 || status === 429 || status >= 500)) {
    return true;
  }

  return false;
}

/**
 * Traduit une erreur Auth en message clair en français pour l'utilisateur.
 */
export function friendlyAuthErrorMessage(error: AuthError, attempt: number, maxAttempts: number): string {
  if (isTransientAuthError(error)) {
    if (attempt < maxAttempts) {
      return `Connexion instable, nouvelle tentative (${attempt}/${maxAttempts})…`;
    }
    return "Le service est momentanément indisponible. Réessaie dans quelques instants.";
  }
  const msg = (error.message || '').toLowerCase();
  if (msg.includes('already registered') || msg.includes('user already')) {
    return 'Cet email est déjà inscrit. Connecte-toi plutôt.';
  }
  if (msg.includes('invalid') && msg.includes('email')) {
    return "Email invalide.";
  }
  if (msg.includes('password')) {
    return error.message;
  }
  return error.message || "Une erreur est survenue.";
}

export interface RetryOptions {
  maxAttempts?: number;
  baseDelayMs?: number;
  onAttempt?: (attempt: number, maxAttempts: number) => void;
}

/**
 * Exécute une opération Supabase Auth avec retry exponentiel sur erreurs transitoires.
 * Met à jour l'état global de disponibilité du backend.
 */
export async function retryAuthCall<T extends { error: AuthError | null }>(
  call: () => Promise<T>,
  options: RetryOptions = {},
): Promise<{ result: T; attempts: number }> {
  const maxAttempts = options.maxAttempts ?? 3;
  const baseDelay = options.baseDelayMs ?? 800;

  let lastResult: T | undefined;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    options.onAttempt?.(attempt, maxAttempts);
    try {
      const result = await call();
      lastResult = result;
      if (!result.error) {
        markBackendAvailable();
        return { result, attempts: attempt };
      }
      if (!isTransientAuthError(result.error)) {
        // erreur métier (mauvais mdp, email déjà pris...) => backend OK
        markBackendAvailable();
        return { result, attempts: attempt };
      }
      // erreur transitoire => backend potentiellement KO
      if (looksLikeBackendDown(result.error)) markBackendUnavailable();
    } catch (err: any) {
      if (looksLikeBackendDown(err)) markBackendUnavailable();
      lastResult = { error: { message: err?.message || 'Network error', status: 0 } as AuthError } as T;
      if (attempt === maxAttempts) {
        return { result: lastResult, attempts: attempt };
      }
    }

    if (attempt < maxAttempts) {
      const delay = baseDelay * Math.pow(2, attempt - 1);
      await new Promise((r) => setTimeout(r, delay));
    }
  }
  return { result: lastResult as T, attempts: maxAttempts };
}
