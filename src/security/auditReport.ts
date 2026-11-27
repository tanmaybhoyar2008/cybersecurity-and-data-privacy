import { ALL_CATEGORIES, CATEGORY_METADATA } from '../engine/classifier';
import {
  AuditReportData,
  Detection,
  PIICategory,
  RedactionMode,
  RedactionResult,
  ScanMetrics,
  UploadedFileMeta,
  VerificationReport,
} from '../types';

export interface BuildAuditInput {
  fileMeta: UploadedFileMeta | null;
  detections: Detection[];
  redactionResult: RedactionResult | null;
  scanMetrics: ScanMetrics | null;
  mode: RedactionMode;
  verification: VerificationReport;
  csvFormulaCellsNeutralized: number;
  processingErrors: string[];
}

/**
 * Generates a privacy-safe audit report containing counts and verification metadata ONLY.
 * Never includes original PII values, document text, or pseudonymization mappings.
 */
export function buildAuditReport(input: BuildAuditInput): AuditReportData {
  const countsByCategory = {} as Record<PIICategory, number>;
  ALL_CATEGORIES.forEach((cat) => {
    countsByCategory[cat] = 0;
  });

  const uniqueKeys = new Set<string>();
  let excludedCount = 0;

  for (const det of input.detections) {
    countsByCategory[det.category] = (countsByCategory[det.category] ?? 0) + 1;
    uniqueKeys.add(`${det.category}:${det.normalizedValue}`);
    if (det.excluded || !det.selected) {
      excludedCount += 1;
    }
  }

  const fileIntegrityResult = input.fileMeta?.csvData
    ? input.verification.csvIntegrityPassed
      ? `PASSED (${input.fileMeta.csvData.originalRowCount} rows x ${input.fileMeta.csvData.originalColCount} cols preserved)`
      : 'FAILED (CSV dimensions mismatch)'
    : 'PASSED (Plain text buffer)';

  return {
    reportId: `PG-AUDIT-${Date.now().toString(36).toUpperCase()}`,
    generatedAt: new Date().toISOString(),
    documentFilename: input.fileMeta?.fileName ?? 'pasted-document.txt',
    fileType: input.fileMeta?.fileType ?? 'raw-text',
    totalDetectedEntities: input.detections.length,
    uniqueDetectedValuesCount: uniqueKeys.size,
    countsByCategory,
    redactionsApplied: input.redactionResult?.redactedCount ?? 0,
    excludedCount,
    selectedRedactionMode: input.mode,
    verificationStatus: input.verification.state,
    remainingDetectablePiiCount: input.verification.remainingCount,
    rejectedCardCandidatesCount: input.scanMetrics?.rejectedCardCandidatesCount ?? 0,
    csvFormulaCellsNeutralized: input.csvFormulaCellsNeutralized,
    processingErrors: [...input.processingErrors],
    fileIntegrityResult,
    disclaimer:
      'This audit report contains aggregate counts and verification metadata only. No original document contents, raw PII values, or pseudonymization mappings are included. A verified rescan confirms only that enabled rules detected no additional matching patterns.',
  };
}

function escapePdfText(text: string): string {
  return text
    .replace(/[^\x20-\x7E]/g, '?')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

/**
 * Generates a self-contained PDF 1.4 binary Blob locally without external scripts or servers.
 */
export function generateAuditPdfBlob(report: AuditReportData): Blob {
  const lines: string[] = [
    'PRIVACYGUARD - CLIENT-SIDE PRIVACY AUDIT REPORT',
    '================================================',
    `Report ID:            ${report.reportId}`,
    `Generated At:         ${report.generatedAt}`,
    `Document Filename:    ${report.documentFilename}`,
    `Document Type:        ${report.fileType.toUpperCase()}`,
    `Verification Status:  ${report.verificationStatus}`,
    `Redaction Mode:       ${report.selectedRedactionMode.toUpperCase()}`,
    `File Integrity:       ${report.fileIntegrityResult}`,
    '',
    'SUMMARY METRICS (ZERO RAW PII INCLUDED)',
    '---------------------------------------',
    `Total Detected Entities:       ${report.totalDetectedEntities}`,
    `Unique PII Values:             ${report.uniqueDetectedValuesCount}`,
    `Redactions Applied:            ${report.redactionsApplied}`,
    `Excluded / Unselected Items:   ${report.excludedCount}`,
    `Remaining Detectable PII:      ${report.remainingDetectablePiiCount}`,
    `Rejected Card Candidates:      ${report.rejectedCardCandidatesCount}`,
    `CSV Formula Cells Neutralized: ${report.csvFormulaCellsNeutralized}`,
    '',
    'DETECTION COUNTS BY CATEGORY',
    '----------------------------',
  ];

  ALL_CATEGORIES.forEach((cat) => {
    const count = report.countsByCategory[cat] ?? 0;
    if (count > 0) {
      const label = CATEGORY_METADATA[cat].label.padEnd(30, ' ');
      lines.push(`${label} ${count}`);
    }
  });

  if (report.totalDetectedEntities === 0) {
    lines.push('No PII entities detected.');
  }

  if (report.processingErrors.length > 0) {
    lines.push('', 'PROCESSING ERRORS', '-----------------');
    report.processingErrors.forEach((err) => lines.push(`- ${err}`));
  }

  lines.push(
    '',
    'NOTICE & LIMITATIONS',
    '--------------------',
    'All inspection and sanitization occurred locally inside the browser.',
    'A verified rescan confirms enabled rules found no remaining matches;',
    'it does not guarantee absolute absence of unstructured PII.'
  );

  // Build PDF content stream using Helvetica / Courier built-in Type1 font
  const streamCommands: string[] = ['BT', '/F1 10 Tf', '48 760 Td', '14 TL'];
  lines.slice(0, 48).forEach((line, idx) => {
    const safe = escapePdfText(line);
    if (idx === 0) {
      streamCommands.push(`(${safe}) Tj`);
    } else {
      streamCommands.push(`T* (${safe}) Tj`);
    }
  });
  streamCommands.push('ET');
  const streamBody = streamCommands.join('\n');

  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${streamBody.length} >>\nstream\n${streamBody}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>\nendobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return new Blob([pdf], { type: 'application/pdf' });
}
