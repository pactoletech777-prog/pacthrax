import { describe, expect, it } from 'vitest';
import { activationCodeFromQr, formatActivationCode, isActivationCode, normalizeActivationCode } from '../activation-code';

describe('activation code compatibility', () => {
  it('preserves existing eight-digit codes including leading zeroes', () => {
    expect(normalizeActivationCode('0012-3456')).toBe('00123456');
    expect(isActivationCode('0012-3456')).toBe(true);
  });
  it('accepts all 24 hexadecimal characters without truncation', () => {
    expect(normalizeActivationCode('abcdef12-34567890-abcdef12')).toBe('ABCDEF1234567890ABCDEF12');
    expect(isActivationCode('ABCDEF1234567890ABCDEF12')).toBe(true);
    expect(formatActivationCode('ABCDEF1234567890ABCDEF12')).toBe('ABCD-EF12-3456-7890-ABCD-EF12');
  });
  it('rejects partial or malformed codes rather than extracting eight digits', () => {
    for (const code of ['1234567', '123456789', 'GBCDEF1234567890ABCDEF12', '12345678<script>', 'ABCDEF1234567890ABCDEF1']) {
      expect(isActivationCode(code)).toBe(false);
    }
  });
  it('reads both old and new QR links without partial matches', () => {
    expect(activationCodeFromQr('https://example.test/paiement?code=00123456')).toBe('00123456');
    expect(activationCodeFromQr('https://example.test/paiement?code=ABCDEF1234567890ABCDEF12')).toBe('ABCDEF1234567890ABCDEF12');
    expect(activationCodeFromQr('https://example.test/paiement?code=123456789')).toBeNull();
  });
});