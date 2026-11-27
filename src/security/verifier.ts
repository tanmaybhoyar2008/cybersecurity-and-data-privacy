import { detectPII } from '../engine/detector';
import {
  CsvDocumentData,
  Detection,
  DetectionRuleConfig,
  RedactionResult,
  ScanResult,
  VerificationCheckItem,
  VerificationReport,
  VerificationState,
} from '../types';

export interface VerifyInput {
  originalText: string;
  sanitizedText: string;
  scanResult: ScanResult | null;
  redactionResult: RedactionResult | null;
  detections: Detection[];
  currentInputHash: string;
  currentConfigHash: string;
  ruleConfig: DetectionRuleConfig;
  isScanning: boolean;
  processingErrors: string[];
  csvMeta?: CsvDocumentData;
  sanitizedCsvMeta?: {
    rowCount: number;
    colCount: number;
    structureValid: boolean;
    error?: string;
  };
}

export function verifySanitizedOutput(input: VerifyInput): VerificationReport {
  const checkedAt = new Date().toISOString();
  const checks: VerificationCheckItem[] = [];

  if (input.isScanning) {
    return {
      state: 'PROCESSING',
      checkedAt,
      canExport: false,
      remainingDetections: [],
      remainingCount: 0,
      unresolvedSelectedCount: 0,
      csvIntegrityPassed: true,
      checks: [
        {
          id: 'scan-in-progress',
          label: 'Detection Scan In Progress',
          passed: false,
          severity: 'info',
          detail: 'Waiting for Web Worker detection pass to finish.',
        },
      ],
      summaryMessage: 'Scan is currently running. Export is paused until verification completes.',
    };
  }

  if (!input.originalText.trim() || !input.scanResult) {
    return {
      state: 'NOT_SCANNED',
      checkedAt,
      canExport: false,
      remainingDetections: [],
      remainingCount: 0,
      unresolvedSelectedCount: 0,
      csvIntegrityPassed: true,
      checks: [
        {
          id: 'not-scanned',
          label: 'Initial PII Scan Required',
          passed: false,
          severity: 'info',
          detail: 'Run a scan on your text or uploaded file before exporting.',
        },
      ],
      summaryMessage: 'Document has not been scanned yet.',
    };
  }

  // 1. Check processing / scan errors
  const hasErrors =
    Boolean(input.scanResult.error) || input.processingErrors.length > 0;
  checks.push({
    id: 'processing-errors',
    label: 'Zero Processing Errors',
    passed: !hasErrors,
    severity: 'critical',
    detail: hasErrors
      ? `Errors reported: ${[input.scanResult.error, ...input.processingErrors].filter(Boolean).join('; ')}`
      : 'All enabled detection and redaction steps completed without runtime errors.',
  });

  // 2. Check staleness (source text or rule config changed after scan)
  const isStaleInput = input.scanResult.inputHash !== input.currentInputHash;
  const isStaleConfig = input.scanResult.configHash !== input.currentConfigHash;
  const isStale = isStaleInput || isStaleConfig;
  const staleReason = isStaleInput
    ? 'Source document changed after the latest scan.'
    : isStaleConfig
    ? 'Detection rules changed after the latest scan.'
    : undefined;

  checks.push({
    id: 'freshness',
    label: 'Scan & Configuration Currency',
    passed: !isStale,
    severity: 'critical',
    detail: isStale
      ? `${staleReason} Please rescan before exporting.`
      : 'Sanitized output reflects the latest source input and rule configuration.',
  });

  // 3. Check unresolved selected detections (selected && !excluded must have corresponding span)
  const selectedActive = input.detections.filter((d) => d.selected && !d.excluded);
  const redactedIds = new Set(
    (input.redactionResult?.spans ?? []).map((s) => s.detectionId)
  );
  const unresolvedSelected = selectedActive.filter((d) => !redactedIds.has(d.id));
  const unresolvedSelectedCount = unresolvedSelected.length;

  checks.push({
    id: 'selected-processed',
    label: 'All Selected Detections Redacted',
    passed: unresolvedSelectedCount === 0,
    severity: 'critical',
    detail:
      unresolvedSelectedCount === 0
        ? `All ${selectedActive.length} selected detection(s) were processed.`
        : `${unresolvedSelectedCount} selected detection(s) have not been applied to the sanitized output.`,
  });

  // 4. Re-scan sanitized output for any remaining enabled PII patterns
  const rescan = detectPII(input.sanitizedText, input.ruleConfig);
  // Note: If the user intentionally excluded specific detections, they may intentionally remain.
  const excludedNormalized = new Set(
    input.detections
      .filter((d) => d.excluded || !d.selected)
      .map((d) => `${d.category}:${d.normalizedValue}`)
  );

  const unexpectedRemaining = rescan.detections.filter(
    (d) => !excludedNormalized.has(`${d.category}:${d.normalizedValue}`)
  );
  const intentionallyRetained = rescan.detections.filter((d) =>
    excludedNormalized.has(`${d.category}:${d.normalizedValue}`)
  );

  checks.push({
    id: 'rescan-clean',
    label: 'Sanitized Output Re-Scan',
    passed: unexpectedRemaining.length === 0,
    severity: unexpectedRemaining.length > 0 ? 'critical' : 'info',
    detail:
      unexpectedRemaining.length === 0
        ? intentionallyRetained.length > 0
          ? `No unexpected PII patterns detected (${intentionallyRetained.length} user-excluded item(s) retained).`
          : 'No additional matching PII patterns were found by enabled rules on re-scan.'
        : `Re-scan detected ${unexpectedRemaining.length} remaining matching PII pattern(s) in the sanitized output.`,
  });

  // 5. Verify CSV structural integrity if CSV
  let csvIntegrityPassed = true;
  if (input.csvMeta && input.sanitizedCsvMeta) {
    csvIntegrityPassed =
      input.sanitizedCsvMeta.structureValid &&
      input.sanitizedCsvMeta.rowCount === input.csvMeta.originalRowCount &&
      input.sanitizedCsvMeta.colCount === input.csvMeta.originalColCount;

    checks.push({
      id: 'csv-integrity',
      label: 'CSV Structural Integrity',
      passed: csvIntegrityPassed,
      severity: 'critical',
      detail: csvIntegrityPassed
        ? `Preserved ${input.csvMeta.originalRowCount} data row(s) and ${input.csvMeta.originalColCount} column(s).`
        : input.sanitizedCsvMeta.error ||
          `CSV dimensions drifted (expected ${input.csvMeta.originalRowCount}x${input.csvMeta.originalColCount}, got ${input.sanitizedCsvMeta.rowCount}x${input.sanitizedCsvMeta.colCount}).`,
    });
  }

  // Determine overall VerificationState & export eligibility
  let state: VerificationState;
  let canExport = false;
  let summaryMessage = '';

  if (hasErrors || !csvIntegrityPassed || isStale) {
    state = 'VERIFICATION_FAILED';
    canExport = false;
    summaryMessage =
      staleReason ||
      (!csvIntegrityPassed
        ? 'CSV structure integrity verification failed. Export blocked.'
        : 'Verification failed due to processing errors. Export blocked.');
  } else if (unresolvedSelectedCount > 0 || unexpectedRemaining.length > 0) {
    state = 'REVIEW_REQUIRED';
    canExport = false;
    summaryMessage =
      unresolvedSelectedCount > 0
        ? `${unresolvedSelectedCount} selected detection(s) remain unredacted. Apply redaction before export.`
        : `${unexpectedRemaining.length} remaining PII pattern(s) found during output re-scan. Review and run another sanitization pass.`;
  } else if (intentionallyRetained.length > 0) {
    state = 'VERIFIED_WITH_WARNINGS';
    canExport = true;
    summaryMessage = `Verified with warnings: ${intentionallyRetained.length} excluded/unselected detection(s) remain intentionally in output. Enabled rules found no unexpected patterns.`;
  } else {
    state = 'VERIFIED';
    canExport = true;
    summaryMessage =
      'Verified: Enabled detection rules found no remaining matching patterns in the sanitized output. Note: Automated verification cannot guarantee 100% absence of unstructured PII.';
  }

  return {
    state,
    checkedAt,
    canExport,
    remainingDetections: rescan.detections,
    remainingCount: rescan.detections.length,
    unresolvedSelectedCount,
    staleReason,
    csvIntegrityPassed,
    checks,
    summaryMessage,
  };
}
