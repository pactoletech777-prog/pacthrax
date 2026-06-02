/**
 * Suivi léger de la disponibilité du backend (Lovable Cloud).
 * Évite de relancer en boucle des appels quand le serveur est hors ligne.
 */

type Listener = (available: boolean) => void;
export type BackendError = { message: string; at: number; source?: string };
type ErrorListener = (err: BackendError | null) => void;

let available = true;
let unavailableUntil = 0;
let lastError: BackendError | null = null;
const listeners = new Set<Listener>();
const errorListeners = new Set<ErrorListener>();

const COOLDOWN_MS = 15_000; // pendant 15s on considère le backend KO après un échec réseau

export function getLastBackendError(): BackendError | null {
  return lastError;
}

export function recordBackendError(err: unknown, source?: string) {
  const message = err instanceof Error ? err.message : typeof err === 'string' ? err : 'Erreur inconnue';
  lastError = { message, at: Date.now(), source };
  errorListeners.forEach((l) => l(lastError));
}

export function clearBackendError() {
  if (lastError) {
    lastError = null;
    errorListeners.forEach((l) => l(null));
  }
}

export function subscribeBackendError(fn: ErrorListener): () => void {
  errorListeners.add(fn);
  return () => errorListeners.delete(fn);
}


export function isBackendAvailable(): boolean {
  if (available) return true;
  if (Date.now() > unavailableUntil) {
    available = true;
    notify();
    return true;
  }
  return false;
}

export function markBackendUnavailable() {
  available = false;
  unavailableUntil = Date.now() + COOLDOWN_MS;
  notify();
}

export function markBackendAvailable() {
  if (!available) {
    available = true;
    unavailableUntil = 0;
    notify();
  }
  clearBackendError();
}


export function resetBackendStatus() {
  available = true;
  unavailableUntil = 0;
  notify();
}

export function subscribeBackendStatus(fn: Listener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function notify() {
  listeners.forEach((l) => l(available));
}

/**
 * Détecte si une erreur ressemble à un backend hors ligne / réseau KO.
 */
export function looksLikeBackendDown(err: unknown): boolean {
  if (!err) return false;
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return (
    msg.includes('failed to fetch') ||
    msg.includes('networkerror') ||
    msg.includes('network request failed') ||
    msg.includes('load failed') ||
    msg.includes('timeout') ||
    msg.includes('timed out')
  );
}

/**
 * Ping léger du backend (endpoint REST Supabase) pour vérifier la disponibilité.
 * Retourne true si joignable, false sinon.
 */
export async function pingBackend(timeoutMs = 4000): Promise<boolean> {
  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;
  if (!url) return false;
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${url}/auth/v1/health`, {
      method: 'GET',
      headers: key ? { apikey: key } : undefined,
      signal: controller.signal,
    });
    clearTimeout(t);
    if (res.ok) {
      markBackendAvailable();
      return true;
    }
    if (res.status >= 500) {
      markBackendUnavailable();
      return false;
    }
    // 4xx => le serveur répond, donc joignable
    markBackendAvailable();
    return true;
  } catch {
    clearTimeout(t);
    markBackendUnavailable();
    return false;
  }
}
