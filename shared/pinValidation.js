export const USERNAME_REGEX = /^[a-zA-Z0-9_.]{3,24}$/;
export const PIN_REGEX = /^\d{4,8}$/;

const COMMON_WEAK_PINS = ['1212', '121212', '1122', '112233', '2580', '0852'];

export function validatePinStrength(rawPin) {
  const pin = typeof rawPin === 'string' ? rawPin.trim() : String(rawPin ?? '').trim();

  if (!PIN_REGEX.test(pin)) {
    return { valid: false, error: 'PIN harus berupa 4-8 digit angka.' };
  }

  const isAllSameDigit = /^(\d)\1+$/.test(pin);
  const isSequential =
    '01234567890'.includes(pin) || '09876543210'.includes(pin);
  const isCommonPattern = COMMON_WEAK_PINS.includes(pin);

  if (isAllSameDigit || isSequential || isCommonPattern) {
    return {
      valid: false,
      error: 'PIN terlalu lemah! Hindari angka kembar atau berurutan.',
    };
  }

  return { valid: true, error: '' };
}
