/**
 * Suivi léger de la disponibilité du backend (Lovable Cloud).
 * Évite de relancer en boucle des appels quand le serveur est hors ligne.
 */

type Listener = (available: boolean) => void;

let available = true;
let unavailableUntil = 0;
const listeners = new Set<Listener>();

const COOLDOWN_MS = 15_000; // pendant 15s on considère le backend KO après un échec réseau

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
