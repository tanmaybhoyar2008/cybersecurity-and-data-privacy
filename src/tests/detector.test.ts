import { describe, expect, it } from 'vitest';
import { DEFAULT_RULE_CONFIG, detectPII } from '../engine/detector';

describe('PII Detection Engine', () => {
  it('detects valid email addresses including subdomains and mixed case, and rejects malformed ones', () => {
    const text =
      'Reach Rahul.Verma+alerts@Sub.Mail.co.in or ADMIN@EXAMPLE.ORG. Not an email: invalid@@domain or user@localhost';
    const res = detectPII(text, DEFAULT_RULE_CONFIG);
    const emails = res.detections.filter((d) => d.category === 'EMAIL');
    expect(emails.map((e) => e.value)).toEqual([
      'Rahul.Verma+alerts@Sub.Mail.co.in',
      'ADMIN@EXAMPLE.ORG',
    ]);
  });

  it('detects Indian and international phone numbers while avoiding random numeric IDs', () => {
    const text =
      'Call +91 98765 43210, (912) 345-6789, or 9811122334. US support: +1-415-555-0192. Order #10293847561234 is not a phone.';
    const res = detectPII(text, DEFAULT_RULE_CONFIG);
    const phones = res.detections.filter((d) => d.category === 'PHONE');
    expect(phones.length).toBe(4);
    expect(phones.map((p) => p.value)).toContain('+91 98765 43210');
    expect(phones.map((p) => p.value)).toContain('+1-415-555-0192');
  });

  it('validates IPv4 and IPv6 addresses and rejects invalid IP octets or timestamps', () => {
    const text =
      'Hosts: 192.168.1.45, 2001:db8:85a3::8a2e:370:7334, full 2001:0db8:0000:0000:0000:ff00:0042:8329. Invalid: 999.168.1.1 and time 10:46:25.';
    const res = detectPII(text, DEFAULT_RULE_CONFIG);
    const ips = res.detections.filter((d) => d.category === 'IP_ADDRESS');
    expect(ips.map((i) => i.value)).toEqual([
      '192.168.1.45',
      '2001:db8:85a3::8a2e:370:7334',
      '2001:0db8:0000:0000:0000:ff00:0042:8329',
    ]);
  });

  it('detects Indian PAN and Aadhaar-format candidates accurately', () => {
    const text =
      'PAN: ABCDE1234F, invalid PAN: ABC123456F. Aadhaar: 2345 6789 0123 and 3456-7890-1234. Invalid Aadhaar starting with 1: 1234 5678 9012.';
    const res = detectPII(text, DEFAULT_RULE_CONFIG);
    const pans = res.detections.filter((d) => d.category === 'PAN');
    const aadhaars = res.detections.filter((d) => d.category === 'AADHAAR');

    expect(pans.map((p) => p.value)).toEqual(['ABCDE1234F']);
    expect(aadhaars.map((a) => a.value)).toEqual([
      '2345 6789 0123',
      '3456-7890-1234',
    ]);
  });

  it('only classifies Luhn-valid payment cards and counts rejected card candidates safely', () => {
    const text =
      'Valid Visa: 4532-0151-1283-0366 | Invalid Card: 4532-7153-8901-2340';
    const res = detectPII(text, DEFAULT_RULE_CONFIG);
    const cards = res.detections.filter((d) => d.category === 'CREDIT_CARD');

    expect(cards).toHaveLength(1);
    expect(cards[0].value).toBe('4532-0151-1283-0366');
    expect(cards[0].validationStatus).toBe('luhn_valid');
    expect(res.metrics.rejectedCardCandidatesCount).toBe(1);
  });

  it('supports contextual categories and Unicode names without overlapping spans', () => {
    const text =
      'Name: अनन्या शर्मा\nDOB: 14/08/1992\nIFSC: HDFC0001234\nBank A/C: 458901234567\nPassport: Z1234567';
    const res = detectPII(text, DEFAULT_RULE_CONFIG);
    const cats = res.detections.map((d) => d.category);

    expect(cats).toContain('PERSON_NAME');
    expect(cats).toContain('DATE_OF_BIRTH');
    expect(cats).toContain('IFSC');
    expect(cats).toContain('BANK_ACCOUNT');
    expect(cats).toContain('PASSPORT');

    // Verify no overlapping intervals
    for (let i = 1; i < res.detections.length; i += 1) {
      expect(res.detections[i].start).toBeGreaterThanOrEqual(
        res.detections[i - 1].end
      );
    }
  });
});
