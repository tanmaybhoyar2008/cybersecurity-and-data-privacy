import { extractDigits, isAllSameDigit, luhnCheck } from './luhn';

export function isValidEmail(value: string): boolean {
  if (value.length > 254) return false;
  const parts = value.split('@');
  if (parts.length !== 2) return false;
  const [local, domain] = parts;
  if (!local || local.length > 64 || !domain || domain.length > 253) return false;
  if (local.startsWith('.') || local.endsWith('.') || local.includes('..')) return false;
  if (domain.includes('..') || !domain.includes('.')) return false;
  const labels = domain.split('.');
  const tld = labels[labels.length - 1];
  if (!/^[A-Za-z]{2,24}$/.test(tld)) return false;
  return labels.every(
    (label) =>
      label.length >= 1 &&
      label.length <= 63 &&
      /^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?$/.test(label)
  );
}

export function isValidIPv4(value: string): boolean {
  const parts = value.split('.');
  if (parts.length !== 4) return false;
  return parts.every((part) => {
    if (!/^\d{1,3}$/.test(part)) return false;
    if (part.length > 1 && part.startsWith('0')) return false;
    const num = Number(part);
    return num >= 0 && num <= 255;
  });
}

export function isValidIPv6(value: string): boolean {
  if (!value.includes(':')) return false;

  // Reject timestamps like 10:46:25 by requiring either :: compression or all 7 colons
  const hasCompression = value.includes('::');
  const colonCount = (value.match(/:/g) || []).length;

  if (!hasCompression && colonCount !== 7) {
    return false;
  }

  // At most one '::'
  if (hasCompression && value.indexOf('::') !== value.lastIndexOf('::')) {
    return false;
  }

  // Reject ':::'
  if (value.includes(':::')) {
    return false;
  }

  if (hasCompression) {
    const [left, right] = value.split('::');
    const leftGroups = left ? left.split(':') : [];
    const rightGroups = right ? right.split(':') : [];
    const totalGroups = leftGroups.length + rightGroups.length;
    if (totalGroups >= 8) return false;
    // Must have at least one hex digit overall (avoid matching bare '::')
    if (totalGroups === 0) return false;
    const allGroups = [...leftGroups, ...rightGroups];
    return allGroups.every((g) => /^[A-Fa-f0-9]{1,4}$/.test(g));
  }

  const groups = value.split(':');
  if (groups.length !== 8) return false;
  return groups.every((g) => /^[A-Fa-f0-9]{1,4}$/.test(g));
}

export function isValidIndianPhone(value: string): boolean {
  const digits = extractDigits(value);
  if (digits.length === 10) {
    return /^[6-9]\d{9}$/.test(digits) && !isAllSameDigit(digits);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return /^[6-9]\d{9}$/.test(digits.slice(1));
  }
  if (digits.length === 12 && digits.startsWith('91')) {
    return /^[6-9]\d{9}$/.test(digits.slice(2));
  }
  if (digits.length === 14 && digits.startsWith('0091')) {
    return /^[6-9]\d{9}$/.test(digits.slice(4));
  }
  return false;
}

export function isValidInternationalPhone(value: string): boolean {
  if (!value.trim().startsWith('+')) return false;
  const digits = extractDigits(value);
  if (digits.length < 8 || digits.length > 15) return false;
  if (isAllSameDigit(digits)) return false;
  // Require at least one separator or standard length >= 10 to avoid matching +12345678
  const hasFormatting = /[\s().-]/.test(value);
  return hasFormatting || digits.length >= 10;
}

export function isValidPANFormat(value: string): boolean {
  return /^[A-Za-z]{5}[0-9]{4}[A-Za-z]$/.test(value.trim());
}

export function isValidAadhaarFormat(value: string): boolean {
  const trimmed = value.trim();
  const digits = extractDigits(trimmed);
  if (digits.length !== 12) return false;
  if (!/^[2-9]/.test(digits)) return false;
  if (isAllSameDigit(digits)) return false;
  // Consistent formatting: either 12 continuous digits, 4-4-4 with spaces, or 4-4-4 with hyphens
  return (
    /^[2-9]\d{11}$/.test(trimmed) ||
    /^[2-9]\d{3}\s\d{4}\s\d{4}$/.test(trimmed) ||
    /^[2-9]\d{3}-\d{4}-\d{4}$/.test(trimmed)
  );
}

export interface CardValidationResult {
  isCandidateLength: boolean;
  isLuhnValid: boolean;
}

export function validateCreditCardCandidate(value: string): CardValidationResult {
  const digits = extractDigits(value);
  if (digits.length < 13 || digits.length > 19) {
    return { isCandidateLength: false, isLuhnValid: false };
  }
  if (isAllSameDigit(digits)) {
    return { isCandidateLength: false, isLuhnValid: false };
  }
  return {
    isCandidateLength: true,
    isLuhnValid: luhnCheck(digits),
  };
}

export function isValidIFSC(value: string): boolean {
  return /^[A-Z]{4}0[A-Z0-9]{6}$/.test(value.trim());
}

export function isValidBankAccountCandidate(value: string): boolean {
  const digits = extractDigits(value);
  return digits.length >= 9 && digits.length <= 18 && !isAllSameDigit(digits);
}

export function isValidPersonNameCandidate(value: string): boolean {
  const trimmed = value.trim();
  if (trimmed.length < 3 || trimmed.length > 60) return false;
  // Must not contain digits
  if (/\d/.test(trimmed)) return false;
  const words = trimmed.split(/\s+/);
  // Avoid matching common labels/sentences
  const stopWords = new Set([
    'none',
    'unknown',
    'redacted',
    'verified',
    'confidential',
    'not available',
    'na',
    'n/a',
  ]);
  if (stopWords.has(trimmed.toLowerCase())) return false;
  return words.length >= 1 && words.length <= 4;
}
