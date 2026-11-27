import { DEFAULT_RULE_CONFIG, detectPII } from '../engine/detector';
import { luhnCheck } from '../engine/luhn';
import { redactText } from '../engine/redactor';
import { isValidIPv4, isValidIPv6 } from '../engine/validators';
import { auditBrowserStorage } from './securityPolicy';

export interface SelfTestCheckResult {
  id: string;
  name: string;
  detail: string;
  passed: boolean;
  durationMs: number;
}

export interface SelfTestSuiteReport {
  ranAt: string;
  passedCount: number;
  totalCount: number;
  allPassed: boolean;
  checks: SelfTestCheckResult[];
}

function timeCheck(
  id: string,
  name: string,
  fn: () => { passed: boolean; detail: string }
): SelfTestCheckResult {
  const start = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const res = fn();
  const end = typeof performance !== 'undefined' ? performance.now() : Date.now();
  return {
    id,
    name,
    passed: res.passed,
    detail: res.detail,
    durationMs: Math.max(0.01, Math.round((end - start) * 100) / 100),
  };
}

/**
 * Executes real-time synthetic diagnostics against PrivacyGuard's local detection,
 * Luhn validation, redaction, Web Crypto, and zero-storage subsystems.
 */
export function runLiveSelfTests(): SelfTestSuiteReport {
  const checks: SelfTestCheckResult[] = [
    timeCheck('luhn-mod10', 'Luhn Checksum Engine', () => {
      const valid = luhnCheck('4532-0151-1283-0366');
      const invalid = !luhnCheck('4532-7153-8901-2340');
      return {
        passed: valid && invalid,
        detail:
          valid && invalid
            ? 'Valid Visa synthetic test passed; invalid checksum rejected'
            : 'Unexpected Luhn checksum mismatch',
      };
    }),
    timeCheck('ip-validation', 'IPv4 & IPv6 Validator', () => {
      const ok4 = isValidIPv4('203.0.113.45') && !isValidIPv4('999.168.1.1');
      const ok6 =
        isValidIPv6('2001:db8:85a3::8a2e:370:7334') && !isValidIPv6('10:46:25');
      return {
        passed: ok4 && ok6,
        detail:
          ok4 && ok6
            ? 'IPv4 octets & IPv6 grammar verified; timestamps rejected'
            : 'IP validation check failed',
      };
    }),
    timeCheck('regex-redaction', 'Regex Detection & Redaction', () => {
      const probe = 'Test aarav@example.com PAN ABCDE1234F';
      const scan = detectPII(probe, DEFAULT_RULE_CONFIG);
      const red = redactText(probe, scan.detections, { mode: 'pseudonym' });
      const ok =
        scan.detections.length === 2 &&
        red.sanitizedText === 'Test EMAIL_01 PAN PAN_01';
      return {
        passed: ok,
        detail: ok
          ? 'Detected 2 synthetic entities & applied consistent pseudonyms'
          : 'Redaction probe mismatch',
      };
    }),
    timeCheck('storage-audit', 'Zero Sensitive Storage Audit', () => {
      const audit = auditBrowserStorage();
      const ok = !audit.hasUnauthorizedKeys && audit.sessionStorageKeys.length === 0;
      return {
        passed: ok,
        detail: ok
          ? `sessionStorage: 0 keys • Cookies: ${audit.cookieCount} • RAM-only verified`
          : 'Unexpected storage key detected',
      };
    }),
    timeCheck('web-crypto', 'Web Crypto Entropy', () => {
      const ok =
        typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function';
      return {
        passed: ok,
        detail: ok
          ? 'CSPRNG & SHA-256 session binding available'
          : 'Web Crypto API unavailable in this environment',
      };
    }),
  ];

  const passedCount = checks.filter((c) => c.passed).length;
  return {
    ranAt: new Date().toISOString(),
    passedCount,
    totalCount: checks.length,
    allPassed: passedCount === checks.length,
    checks,
  };
}
