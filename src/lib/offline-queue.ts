import { brandedStorage } from '@/lib/branded-storage';
/**
 * File d'attente locale pour les actions à synchroniser quand le backend revient.
 * Stockée en localStorage afin de survivre aux rechargements.
 *
 * SÉCURITÉ: aucun mot de passe n'est jamais persisté. Le mot de passe d'inscription
 * est conservé uniquement en mémoire (perdu au rechargement) ; dans ce cas
 * l'utilisateur est invité à ressaisir ses identifiants.
 */

export type SignupPayload = { email: string };

// Mot de passe d'inscription conservé uniquement en mémoire (jamais persisté).
let pendingSignupPassword: string | null = null;

export function setPendingSignupPassword(password: string | null) {
  pendingSignupPassword = password;
}

export function getPendingSignupPassword(): string | null {
  return pendingSignupPassword;
}

export type ProfilePayload = {
  business_name: string;
  whatsapp_number: string;
  slug: string;
  category?: string;
  description?: string;
  logo_url?: string;
  cover_url?: string;
  welcome_message?: string;
};
export type ProductPayload = {
  name: string;
  price: number;
  description?: string;
  image_url?: string;
};

export type QueueItem =
  | { id: string; type: 'signup'; payload: SignupPayload; createdAt: number; attempts: number }
  | { id: string; type: 'profile'; payload: ProfilePayload; createdAt: number; attempts: number }
  | { id: string; type: 'product'; payload: ProductPayload; createdAt: number; attempts: number };

const STORAGE_KEY = 'pacthrax.offline.queue.v1';
type Listener = (items: QueueItem[]) => void;
const listeners = new Set<Listener>();

function read(): QueueItem[] {
  try {
    const raw = brandedStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function write(items: QueueItem[]) {
  try {
    brandedStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    /* quota plein, on ignore */
  }
  listeners.forEach((l) => l(items));
}

function uid() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function listQueue(): QueueItem[] {
  return read();
}

export function queueCount(): number {
  return read().length;
}

export function subscribeQueue(fn: Listener): () => void {
  listeners.add(fn);
  fn(read());
  return () => {
    listeners.delete(fn);
  };
}

export function enqueueSignup(payload: SignupPayload): QueueItem {
  // Un seul signup à la fois — on remplace s'il existe déjà
  const items: QueueItem[] = read().filter((i) => i.type !== 'signup');
  const item: QueueItem = { id: uid(), type: 'signup', payload, createdAt: Date.now(), attempts: 0 };
  items.unshift(item);
  write(items);
  return item;
}

export function enqueueProfile(payload: ProfilePayload): QueueItem {
  // Un seul profil à la fois — on remplace l'éventuel précédent
  const items: QueueItem[] = read().filter((i) => i.type !== 'profile');
  const item: QueueItem = { id: uid(), type: 'profile', payload, createdAt: Date.now(), attempts: 0 };
  items.push(item);
  write(items);
  return item;
}

export function enqueueProduct(payload: ProductPayload): QueueItem {
  const items = read();
  const item: QueueItem = { id: uid(), type: 'product', payload, createdAt: Date.now(), attempts: 0 };
  items.push(item);
  write(items);
  return item;
}

export function removeItem(id: string) {
  write(read().filter((i) => i.id !== id));
}

export function incrementAttempts(id: string) {
  const items = read();
  const target = items.find((i) => i.id === id);
  if (target) {
    target.attempts += 1;
    write(items);
  }
}

export function resetAllAttempts() {
  const items = read().map((i) => ({ ...i, attempts: 0 }));
  write(items);
}

/** Demande à la boucle de synchronisation de retenter immédiatement. */
export function requestSyncNow() {
  window.dispatchEvent(new CustomEvent('pacthrax:sync-now'));
}

export function clearQueue() {
  write([]);
}


export function findSignup(): Extract<QueueItem, { type: 'signup' }> | undefined {
  return read().find((i): i is Extract<QueueItem, { type: 'signup' }> => i.type === 'signup');
}

export function findProfile(): Extract<QueueItem, { type: 'profile' }> | undefined {
  return read().find((i): i is Extract<QueueItem, { type: 'profile' }> => i.type === 'profile');
}

export function listProducts(): Extract<QueueItem, { type: 'product' }>[] {
  return read().filter((i): i is Extract<QueueItem, { type: 'product' }> => i.type === 'product');
}
