/** Codes are normalized only for separators; never silently remove other input. */
export function normalizeActivationCode(value: string): string {
  return value.replace(/[\s-]/g, '').toUpperCase();
}

export function isActivationCode(value: string): boolean {
  const code = normalizeActivationCode(value);
  return /^\d{8}$/.test(code) || /^[0-9A-F]{24}$/.test(code);
}

export function formatActivationCode(value: string): string {
  return normalizeActivationCode(value).match(/.{1,4}/g)?.join('-') ?? '';
}

export function activationCodeFromQr(value: string): string | null {
  let candidate = value;
  try { candidate = new URL(value).searchParams.get('code') ?? ''; } catch { /* Plain code */ }
  return isActivationCode(candidate) ? normalizeActivationCode(candidate) : null;
}