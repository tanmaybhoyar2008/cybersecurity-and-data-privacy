export const SECURITY_POLICY = {
  zeroServerProcessing: true,
  zeroExternalTransmission: true,
  zeroSensitivePersistentStorage: true,
  allowExternalCdn: false,
  allowAnalytics: false,
  cspPolicy:
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; worker-src 'self' blob:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self';",
  limitations: [
    'Browser-managed JavaScript memory and garbage collection cannot guarantee physical RAM overwriting when clearing a session.',
    'A browser application cannot protect against a compromised operating system, keyloggers, screen-recording malware, or malicious browser extensions.',
    'Pattern and contextual PII detection reduces exposure risk but cannot guarantee 100% detection of every unstructured personal identifier.',
    'Luhn checksum validation confirms mathematical card-number format conformance only; it does not prove a card is issued or active.',
    'PAN and Aadhaar pattern matching detect structural format only; they do not verify official government issuance.',
  ],
} as const;

export const ALLOWED_PREFERENCES_STORAGE_KEY = 'privacyguard_ui_preferences_v1';

/**
 * Inspects browser storage APIs to verify zero sensitive document/PII leakage.
 */
export function auditBrowserStorage(): {
  localStorageKeys: string[];
  sessionStorageKeys: string[];
  cookieCount: number;
  hasUnauthorizedKeys: boolean;
} {
  const localKeys: string[] = [];
  const sessionKeys: string[] = [];

  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (k) localKeys.push(k);
    }
  } catch {
    // Ignore restricted storage environments
  }

  try {
    for (let i = 0; i < window.sessionStorage.length; i += 1) {
      const k = window.sessionStorage.key(i);
      if (k) sessionKeys.push(k);
    }
  } catch {
    // Ignore restricted storage environments
  }

  const rawCookies = typeof document !== 'undefined' ? document.cookie.trim() : '';
  const cookieCount = rawCookies ? rawCookies.split(';').filter(Boolean).length : 0;

  const hasUnauthorizedKeys =
    localKeys.some((k) => k !== ALLOWED_PREFERENCES_STORAGE_KEY) ||
    sessionKeys.length > 0;

  return {
    localStorageKeys: localKeys,
    sessionStorageKeys: sessionKeys,
    cookieCount,
    hasUnauthorizedKeys,
  };
}
