import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { OriginalHighlightPanel } from '../components/DetectionHighlightEditor';
import { DEFAULT_RULE_CONFIG, detectPII } from '../engine/detector';
import { redactText } from '../engine/redactor';
import { exportSanitizedDocument } from '../fileProcessing/exportManager';
import { buildAuditReport } from '../security/auditReport';
import {
  ALLOWED_PREFERENCES_STORAGE_KEY,
  SECURITY_POLICY,
  auditBrowserStorage,
} from '../security/securityPolicy';
import { verifySanitizedOutput } from '../security/verifier';
import { sanitizeDisplayLabel } from '../utils/sanitize';

describe('Security & Zero-Leakage Tests', () => {
  it('renders potential XSS payloads safely as text nodes without script execution', () => {
    const xssPayload =
      '<img src=x onerror="window.__xss=1"> rahul@example.com <script>alert(1)</script>';
    const scan = detectPII(xssPayload, DEFAULT_RULE_CONFIG);

    const { container } = render(
      <OriginalHighlightPanel
        text={xssPayload}
        detections={scan.detections}
        selectedDetectionId={null}
        onSelectDetection={() => {}}
      />
    );

    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('img')).toBeNull();
    expect(container.textContent).toContain('<script>alert(1)</script>');
    expect(sanitizeDisplayLabel('<script>Aarav</script>')).toBe(
      'scriptAarav/script'
    );
  });

  it('never exports original unredacted content when verification blocks export', () => {
    const original = 'Secret Email: rahul@example.com';
    const scan = detectPII(original, DEFAULT_RULE_CONFIG);
    const blockedVerification = verifySanitizedOutput({
      originalText: original,
      sanitizedText: original,
      scanResult: scan,
      redactionResult: null,
      detections: scan.detections,
      currentInputHash: scan.inputHash,
      currentConfigHash: scan.configHash,
      ruleConfig: DEFAULT_RULE_CONFIG,
      isScanning: false,
      processingErrors: [],
    });

    expect(blockedVerification.canExport).toBe(false);
    const exportAttempt = exportSanitizedDocument({
      sanitizedText: original,
      originalText: original,
      fileType: 'txt',
      verification: blockedVerification,
    });
    expect(exportAttempt.ok).toBe(false);
  });

  it('excludes raw PII values and original text from generated Audit Reports', () => {
    const original = 'Sensitive PAN ABCDE1234F and email rahul@example.com';
    const scan = detectPII(original, DEFAULT_RULE_CONFIG);
    const redacted = redactText(original, scan.detections, { mode: 'pseudonym' });
    const verification = verifySanitizedOutput({
      originalText: original,
      sanitizedText: redacted.sanitizedText,
      scanResult: scan,
      redactionResult: redacted,
      detections: scan.detections,
      currentInputHash: scan.inputHash,
      currentConfigHash: scan.configHash,
      ruleConfig: DEFAULT_RULE_CONFIG,
      isScanning: false,
      processingErrors: [],
    });

    const report = buildAuditReport({
      fileMeta: null,
      detections: scan.detections,
      redactionResult: redacted,
      scanMetrics: scan.metrics,
      mode: 'pseudonym',
      verification,
      csvFormulaCellsNeutralized: 0,
      processingErrors: [],
    });

    const serialized = JSON.stringify(report);
    expect(serialized).not.toContain('ABCDE1234F');
    expect(serialized).not.toContain('rahul@example.com');
    expect(serialized).not.toContain('EMAIL_01');
  });

  it('enforces strict browser storage policy (zero sensitive keys in localStorage/sessionStorage/cookies)', () => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    window.localStorage.setItem(
      ALLOWED_PREFERENCES_STORAGE_KEY,
      '{"theme":"navy-light"}'
    );

    const audit = auditBrowserStorage();
    expect(audit.hasUnauthorizedKeys).toBe(false);
    expect(audit.sessionStorageKeys).toHaveLength(0);
    expect(audit.cookieCount).toBe(0);
  });

  it('configures strict CSP in index.html and static-only Service Worker caching in public/sw.js', () => {
    const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf-8');
    expect(html).toContain("script-src 'self'");
    expect(html).toContain("connect-src 'self'");
    expect(html).toContain("object-src 'none'");
    expect(html).not.toContain('fonts.googleapis.com');
    expect(html).not.toContain('cdn.');

    const sw = readFileSync(resolve(process.cwd(), 'public/sw.js'), 'utf-8');
    expect(sw).toContain('ALLOWED_STATIC_EXTENSIONS');
    expect(sw).toContain("request.method !== 'GET'");
    expect(sw).toContain('url.origin !== self.location.origin');

    expect(SECURITY_POLICY.zeroServerProcessing).toBe(true);
    expect(SECURITY_POLICY.zeroExternalTransmission).toBe(true);
  });
});
