/**
 * Luhn checksum algorithm for payment card candidate validation.
 * Note: Passing Luhn validation only indicates checksum conformance;
 * it does not prove a card number is issued, active, or genuine.
 */

export function extractDigits(input: string): string {
  return input.replace(/\D/g, '');
}

export function isAllSameDigit(digits: string): boolean {
  if (!digits) return true;
  return /^(\d)\1+$/.test(digits);
}

export function luhnCheck(rawInput: string): boolean {
  const digits = extractDigits(rawInput);

  if (digits.length < 13 || digits.length > 19) {
    return false;
  }

  if (isAllSameDigit(digits)) {
    return false;
  }

  let sum = 0;
  let shouldDouble = false;

  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let digit = digits.charCodeAt(i) - 48;
    if (digit < 0 || digit > 9) {
      return false;
    }

    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }

    sum += digit;
    shouldDouble = !shouldDouble;
  }

  return sum % 10 === 0;
}
