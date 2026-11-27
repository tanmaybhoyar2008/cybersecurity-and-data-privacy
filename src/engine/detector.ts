import {
  classifyRiskLevel,
  normalizeForCategory,
} from './classifier';
import { resolveOverlaps } from './overlapResolver';
import { PII_REGEX } from './patterns';
import {
  isValidAadhaarFormat,
  isValidBankAccountCandidate,
  isValidEmail,
  isValidIFSC,
  isValidIndianPhone,
  isValidInternationalPhone,
  isValidIPv4,
  isValidIPv6,
  isValidPANFormat,
  isValidPersonNameCandidate,
  validateCreditCardCandidate,
} from './validators';
import {
  Detection,
  DetectionRuleConfig,
  PIICategory,
  ScanMetrics,
  ScanResult,
} from '../types';

export const DEFAULT_RULE_CONFIG: DetectionRuleConfig = {
  enabledCategories: {
    EMAIL: true,
    PHONE: true,
    IP_ADDRESS: true,
    PAN: true,
    AADHAAR: true,
    CREDIT_CARD: true,
    PERSON_NAME: true,
    ADDRESS: true,
    DATE_OF_BIRTH: true,
    BANK_ACCOUNT: true,
    IFSC: true,
    PASSPORT: true,
    EMPLOYEE_ID: true,
  },
  allowInternationalPhones: true,
  contextualConfidenceOnly: false,
};

/**
 * Deterministic fast non-cryptographic hash for input/config staleness comparison.
 * Never persisted or transmitted.
 */
export function computeContentHash(text: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0)
    .toString(16)
    .padStart(8, '0')}:${text.length}`;
}

export function computeConfigHash(config: DetectionRuleConfig): string {
  return computeContentHash(JSON.stringify(config));
}

function makeDetection(
  index: number,
  category: PIICategory,
  value: string,
  start: number,
  end: number,
  validationStatus: Detection['validationStatus'],
  validationNote: string,
  confidence: Detection['confidence'],
  contextLabel?: string
): Detection {
  return {
    id: `det_${category}_${start}_${end}_${index}`,
    category,
    value,
    normalizedValue: normalizeForCategory(category, value),
    start,
    end,
    validationStatus,
    validationNote,
    riskLevel: classifyRiskLevel(category),
    confidence,
    selected: true,
    excluded: false,
    contextLabel,
  };
}

function runRegex(pattern: RegExp, text: string, onMatch: (m: RegExpExecArray) => void): void {
  const regex = new RegExp(pattern.source, pattern.flags);
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    if (match[0].length === 0) {
      regex.lastIndex += 1;
      continue;
    }
    onMatch(match);
  }
}

export interface DetectOptions {
  onProgress?: (percent: number) => void;
}

export function detectPII(
  text: string,
  config: DetectionRuleConfig = DEFAULT_RULE_CONFIG,
  options?: DetectOptions
): ScanResult {
  const startedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const inputHash = computeContentHash(text);
  const configHash = computeConfigHash(config);

  if (!text) {
    options?.onProgress?.(100);
    return {
      detections: [],
      metrics: {
        durationMs: 0,
        rejectedCardCandidatesCount: 0,
        totalCharacters: 0,
        scannedAt: new Date().toISOString(),
      },
      inputHash,
      configHash,
    };
  }

  const candidates: Detection[] = [];
  let seq = 0;
  let rejectedCardCandidatesCount = 0;
  const enabled = config.enabledCategories;

  options?.onProgress?.(10);

  // 1. EMAIL
  if (enabled.EMAIL) {
    runRegex(PII_REGEX.EMAIL, text, (m) => {
      const value = m[0];
      if (isValidEmail(value)) {
        candidates.push(
          makeDetection(
            seq++,
            'EMAIL',
            value,
            m.index,
            m.index + value.length,
            'valid_format',
            'Valid RFC-style email format',
            'high'
          )
        );
      }
    });
  }

  options?.onProgress?.(22);

  // 2. CREDIT / DEBIT CARD CANDIDATES (Mandatory Luhn Check)
  if (enabled.CREDIT_CARD) {
    runRegex(PII_REGEX.CREDIT_CARD, text, (m) => {
      const value = m[0];
      const check = validateCreditCardCandidate(value);
      if (check.isCandidateLength) {
        if (check.isLuhnValid) {
          candidates.push(
            makeDetection(
              seq++,
              'CREDIT_CARD',
              value,
              m.index,
              m.index + value.length,
              'luhn_valid',
              'Luhn checksum valid (does not verify active/issued card)',
              'high'
            )
          );
        } else {
          // Safely count rejected card candidates without storing raw value
          rejectedCardCandidatesCount += 1;
        }
      }
    });
  }

  options?.onProgress?.(35);

  // 3. AADHAAR
  if (enabled.AADHAAR) {
    runRegex(PII_REGEX.AADHAAR, text, (m) => {
      const value = m[0];
      if (isValidAadhaarFormat(value)) {
        candidates.push(
          makeDetection(
            seq++,
            'AADHAAR',
            value,
            m.index,
            m.index + value.length,
            'valid_format',
            '12-digit Aadhaar format candidate (not UIDAI-verified)',
            'high'
          )
        );
      }
    });
  }

  // 4. PAN
  if (enabled.PAN) {
    runRegex(PII_REGEX.PAN, text, (m) => {
      const value = m[0];
      if (isValidPANFormat(value)) {
        candidates.push(
          makeDetection(
            seq++,
            'PAN',
            value,
            m.index,
            m.index + value.length,
            'valid_format',
            'Matches 10-character PAN pattern (format match only)',
            'high'
          )
        );
      }
    });
  }

  options?.onProgress?.(48);

  // 5. IP ADDRESSES (IPv4 & IPv6)
  if (enabled.IP_ADDRESS) {
    runRegex(PII_REGEX.IP_V4, text, (m) => {
      const value = m[0];
      // Avoid matching software versions preceded by 'v' or 'V'
      const prevChar = m.index > 0 ? text[m.index - 1] : '';
      if (prevChar === 'v' || prevChar === 'V') return;
      if (isValidIPv4(value)) {
        candidates.push(
          makeDetection(
            seq++,
            'IP_ADDRESS',
            value,
            m.index,
            m.index + value.length,
            'ipv4_valid',
            'Valid IPv4 address (0-255 octets)',
            'high'
          )
        );
      }
    });

    runRegex(PII_REGEX.IP_V6, text, (m) => {
      const value = m[0];
      if (isValidIPv6(value)) {
        candidates.push(
          makeDetection(
            seq++,
            'IP_ADDRESS',
            value,
            m.index,
            m.index + value.length,
            'ipv6_valid',
            'Valid IPv6 address format',
            'high'
          )
        );
      }
    });
  }

  options?.onProgress?.(60);

  // 6. PHONE NUMBERS
  if (enabled.PHONE) {
    runRegex(PII_REGEX.PHONE_INDIAN, text, (m) => {
      const value = m[0];
      // Avoid matching dates like 2026-11-27 or decimal fragments
      if (isValidIndianPhone(value)) {
        candidates.push(
          makeDetection(
            seq++,
            'PHONE',
            value,
            m.index,
            m.index + value.length,
            'valid_format',
            'Valid Indian mobile number format',
            'high'
          )
        );
      }
    });

    if (config.allowInternationalPhones) {
      runRegex(PII_REGEX.PHONE_INTERNATIONAL, text, (m) => {
        const value = m[0];
        if (isValidInternationalPhone(value)) {
          candidates.push(
            makeDetection(
              seq++,
              'PHONE',
              value,
              m.index,
              m.index + value.length,
              'valid_format',
              'Valid international phone format',
              'medium'
            )
          );
        }
      });
    }
  }

  options?.onProgress?.(72);

  // 7. IFSC
  if (enabled.IFSC) {
    runRegex(PII_REGEX.IFSC, text, (m) => {
      const value = m[0];
      if (isValidIFSC(value)) {
        candidates.push(
          makeDetection(
            seq++,
            'IFSC',
            value,
            m.index,
            m.index + value.length,
            'valid_format',
            'Valid 11-character IFSC structure',
            'high'
          )
        );
      }
    });
  }

  // 8. CONTEXTUAL CATEGORIES
  if (enabled.BANK_ACCOUNT) {
    runRegex(PII_REGEX.BANK_ACCOUNT, text, (m) => {
      const captured = m[1];
      if (!captured) return;
      const value = captured.trim();
      if (isValidBankAccountCandidate(value)) {
        const offset = m.index + m[0].indexOf(captured);
        candidates.push(
          makeDetection(
            seq++,
            'BANK_ACCOUNT',
            value,
            offset,
            offset + value.length,
            'contextual_match',
            '9–18 digit bank account candidate near banking keyword',
            'contextual',
            'Banking keyword context'
          )
        );
      }
    });
  }

  if (enabled.PASSPORT) {
    runRegex(PII_REGEX.PASSPORT, text, (m) => {
      const captured = m[1];
      if (!captured) return;
      const offset = m.index + m[0].indexOf(captured);
      candidates.push(
        makeDetection(
          seq++,
          'PASSPORT',
          captured,
          offset,
          offset + captured.length,
          'contextual_match',
          'Passport identifier near passport label',
          'contextual',
          'Passport keyword context'
        )
      );
    });
  }

  if (enabled.EMPLOYEE_ID) {
    runRegex(PII_REGEX.EMPLOYEE_ID, text, (m) => {
      const captured = m[1];
      if (!captured) return;
      const offset = m.index + m[0].indexOf(captured);
      candidates.push(
        makeDetection(
          seq++,
          'EMPLOYEE_ID',
          captured,
          offset,
          offset + captured.length,
          'contextual_match',
          'Employee identifier near staff/badge label',
          'contextual',
          'Employee ID context'
        )
      );
    });
  }

  options?.onProgress?.(85);

  if (enabled.DATE_OF_BIRTH) {
    runRegex(PII_REGEX.DATE_OF_BIRTH, text, (m) => {
      const captured = m[1];
      if (!captured) return;
      const offset = m.index + m[0].indexOf(captured);
      candidates.push(
        makeDetection(
          seq++,
          'DATE_OF_BIRTH',
          captured,
          offset,
          offset + captured.length,
          'contextual_match',
          'Date pattern near DOB/Birth context',
          'contextual',
          'DOB keyword context'
        )
      );
    });
  }

  if (enabled.PERSON_NAME) {
    runRegex(PII_REGEX.PERSON_NAME_LABEL, text, (m) => {
      const captured = m[1]?.trim();
      if (!captured || !isValidPersonNameCandidate(captured)) return;
      const offset = m.index + m[0].indexOf(captured);
      candidates.push(
        makeDetection(
          seq++,
          'PERSON_NAME',
          captured,
          offset,
          offset + captured.length,
          'contextual_match',
          'Name candidate detected after explicit name label',
          'contextual',
          'Explicit name label'
        )
      );
    });

    if (!config.contextualConfidenceOnly) {
      runRegex(PII_REGEX.PERSON_NAME_HONORIFIC, text, (m) => {
        const captured = m[1]?.trim();
        if (!captured || !isValidPersonNameCandidate(captured)) return;
        const offset = m.index + m[0].indexOf(captured);
        candidates.push(
          makeDetection(
            seq++,
            'PERSON_NAME',
            captured,
            offset,
            offset + captured.length,
            'contextual_match',
            'Name candidate detected after honorific prefix',
            'contextual',
            'Honorific prefix'
          )
        );
      });
    }
  }

  if (enabled.ADDRESS) {
    runRegex(PII_REGEX.ADDRESS_LABEL, text, (m) => {
      const captured = m[1]?.trim();
      if (!captured || captured.length < 10) return;
      const offset = m.index + m[0].indexOf(captured);
      candidates.push(
        makeDetection(
          seq++,
          'ADDRESS',
          captured,
          offset,
          offset + captured.length,
          'contextual_match',
          'Address segment detected after address label',
          'contextual',
          'Address label context'
        )
      );
    });
  }

  const resolved = resolveOverlaps(candidates);
  options?.onProgress?.(100);

  const endedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const metrics: ScanMetrics = {
    durationMs: Math.max(0, Math.round((endedAt - startedAt) * 100) / 100),
    rejectedCardCandidatesCount,
    totalCharacters: text.length,
    scannedAt: new Date().toISOString(),
  };

  return {
    detections: resolved,
    metrics,
    inputHash,
    configHash,
  };
}
