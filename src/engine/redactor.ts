import { SessionPseudonymizer } from './pseudonymizer';
import {
  Detection,
  PartialMaskPreferences,
  PIICategory,
  RedactionMode,
  RedactionResult,
  RedactionSpan,
} from '../types';

export const DEFAULT_PARTIAL_MASK_PREFS: PartialMaskPreferences = {
  emailPreserveDomain: true,
  phoneVisibleDigits: 4,
  cardVisibleDigits: 4,
  aadhaarVisibleDigits: 4,
  panVisiblePrefix: 2,
  panVisibleSuffix: 2,
};

function maskDigitsKeepingLast(
  value: string,
  keepLast: number,
  maskChar = 'X'
): string {
  const totalDigits = (value.match(/\d/g) || []).length;
  const digitsToMask = Math.max(0, totalDigits - keepLast);
  let maskedSoFar = 0;

  return value.replace(/\d/g, (digit) => {
    if (maskedSoFar < digitsToMask) {
      maskedSoFar += 1;
      return maskChar;
    }
    return digit;
  });
}

export function applyPartialMask(
  category: PIICategory,
  value: string,
  prefs: PartialMaskPreferences = DEFAULT_PARTIAL_MASK_PREFS
): string {
  switch (category) {
    case 'EMAIL': {
      const atIdx = value.indexOf('@');
      if (atIdx <= 0) return '[REDACTED]';
      const local = value.slice(0, atIdx);
      const domain = value.slice(atIdx + 1);
      const maskedLocal = `${local[0]}***`;
      if (prefs.emailPreserveDomain) {
        return `${maskedLocal}@${domain}`;
      }
      const dotIdx = domain.lastIndexOf('.');
      const tld = dotIdx > 0 ? domain.slice(dotIdx) : '';
      return `${maskedLocal}@***${tld}`;
    }

    case 'PHONE': {
      const digitsOnly = value.replace(/\D/g, '');
      const keep = Math.min(Math.max(0, prefs.phoneVisibleDigits), 6);
      // If formatted with +91 prefix, keep +91 visible only as country indicator or mask digits
      if (value.trim().startsWith('+')) {
        const spaceIdx = value.search(/[\s-]/);
        if (spaceIdx > 0 && spaceIdx <= 4) {
          const cc = value.slice(0, spaceIdx);
          const rest = value.slice(spaceIdx);
          return `${cc}${maskDigitsKeepingLast(rest, keep, 'X')}`;
        }
      }
      if (digitsOnly.length === value.length) {
        return maskDigitsKeepingLast(value, keep, 'X');
      }
      return maskDigitsKeepingLast(value, keep, 'X');
    }

    case 'CREDIT_CARD': {
      const keep = Math.min(Math.max(0, prefs.cardVisibleDigits), 4);
      return maskDigitsKeepingLast(value, keep, 'X');
    }

    case 'AADHAAR': {
      const keep = Math.min(Math.max(0, prefs.aadhaarVisibleDigits), 4);
      return maskDigitsKeepingLast(value, keep, 'X');
    }

    case 'PAN': {
      const prefixLen = Math.min(Math.max(0, prefs.panVisiblePrefix), 3);
      const suffixLen = Math.min(Math.max(0, prefs.panVisibleSuffix), 2);
      if (value.length <= prefixLen + suffixLen) {
        return '*'.repeat(value.length);
      }
      const prefix = value.slice(0, prefixLen);
      const suffix = suffixLen > 0 ? value.slice(-suffixLen) : '';
      const midLen = Math.max(3, value.length - prefixLen - suffixLen);
      return `${prefix}${'*'.repeat(midLen)}${suffix}`;
    }

    case 'IP_ADDRESS': {
      if (value.includes('.')) {
        const octets = value.split('.');
        if (octets.length === 4) {
          return `${octets[0]}.${octets[1]}.*.*`;
        }
      }
      if (value.includes(':')) {
        const parts = value.split(':').filter(Boolean);
        return `${parts.slice(0, 2).join(':')}:****`;
      }
      return '[MASKED_IP]';
    }

    case 'PERSON_NAME': {
      return value
        .split(/\s+/)
        .map((part) =>
          part.length <= 1 ? '*' : `${part[0]}${'*'.repeat(Math.min(4, part.length - 1))}`
        )
        .join(' ');
    }

    case 'DATE_OF_BIRTH': {
      const yearMatch = value.match(/(19|20)\d{2}/);
      return yearMatch ? `XX/XX/${yearMatch[0]}` : 'XX/XX/XXXX';
    }

    case 'BANK_ACCOUNT':
    case 'PASSPORT':
    case 'EMPLOYEE_ID': {
      if (value.length <= 4) return '*'.repeat(value.length);
      return `${'*'.repeat(value.length - 4)}${value.slice(-4)}`;
    }

    case 'IFSC': {
      return value.length >= 6
        ? `${value.slice(0, 4)}0*****${value.slice(-1)}`
        : '***********';
    }

    case 'ADDRESS': {
      const trimmed = value.trim();
      const tail = trimmed.slice(-6);
      return `[MASKED_ADDRESS ...${tail}]`;
    }
  }
}

export interface RedactOptions {
  mode: RedactionMode;
  customFullMaskLabel?: string;
  partialMaskPrefs?: PartialMaskPreferences;
  pseudonymizer?: SessionPseudonymizer;
}

export function computeReplacement(
  detection: Detection,
  options: RedactOptions,
  pseudonymizer: SessionPseudonymizer
): string {
  switch (options.mode) {
    case 'full': {
      const label = options.customFullMaskLabel?.trim();
      return label && label.length > 0 ? label : '[REDACTED]';
    }
    case 'partial':
      return applyPartialMask(
        detection.category,
        detection.value,
        options.partialMaskPrefs ?? DEFAULT_PARTIAL_MASK_PREFS
      );
    case 'pseudonym':
      return pseudonymizer.getPlaceholder(detection.category, detection.value);
  }
}

/**
 * Applies redactions to `text` for all active (selected && !excluded) detections.
 * Handles replacements of arbitrary lengths while maintaining exact span mappings
 * in both original and sanitized coordinates.
 */
export function redactText(
  text: string,
  detections: Detection[],
  options: RedactOptions
): RedactionResult {
  const pseudonymizer = options.pseudonymizer ?? new SessionPseudonymizer();
  if (!options.pseudonymizer) {
    pseudonymizer.clear();
  }

  const active = detections
    .filter((d) => d.selected && !d.excluded && d.start >= 0 && d.end <= text.length && d.end > d.start)
    .sort((a, b) => a.start - b.start);

  if (active.length === 0) {
    return {
      sanitizedText: text,
      spans: [],
      redactedCount: 0,
      pseudonymCounters: pseudonymizer.getCountersSnapshot(),
      pseudonymMappingCount: pseudonymizer.getMappingCount(),
    };
  }

  const chunks: string[] = [];
  const spans: RedactionSpan[] = [];
  let originalCursor = 0;
  let sanitizedCursor = 0;

  for (const det of active) {
    // Guard against any residual overlap
    if (det.start < originalCursor) {
      continue;
    }

    const unchanged = text.slice(originalCursor, det.start);
    chunks.push(unchanged);
    sanitizedCursor += unchanged.length;

    const replacement = computeReplacement(det, options, pseudonymizer);
    const sanitizedStart = sanitizedCursor;
    const sanitizedEnd = sanitizedStart + replacement.length;

    chunks.push(replacement);
    sanitizedCursor = sanitizedEnd;
    originalCursor = det.end;

    spans.push({
      detectionId: det.id,
      category: det.category,
      originalStart: det.start,
      originalEnd: det.end,
      sanitizedStart,
      sanitizedEnd,
      replacement,
      mode: options.mode,
    });
  }

  chunks.push(text.slice(originalCursor));

  return {
    sanitizedText: chunks.join(''),
    spans,
    redactedCount: spans.length,
    pseudonymCounters: pseudonymizer.getCountersSnapshot(),
    pseudonymMappingCount: pseudonymizer.getMappingCount(),
  };
}
