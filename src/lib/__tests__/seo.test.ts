import { describe, expect, it } from 'vitest';
import { isPrivateSeoPath } from '../seo';

describe('Indexation des espaces privés', () => {
  it.each(['/dashboard', '/admin', '/admin/ads', '/paiement', '/paiement/succes'])('exclut %s des moteurs', path => {
    expect(isPrivateSeoPath(path)).toBe(true);
  });
  it.each(['/', '/contact', '/shop/ma-boutique', '/mentions-legales', '/join'])('préserve la page publique %s', path => {
    expect(isPrivateSeoPath(path)).toBe(false);
  });
});