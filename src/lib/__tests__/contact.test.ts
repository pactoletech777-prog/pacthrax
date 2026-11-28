import { describe, expect, it } from 'vitest';
import { buildContactWhatsAppUrl, contactSchema } from '../contact';

const request = { name: 'Awa Mensah', phone: '+2290197000000', subject: 'Créer ma boutique', message: 'Je souhaite ouvrir une boutique de vêtements.' };

describe('Public seller contact', () => {
  it('targets the confirmed support number', () => {
    const url = new URL(buildContactWhatsAppUrl(request));
    expect(url.origin + url.pathname).toBe('https://wa.me/2290140327373');
  });
  it('encodes user input without injecting URL parameters', () => {
    const url = new URL(buildContactWhatsAppUrl({ ...request, message: 'Question & paiement ? #boutique' }));
    expect([...url.searchParams.keys()]).toEqual(['text']);
    expect(url.searchParams.get('text')).toContain('Question & paiement ? #boutique');
    expect(url.searchParams.get('text')).toContain('+2290197000000');
  });
  it('rejects invalid phone numbers before opening WhatsApp', () => {
    expect(() => buildContactWhatsAppUrl({ ...request, phone: 'javascript:alert(1)' })).toThrow();
  });
  it('rejects empty or oversized messages', () => {
    expect(contactSchema.safeParse({ ...request, message: '   ' }).success).toBe(false);
    expect(contactSchema.safeParse({ ...request, message: 'a'.repeat(1001) }).success).toBe(false);
  });
});