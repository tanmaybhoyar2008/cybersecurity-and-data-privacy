import { describe, expect, it } from 'vitest';
import {
  computeConfigHash,
  computeContentHash,
  DEFAULT_RULE_CONFIG,
  detectPII,
} from '../engine/detector';
import { redactText } from '../engine/redactor';
import { verifySanitizedOutput } from '../security/verifier';

describe('Privacy Verification Engine & Export Blocking', () => {
  it('returns VERIFIED and unlocks export when all detections are cleanly redacted', () => {
    const text = 'Email: rahul@example.com Phone: 9876543210';
    const scan = detectPII(text, DEFAULT_RULE_CONFIG);
    const redacted = redactText(text, scan.detections, { mode: 'full' });

    const report = verifySanitizedOutput({
      originalText: text,
      sanitizedText: redacted.sanitizedText,
      scanResult: scan,
      redactionResult: redacted,
      detections: scan.detections,
      currentInputHash: computeContentHash(text),
      currentConfigHash: computeConfigHash(DEFAULT_RULE_CONFIG),
      ruleConfig: DEFAULT_RULE_CONFIG,
      isScanning: false,
      processingErrors: [],
    });

    expect(report.state).toBe('VERIFIED');
    expect(report.canExport).toBe(true);
    expect(report.remainingCount).toBe(0);
  });

  it('blocks export with REVIEW_REQUIRED when remaining PII is detected or selected item unresolved', () => {
    const text = 'Email: rahul@example.com Phone: 9876543210';
    const scan = detectPII(text, DEFAULT_RULE_CONFIG);
    // Simulate incomplete sanitization where phone was left unredacted in output
    const partialRedaction = {
      sanitizedText: 'Email: [REDACTED] Phone: 9876543210',
      spans: [
        {
          detectionId: scan.detections[0].id,
          category: scan.detections[0].category,
          originalStart: scan.detections[0].start,
          originalEnd: scan.detections[0].end,
          sanitizedStart: 7,
          sanitizedEnd: 17,
          replacement: '[REDACTED]',
          mode: 'full' as const,
        },
      ],
      redactedCount: 1,
      pseudonymCounters: {} as never,
      pseudonymMappingCount: 0,
    };

    const report = verifySanitizedOutput({
      originalText: text,
      sanitizedText: partialRedaction.sanitizedText,
      scanResult: scan,
      redactionResult: partialRedaction,
      detections: scan.detections,
      currentInputHash: computeContentHash(text),
      currentConfigHash: computeConfigHash(DEFAULT_RULE_CONFIG),
      ruleConfig: DEFAULT_RULE_CONFIG,
      isScanning: false,
      processingErrors: [],
    });

    expect(report.state).toBe('REVIEW_REQUIRED');
    expect(report.canExport).toBe(false);
    expect(report.unresolvedSelectedCount).toBe(1);
    expect(report.remainingCount).toBe(1);
  });

  it('blocks export with VERIFICATION_FAILED when results are stale or CSV integrity fails', () => {
    const text = 'Email: rahul@example.com';
    const scan = detectPII(text, DEFAULT_RULE_CONFIG);
    const redacted = redactText(text, scan.detections, { mode: 'full' });

    const staleReport = verifySanitizedOutput({
      originalText: `${text} edited`,
      sanitizedText: redacted.sanitizedText,
      scanResult: scan,
      redactionResult: redacted,
      detections: scan.detections,
      currentInputHash: computeContentHash(`${text} edited`),
      currentConfigHash: computeConfigHash(DEFAULT_RULE_CONFIG),
      ruleConfig: DEFAULT_RULE_CONFIG,
      isScanning: false,
      processingErrors: [],
    });

    expect(staleReport.state).toBe('VERIFICATION_FAILED');
    expect(staleReport.canExport).toBe(false);

    const csvFailedReport = verifySanitizedOutput({
      originalText: text,
      sanitizedText: redacted.sanitizedText,
      scanResult: scan,
      redactionResult: redacted,
      detections: scan.detections,
      currentInputHash: computeContentHash(text),
      currentConfigHash: computeConfigHash(DEFAULT_RULE_CONFIG),
      ruleConfig: DEFAULT_RULE_CONFIG,
      isScanning: false,
      processingErrors: [],
      csvMeta: {
        headers: ['a', 'b'],
        rows: [['1', '2']],
        delimiter: ',',
        newline: '\n',
        hasHeader: true,
        originalRowCount: 1,
        originalColCount: 2,
        malformedRows: [],
      },
      sanitizedCsvMeta: {
        rowCount: 0,
        colCount: 2,
        structureValid: false,
      },
    });

    expect(csvFailedReport.state).toBe('VERIFICATION_FAILED');
    expect(csvFailedReport.canExport).toBe(false);
  });
});
