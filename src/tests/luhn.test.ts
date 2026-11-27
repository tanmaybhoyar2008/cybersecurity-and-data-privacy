import { describe, expect, it } from 'vitest';
import { luhnCheck } from '../engine/luhn';

describe('Luhn Checksum Validation', () => {
  it('accepts valid 16-digit and 15-digit synthetic test card numbers', () => {
    expect(luhnCheck('4532015112830366')).toBe(true);
    expect(luhnCheck('4532-0151-1283-0366')).toBe(true);
    expect(luhnCheck('4532 0151 1283 0366')).toBe(true);
    expect(luhnCheck('378282246310005')).toBe(true); // 15-digit Amex test pattern
    expect(luhnCheck('4012888888881881')).toBe(true);
  });

  it('rejects invalid Luhn checksums', () => {
    expect(luhnCheck('4532-7153-8901-2340')).toBe(false);
    expect(luhnCheck('4111111111111112')).toBe(false);
    expect(luhnCheck('5500000000000005')).toBe(false);
  });

  it('rejects out-of-range lengths and repeated identical digits', () => {
    expect(luhnCheck('453271538901')).toBe(false); // 12 digits
    expect(luhnCheck('12345678901234567890')).toBe(false); // 20 digits
    expect(luhnCheck('0000000000000000')).toBe(false);
    expect(luhnCheck('5555555555555555')).toBe(false);
    expect(luhnCheck('')).toBe(false);
  });
});
