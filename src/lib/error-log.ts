import { brandedStorage } from '@/lib/branded-storage';
import { supabase } from '@/integrations/supabase/client';
import { isBackendAvailable, looksLikeBackendDown } from '@/lib/backend-status';

export type ErrorArea =
  | 'upload'
  | 'cart'
  | 'admin'
  | 'auth'
  | 'payment'
  | 'shop'
  | 'app'
  | 'network'
  | 'other';

export type ErrorSeverity = 'warning' | 'error' | 'critical';

export interface LoggedError {
  area: ErrorArea;
  severity: ErrorSeverity;
  message: string;
  details?: Record<string, unknown>;
  route: string;
  at: number;
}

const LOCAL_KEY = 'pacthrax_error_log_v1';
const LOCAL_MAX = 50;
const THROTTLE_MS = 10_000;

export const APP_VERSION: string =
  (import.meta.env.VITE_APP_VERSION as string | undefined) ?? 'dev';

const recent = new Map<string, number>();
type Listener = (entry: LoggedError) => void;
const listeners = new Set<Listener>();

function toMessage(err: unknown): string {
  if (!err) return 'Erreur inconnue';
  if (typeof err === 'string') return err;
  if (err instanceof Error) return err.message || err.name;
  const anyErr = err as { message?: string };
  if (anyErr?.message) return anyErr.message;
  try {
    return JSON.stringify(err).slice(0, 500);
  } catch {
    return String(err);
  }
}

function readLocal(): LoggedError[] {
  try {
    const raw = brandedStorage.getItem(LOCAL_KEY);
    return raw ? (JSON.parse(raw) as LoggedError[]) : [];
  } catch {
    return [];
  }
}

function writeLocal(entries: LoggedError[]) {
  try {
    brandedStorage.setItem(LOCAL_KEY, JSON.stringify(entries.slice(0, LOCAL_MAX)));
  } catch {
    /* quota plein : on ignore */
  }
}

/** Dernières erreurs conservées sur l'appareil (utile hors ligne / support). */
export function getLocalErrors(): LoggedError[] {
  return readLocal();
}

export function clearLocalErrors() {
  try {
    brandedStorage.removeItem(LOCAL_KEY);
  } catch {
    /* ignore */
  }
}

/** S'abonner aux erreurs (alertes temps réel côté client). */
export function subscribeErrors(fn: Listener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/**
 * Journalise une erreur : console + stockage local + table `error_logs`
 * (best-effort, ne casse jamais le flux utilisateur).
 */
export function logError(
  area: ErrorArea,
  error: unknown,
  options: { details?: Record<string, unknown>; severity?: ErrorSeverity } = {},
): void {
  const message = toMessage(error).slice(0, 2000);
  const severity: ErrorSeverity = options.severity ?? 'error';
  const route =
    typeof window !== 'undefined' ? `${window.location.pathname}${window.location.search}` : '';

  const entry: LoggedError = {
    area,
    severity,
    message,
    details: options.details,
    route,
    at: Date.now(),
  };

  // eslint-disable-next-line no-console
  console.error(`[pacthrax:${area}] ${message}`, options.details ?? '');

  writeLocal([entry, ...readLocal()]);
  listeners.forEach((l) => {
    try {
      l(entry);
    } catch {
      /* ignore */
    }
  });

  // Anti-spam : une même erreur au plus toutes les 10s
  const key = `${area}|${severity}|${message}`;
  const last = recent.get(key) ?? 0;
  if (Date.now() - last < THROTTLE_MS) return;
  recent.set(key, Date.now());

  // Pas la peine d'envoyer si le backend est déjà connu comme injoignable
  if (looksLikeBackendDown(error) || !isBackendAvailable()) return;

  void sendToBackend(entry, options.details);
}

async function sendToBackend(entry: LoggedError, details?: Record<string, unknown>) {
  try {
    const { data } = await supabase.auth.getSession();
    let payloadDetails: Record<string, unknown> | null = details ?? null;
    try {
      JSON.stringify(payloadDetails);
    } catch {
      payloadDetails = null;
    }
    await (supabase as any).from('error_logs').insert({
      user_id: data.session?.user?.id ?? null,
      area: entry.area,
      severity: entry.severity,
      message: entry.message,
      details: payloadDetails,
      route: entry.route.slice(0, 500),
      user_agent:
        typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 500) : null,
      app_version: APP_VERSION,
    });
  } catch {
    /* la journalisation ne doit jamais faire échouer l'app */
  }
}

let installed = false;

/** Capture globale : erreurs JS non gérées et promesses rejetées. */
export function installGlobalErrorHandlers() {
  if (installed || typeof window === 'undefined') return;
  installed = true;

  window.addEventListener('error', (event) => {
    if (!event.error && !event.message) return;
    logError('app', event.error ?? event.message, {
      severity: 'critical',
      details: { source: event.filename, line: event.lineno, col: event.colno },
    });
  });

  window.addEventListener('unhandledrejection', (event) => {
    logError('app', event.reason, { severity: 'critical', details: { kind: 'unhandledrejection' } });
  });

  // Coupures réseau : trace la perte de connexion (monitoring temps réel)
  let offlineSince = 0;
  window.addEventListener('offline', () => {
    offlineSince = Date.now();
  });
  window.addEventListener('online', () => {
    if (!offlineSince) return;
    const seconds = Math.round((Date.now() - offlineSince) / 1000);
    offlineSince = 0;
    if (seconds >= 5) {
      logError('network', `Connexion perdue pendant ${seconds}s`, {
        severity: 'warning',
        details: { kind: 'offline-period', seconds },
      });
    }
  });
}
