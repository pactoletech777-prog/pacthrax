import { describe, expect, it } from 'vitest';
import { buildWhatsAppAlert } from '../../../supabase/functions/notify-admin-payment-whatsapp/message';
import { grantsAccess } from '../payments/providers';

const id = '11111111-1111-4111-8111-111111111111';
const tx = { id, amount: 2500, currency: 'FCFA', product: 'pro', reference: 'QA-SASPAY', created_at: '2026-10-18T00:58:00Z' };

describe('SasPay admin alert', () => {
  it('targets exactly the submitted transaction in the admin transactions tab', () => {
    const { link } = buildWhatsAppAlert(tx, 'https://pocket-store-africa.lovable.app/');
    expect(link).toBe(`https://pocket-store-africa.lovable.app/admin?tab=transactions&tx=${id}`);
  });
  it('rejects transaction IDs that could change the alert target', () => {
    expect(() => buildWhatsAppAlert({ ...tx, id: '../another-transaction' }, 'https://pocket-store-africa.lovable.app')).toThrow();
  });
  it.each(['PENDING', 'FAILED', 'CANCELLED', 'EXPIRED', 'REFUNDED'] as const)('%s never grants WhatsApp access', (status) => {
    expect(grantsAccess(status)).toBe(false);
  });
  it('only SUCCESS grants access', () => expect(grantsAccess('SUCCESS')).toBe(true));
});