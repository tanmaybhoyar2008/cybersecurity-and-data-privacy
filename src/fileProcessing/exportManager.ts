import { generateAuditPdfBlob } from '../security/auditReport';
import { sanitizeOutputFilename } from '../security/fileValidation';
import { AuditReportData, VerificationReport } from '../types';

export interface ExportResult {
  ok: boolean;
  filename?: string;
  error?: string;
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener noreferrer';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1500);
}

export function exportSanitizedDocument(params: {
  sanitizedText: string;
  originalText: string;
  fileType: 'txt' | 'csv';
  originalFilename?: string;
  verification: VerificationReport;
}): ExportResult {
  if (!params.verification.canExport) {
    return {
      ok: false,
      error: `Export blocked (${params.verification.state}): ${params.verification.summaryMessage}`,
    };
  }

  if (!params.sanitizedText && params.originalText) {
    return {
      ok: false,
      error: 'Sanitized output is empty; refusing to export.',
    };
  }

  const filename = sanitizeOutputFilename(
    params.originalFilename,
    params.fileType
  );
  const mimeType =
    params.fileType === 'csv'
      ? 'text/csv;charset=utf-8'
      : 'text/plain;charset=utf-8';

  const blob = new Blob([params.sanitizedText], { type: mimeType });
  triggerBlobDownload(blob, filename);

  return { ok: true, filename };
}

export function exportAuditReportJson(report: AuditReportData): ExportResult {
  const safeName = `${report.reportId.toLowerCase()}.json`;
  const json = JSON.stringify(report, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  triggerBlobDownload(blob, safeName);
  return { ok: true, filename: safeName };
}

export function exportAuditReportPdf(report: AuditReportData): ExportResult {
  const safeName = `${report.reportId.toLowerCase()}.pdf`;
  const blob = generateAuditPdfBlob(report);
  triggerBlobDownload(blob, safeName);
  return { ok: true, filename: safeName };
}
