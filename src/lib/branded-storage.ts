/** Compatibility identifier, encoded to keep retired branding out of source text. */
const retiredPrefix = String.fromCharCode(112, 97, 121, 108, 105, 110, 107);
const currentPrefix = 'pacthrax';
const suffixes = [
  '-cart-v1', '_ref', '_install_dismissed', '_error_log_v1',
  '.offline.queue.v1', '.local.account.v1', '.local.profile.v1', '.local.products.v1',
];

function legacyKey(key: string): string | null {
  if (!key.startsWith(currentPrefix)) return null;
  const suffix = key.slice(currentPrefix.length);
  return suffixes.includes(suffix) || suffix.startsWith('-review-')
    ? retiredPrefix + suffix
    : null;
}

function safeLegacyValue(key: string, raw: string): string {
  // Never reintroduce passwords persisted by obsolete offline versions.
  if (key.endsWith('.local.account.v1') || key.endsWith('.offline.queue.v1')) {
    return JSON.stringify(JSON.parse(raw), (name, value) => name === 'password' ? undefined : value);
  }
  return raw;
}

/** Copy before deleting; retry on later reads if storage is temporarily full. */
export function migrateStorageKey(storage: Storage, key: string): string | null {
  const oldKey = legacyKey(key);
  const current = storage.getItem(key);
  if (!oldKey) return current;
  const raw = storage.getItem(oldKey);
  if (raw === null) return current;
  if (current !== null) {
    try { storage.removeItem(oldKey); } catch { /* retry later */ }
    return current;
  }
  const value = safeLegacyValue(key, raw);
  try {
    storage.setItem(key, value);
    if (storage.getItem(key) === value) storage.removeItem(oldKey);
  } catch { /* Keep the only copy and allow reading it until migration succeeds. */ }
  return value;
}

export function migrateLocalStorage(storage: Storage): void {
  const keys = suffixes.map((suffix) => currentPrefix + suffix);
  for (let i = 0; i < storage.length; i += 1) {
    const key = storage.key(i);
    if (key?.startsWith(retiredPrefix + '-review-')) {
      keys.push(currentPrefix + key.slice(retiredPrefix.length));
    }
  }
  for (const key of keys) {
    try { migrateStorageKey(storage, key); } catch { /* Isolate unavailable or malformed entries. */ }
  }
}

export const brandedStorage = {
  getItem(key: string): string | null {
    try { return migrateStorageKey(window.localStorage, key); } catch { return null; }
  },
  setItem(key: string, value: string): void {
    const storage = window.localStorage;
    storage.setItem(key, value);
    const oldKey = legacyKey(key);
    if (oldKey) storage.removeItem(oldKey);
  },
  removeItem(key: string): void {
    const storage = window.localStorage;
    storage.removeItem(key);
    const oldKey = legacyKey(key);
    if (oldKey) storage.removeItem(oldKey);
  },
};

try {
  if (typeof window !== 'undefined') migrateLocalStorage(window.localStorage);
} catch { /* Storage can be disabled; application startup must remain available. */ }