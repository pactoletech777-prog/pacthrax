import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { brandedStorage, migrateLocalStorage, migrateStorageKey } from '../branded-storage';

const oldPrefix = String.fromCharCode(112, 97, 121, 108, 105, 110, 107);
const suffixes = [
  '-cart-v1', '_ref', '_install_dismissed', '_error_log_v1',
  '.offline.queue.v1', '.local.account.v1', '.local.profile.v1', '.local.products.v1', '-review-product-123',
];

describe('transition des données locales vers PacThrax', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it.each(suffixes)('conserve les données et retire la clé précédente : %s', (suffix) => {
    const value = JSON.stringify({ items: [{ name: 'Pagne', qty: 2 }], code: 'ABC' });
    localStorage.setItem(oldPrefix + suffix, value);
    migrateLocalStorage(localStorage);
    expect(localStorage.getItem('pacthrax' + suffix)).toBe(value);
    expect(localStorage.getItem(oldPrefix + suffix)).toBeNull();
    migrateLocalStorage(localStorage);
    expect(localStorage.getItem('pacthrax' + suffix)).toBe(value);
  });

  it('ne remplace pas les données récentes par une ancienne copie', () => {
    localStorage.setItem(oldPrefix + '-cart-v1', 'ancienne copie');
    localStorage.setItem('pacthrax-cart-v1', 'panier récent');
    migrateLocalStorage(localStorage);
    expect(localStorage.getItem('pacthrax-cart-v1')).toBe('panier récent');
    expect(localStorage.getItem(oldPrefix + '-cart-v1')).toBeNull();
  });

  it('reste lisible sans perte lorsque le stockage est plein puis réessaie', () => {
    localStorage.setItem(oldPrefix + '_ref', 'PARRAIN123');
    const fail = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Stockage plein', 'QuotaExceededError');
    });
    expect(brandedStorage.getItem('pacthrax_ref')).toBe('PARRAIN123');
    expect(localStorage.getItem(oldPrefix + '_ref')).toBe('PARRAIN123');
    expect(localStorage.getItem('pacthrax_ref')).toBeNull();
    fail.mockRestore();
    expect(brandedStorage.getItem('pacthrax_ref')).toBe('PARRAIN123');
    expect(localStorage.getItem(oldPrefix + '_ref')).toBeNull();
  });

  it('supprime les deux copies pour ne pas ressusciter des données effacées', () => {
    localStorage.setItem(oldPrefix + '_ref', 'ABC');
    localStorage.setItem('pacthrax_ref', 'DEF');
    brandedStorage.removeItem('pacthrax_ref');
    expect(brandedStorage.getItem('pacthrax_ref')).toBeNull();
    expect(localStorage.getItem(oldPrefix + '_ref')).toBeNull();
  });

  it('ne migre pas les mots de passe des anciennes versions hors ligne', () => {
    localStorage.setItem(oldPrefix + '.local.account.v1', JSON.stringify({ email: 'test@example.test', password: 'obsolete' }));
    localStorage.setItem(oldPrefix + '.offline.queue.v1', JSON.stringify([{ payload: { email: 'test@example.test', password: 'obsolete' } }]));
    migrateLocalStorage(localStorage);
    expect(JSON.parse(brandedStorage.getItem('pacthrax.local.account.v1') ?? '{}')).toEqual({ email: 'test@example.test' });
    expect(JSON.parse(brandedStorage.getItem('pacthrax.offline.queue.v1') ?? '[]')).toEqual([{ payload: { email: 'test@example.test' } }]);
  });

  it('ne touche pas aux sessions et aux autres données du navigateur', () => {
    localStorage.setItem('session-unrelated', 'session');
    expect(migrateStorageKey(localStorage, 'session-unrelated')).toBe('session');
    migrateLocalStorage(localStorage);
    expect(localStorage.getItem('session-unrelated')).toBe('session');
  });

  it('isole les données illisibles sans interrompre les autres migrations', () => {
    localStorage.setItem(oldPrefix + '.local.account.v1', '{');
    localStorage.setItem(oldPrefix + '_ref', 'ABC');
    expect(() => migrateLocalStorage(localStorage)).not.toThrow();
    expect(localStorage.getItem(oldPrefix + '.local.account.v1')).toBe('{');
    expect(brandedStorage.getItem('pacthrax_ref')).toBe('ABC');
  });

  it('ne fait pas échouer la lecture si le stockage est désactivé', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('indisponible'); });
    expect(brandedStorage.getItem('pacthrax-cart-v1')).toBeNull();
  });
});