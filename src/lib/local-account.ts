/**
 * Compte 100% local : créé quand le backend d'auth est KO.
 * Permet à l'utilisateur d'accéder à son profil et son catalogue
 * sans jamais joindre le serveur. Sera promu en vrai compte
 * dès que la synchronisation réussit (useOfflineSync).
 *
 * NOTE: le mot de passe reste en clair en localStorage tant que
 * le compte n'est pas synchronisé. Il est effacé dès que l'auth
 * Supabase confirme l'inscription.
 */

export type LocalAccount = {
  id: string; // pseudo-uuid local, préfixé "local-"
  email: string;
  password: string;
  createdAt: number;
};

export type LocalProfile = {
  business_name: string;
  whatsapp_number: string;
  slug: string;
  category?: string;
  description?: string;
  logo_url?: string;
};

export type LocalProduct = {
  id: string;
  name: string;
  price: number;
  description?: string;
  image_url?: string;
  is_active: boolean;
  created_at: string;
};

const ACCOUNT_KEY = 'paylink.local.account.v1';
const PROFILE_KEY = 'paylink.local.profile.v1';
const PRODUCTS_KEY = 'paylink.local.products.v1';

type Listener = () => void;
const listeners = new Set<Listener>();

function emit() {
  listeners.forEach((l) => l());
}

export function subscribeLocalAccount(fn: Listener): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

function readJSON<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeJSON(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* quota plein */
  }
  emit();
}

function uid(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/* ---------------- Compte ---------------- */

export function getLocalAccount(): LocalAccount | null {
  return readJSON<LocalAccount>(ACCOUNT_KEY);
}

export function createLocalAccount(email: string, password: string): LocalAccount {
  const existing = getLocalAccount();
  const acc: LocalAccount = existing ?? {
    id: uid('local'),
    email,
    password,
    createdAt: Date.now(),
  };
  acc.email = email;
  acc.password = password;
  writeJSON(ACCOUNT_KEY, acc);
  return acc;
}

export function clearLocalAccount() {
  try {
    localStorage.removeItem(ACCOUNT_KEY);
    localStorage.removeItem(PROFILE_KEY);
    localStorage.removeItem(PRODUCTS_KEY);
  } catch {
    /* ignore */
  }
  emit();
}

export function isLocalUserId(id: string | undefined | null): boolean {
  return !!id && id.startsWith('local-');
}

/* ---------------- Profil ---------------- */

export function getLocalProfile(): LocalProfile | null {
  return readJSON<LocalProfile>(PROFILE_KEY);
}

export function setLocalProfile(profile: LocalProfile) {
  writeJSON(PROFILE_KEY, profile);
}

/* ---------------- Produits ---------------- */

export function listLocalProducts(): LocalProduct[] {
  return readJSON<LocalProduct[]>(PRODUCTS_KEY) ?? [];
}

export function addLocalProduct(
  p: Omit<LocalProduct, 'id' | 'created_at' | 'is_active'>,
): LocalProduct {
  const items = listLocalProducts();
  const item: LocalProduct = {
    id: uid('lp'),
    is_active: true,
    created_at: new Date().toISOString(),
    ...p,
  };
  items.unshift(item);
  writeJSON(PRODUCTS_KEY, items);
  return item;
}

export function updateLocalProduct(id: string, updates: Partial<LocalProduct>) {
  const items = listLocalProducts().map((it) => (it.id === id ? { ...it, ...updates } : it));
  writeJSON(PRODUCTS_KEY, items);
}

export function deleteLocalProduct(id: string) {
  const items = listLocalProducts().filter((it) => it.id !== id);
  writeJSON(PRODUCTS_KEY, items);
}
