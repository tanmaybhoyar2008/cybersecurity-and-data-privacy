import { describe, expect, it } from 'vitest';
import { DEFAULT_RULE_CONFIG, detectPII } from '../engine/detector';
import { SessionPseudonymizer } from '../engine/pseudonymizer';
import { redactText } from '../engine/redactor';

describe('Redaction Engine (Full, Partial, Pseudonymization)', () => {
  const sampleText =
    'Contact rahul@example.com or +91 98765 43210. PAN: ABCDE1234F. Card: 4532-0151-1283-0366. Repeat: RAHUL@EXAMPLE.COM and 9876543210.';

  it('applies Full Masking with default and custom labels', () => {
    const scan = detectPII(sampleText, DEFAULT_RULE_CONFIG);
    const fullDefault = redactText(sampleText, scan.detections, { mode: 'full' });
    expect(fullDefault.sanitizedText).not.toContain('rahul@example.com');
    expect(fullDefault.sanitizedText).not.toContain('ABCDE1234F');
    expect(fullDefault.sanitizedText).toContain('[REDACTED]');

    const fullCustom = redactText(sampleText, scan.detections, {
      mode: 'full',
      customFullMaskLabel: '***HIDDEN***',
    });
    expect(fullCustom.sanitizedText).toContain('***HIDDEN***');
    expect(fullCustom.redactedCount).toBe(scan.detections.length);
  });

  it('applies Partial Masking while keeping configured trailing/domain context', () => {
    const text =
      'Email: rahul@gmail.com | Phone: 9876543210 | Card: 4532-0151-1283-0366 | PAN: ABCDE1234F';
    const scan = detectPII(text, DEFAULT_RULE_CONFIG);
    const partial = redactText(text, scan.detections, { mode: 'partial' });

    expect(partial.sanitizedText).toContain('r***@gmail.com');
    expect(partial.sanitizedText).toContain('XXXXXX3210');
    expect(partial.sanitizedText).toContain('XXXX-XXXX-XXXX-0366');
    expect(partial.sanitizedText).toContain('AB******4F');
  });

  it('applies Consistent Pseudonymization across repeated normalized values and clears mappings properly', () => {
    const scan = detectPII(sampleText, DEFAULT_RULE_CONFIG);
    const pseudo = new SessionPseudonymizer();
    const res = redactText(sampleText, scan.detections, {
      mode: 'pseudonym',
      pseudonymizer: pseudo,
    });

    // Both rahul@example.com and RAHUL@EXAMPLE.COM map to EMAIL_01
    const emailMatches = res.sanitizedText.match(/EMAIL_01/g) || [];
    expect(emailMatches).toHaveLength(2);
    expect(res.sanitizedText).not.toContain('EMAIL_02');

    // Both +91 98765 43210 and 9876543210 normalize to same Indian mobile -> PHONE_01
    const phoneMatches = res.sanitizedText.match(/PHONE_01/g) || [];
    expect(phoneMatches).toHaveLength(2);
    expect(res.sanitizedText).toContain('PAN_01');
    expect(res.sanitizedText).toContain('CARD_01');

    pseudo.clear();
    expect(pseudo.getMappingCount()).toBe(0);
  });

  it('handles Unicode text, varying replacement lengths, and empty input safely', () => {
    const emptyScan = detectPII('', DEFAULT_RULE_CONFIG);
    const emptyRes = redactText('', emptyScan.detections, { mode: 'full' });
    expect(emptyRes.sanitizedText).toBe('');
    expect(emptyRes.redactedCount).toBe(0);

    const unicodeText = 'नमस्ते rahul@example.com — धन्यवाद 9876543210!';
    const scan = detectPII(unicodeText, DEFAULT_RULE_CONFIG);
    const res = redactText(unicodeText, scan.detections, { mode: 'full' });
    expect(res.sanitizedText).toBe('नमस्ते [REDACTED] — धन्यवाद [REDACTED]!');
  });
});
