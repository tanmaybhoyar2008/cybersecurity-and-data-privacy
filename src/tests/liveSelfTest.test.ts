import { describe, expect, it } from 'vitest';
import { runLiveSelfTests } from '../security/liveSelfTest';

describe('Live Client-Side Engine Diagnostics', () => {
  it('verifies all synthetic engine self-tests pass inside the browser environment', () => {
    window.localStorage.clear();
    window.sessionStorage.clear();

    const report = runLiveSelfTests();
    expect(report.totalCount).toBe(5);
    expect(report.passedCount).toBe(5);
    expect(report.allPassed).toBe(true);
    expect(report.checks.every((c) => c.passed && c.durationMs > 0)).toBe(true);
  });
});
