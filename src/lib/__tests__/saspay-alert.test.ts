import { describe, expect, it } from 'vitest';
import { buildWhatsAppAlert } from '../../../supabase/functions/notify-admin-payment-whatsapp/message';
import { grantsAccess } from '../payments/providers';
import { buildSasPayTemplateParameters, SASPAY_WHATSAPP_SENDING_ENABLED } from '../../../supabase/functions/notify-admin-payment-whatsapp/template';

const id = '11111111-1111-4111-8111-111111111111';
const tx = { id, amount: 2500, currency: 'FCFA', product: 'pro', reference: 'QA-SASPAY', created_at: '2026-10-18T00:58:00Z' };

describe('SasPay admin alert', () => {
  it('prepares the declared reference as the first template parameter', () => {
    const { link } = buildWhatsAppAlert(tx, 'https://pocket-store-africa.lovable.app');
    expect(buildSasPayTemplateParameters(tx.reference, tx.amount, tx.currency, link).components[0].parameters[0].text).toBe('QA-SASPAY');
  });
  it('prepares the recorded amount and currency as the second parameter', () => {
    const { link } = buildWhatsAppAlert(tx, 'https://pocket-store-africa.lovable.app');
    expect(buildSasPayTemplateParameters(tx.reference, tx.amount, tx.currency, link).components[0].parameters[1].text).toBe('2500 FCFA');
  });
  it('prepares the exact transaction link as the third parameter', () => {
    const { link } = buildWhatsAppAlert(tx, 'https://pocket-store-africa.lovable.app');
    expect(buildSasPayTemplateParameters(tx.reference, tx.amount, tx.currency, link).components[0].parameters[2].text).toBe(`https://pocket-store-africa.lovable.app/admin?tab=transactions&tx=${id}`);
  });
  it('keeps sending disabled while the template is a draft', () => {
    expect(SASPAY_WHATSAPP_SENDING_ENABLED).toBe(false);
  });
  it('rejects an invalid amount', () => {
    expect(() => buildSasPayTemplateParameters(tx.reference, -1, tx.currency, 'https://pocket-store-africa.lovable.app/admin')).toThrow('Invalid payment amount');
  });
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