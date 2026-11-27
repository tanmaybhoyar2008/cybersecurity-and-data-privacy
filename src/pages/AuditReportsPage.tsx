import React from 'react';
import {
  CheckCircle2,
  Download,
  FileCheck2,
  FileJson,
  FileText,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { ALL_CATEGORIES, CATEGORY_METADATA } from '../engine/classifier';
import { VerificationBadge } from '../components/VerificationBadge';
import { AuditReportData, VerificationReport } from '../types';

interface AuditReportsPageProps {
  auditReport: AuditReportData;
  verification: VerificationReport;
  onDownloadJson: () => void;
  onDownloadPdf: () => void;
  onDownloadSanitized: () => void;
}

export const AuditReportsPage: React.FC<AuditReportsPageProps> = ({
  auditReport,
  verification,
  onDownloadJson,
  onDownloadPdf,
  onDownloadSanitized,
}) => {
  return (
    <div className="space-y-6">
      {/* Header Actions */}
      <section className="rounded-2xl bg-gradient-to-br from-[#081533]/90 via-[#0e1d44]/85 to-[#0b273c]/90 border border-cyan-400/30 p-6 shadow-lg flex flex-col lg:flex-row lg:items-center justify-between gap-4 relative overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-cyan-400 via-teal-400 to-emerald-400" />
        <div className="pt-1">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="text-lg font-extrabold pg-text-aurora flex items-center gap-2">
              <FileCheck2 className="w-5 h-5 text-cyan-300" />
              Privacy Audit Report Generator
            </h2>
            <VerificationBadge state={verification.state} compact />
          </div>
          <p className="text-xs text-slate-300 mt-1">
            Audit reports include aggregate metrics and verification outcomes ONLY
            — never raw PII values, source document contents, or pseudonym mapping
            tables.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={onDownloadJson}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-cyan-400/40 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-200 text-xs font-semibold cursor-pointer"
          >
            <FileJson className="w-4 h-4 text-cyan-300" />
            Download Audit JSON
          </button>
          <button
            type="button"
            onClick={onDownloadPdf}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-fuchsia-600 hover:brightness-110 text-white text-xs font-semibold cursor-pointer shadow-sm"
          >
            <FileText className="w-4 h-4 text-cyan-200" />
            Download Audit PDF
          </button>
          <button
            type="button"
            onClick={onDownloadSanitized}
            disabled={!verification.canExport}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold ${
              verification.canExport
                ? 'bg-gradient-to-r from-emerald-500 to-teal-500 hover:brightness-110 text-slate-950 cursor-pointer'
                : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
            }`}
          >
            <Download className="w-4 h-4" />
            Download Sanitized Doc
          </button>
        </div>
      </section>

      {/* Verification Checks Breakdown */}
      <section className="rounded-2xl bg-gradient-to-br from-[#081533]/90 via-[#0e1d44]/85 to-[#141740]/90 border border-indigo-400/25 p-6 shadow-lg space-y-4">
        <h3 className="text-base font-extrabold pg-text-aurora">
          Pre-Export Verification Checks
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {verification.checks.map((chk) => (
            <div
              key={chk.id}
              className={`rounded-xl border p-3.5 text-xs flex items-start gap-2.5 ${
                chk.passed
                  ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-100'
                  : 'bg-amber-500/15 border-amber-400/40 text-amber-100'
              }`}
            >
              {chk.passed ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
              )}
              <div>
                <div className="font-bold">{chk.label}</div>
                <div className="mt-0.5 opacity-90">{chk.detail}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Audit Metadata Preview */}
      <section className="rounded-2xl bg-gradient-to-br from-[#081533]/90 via-[#101c45]/85 to-[#0b233b]/90 border border-cyan-400/25 p-6 shadow-lg space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="text-base font-extrabold pg-text-aurora">
            Audit Report Summary ({auditReport.reportId})
          </h3>
          <span className="text-xs font-mono text-cyan-200">
            {auditReport.generatedAt}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          <div className="rounded-xl bg-slate-950/60 border border-cyan-400/25 p-3">
            <div className="text-cyan-300">Document Filename</div>
            <div className="font-bold text-white mt-0.5 truncate">
              {auditReport.documentFilename}
            </div>
          </div>
          <div className="rounded-xl bg-slate-950/60 border border-indigo-400/25 p-3">
            <div className="text-indigo-300">Selected Redaction Mode</div>
            <div className="font-bold text-white mt-0.5 uppercase">
              {auditReport.selectedRedactionMode}
            </div>
          </div>
          <div className="rounded-xl bg-slate-950/60 border border-emerald-400/25 p-3">
            <div className="text-emerald-300">File Integrity Result</div>
            <div className="font-bold text-white mt-0.5">
              {auditReport.fileIntegrityResult}
            </div>
          </div>
          <div className="rounded-xl bg-slate-950/60 border border-fuchsia-400/25 p-3">
            <div className="text-fuchsia-300">Total Detected / Unique Values</div>
            <div className="font-bold text-white mt-0.5">
              {auditReport.totalDetectedEntities} /{' '}
              {auditReport.uniqueDetectedValuesCount}
            </div>
          </div>
          <div className="rounded-xl bg-slate-950/60 border border-amber-400/25 p-3">
            <div className="text-amber-300">Redactions Applied / Excluded</div>
            <div className="font-bold text-white mt-0.5">
              {auditReport.redactionsApplied} / {auditReport.excludedCount}
            </div>
          </div>
          <div className="rounded-xl bg-slate-950/60 border border-sky-400/25 p-3">
            <div className="text-sky-300">
              Remaining Detectable PII / CSV Neutralized
            </div>
            <div className="font-bold text-white mt-0.5">
              {auditReport.remainingDetectablePiiCount} /{' '}
              {auditReport.csvFormulaCellsNeutralized}
            </div>
          </div>
        </div>

        <div className="pt-2">
          <h4 className="text-xs font-bold text-cyan-200 uppercase tracking-wider mb-2">
            Aggregate Counts by Category
          </h4>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
            {ALL_CATEGORIES.map((cat) => (
              <div
                key={cat}
                className="rounded-lg border border-slate-700/80 bg-slate-950/55 px-3 py-2 text-xs flex items-center justify-between"
              >
                <span className="text-slate-300">
                  {CATEGORY_METADATA[cat].shortLabel}
                </span>
                <span className="font-bold text-cyan-200">
                  {auditReport.countsByCategory[cat] ?? 0}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl bg-slate-950/60 border border-slate-700 p-3.5 text-xs text-slate-300 flex items-start gap-2">
          <ShieldAlert className="w-4 h-4 text-cyan-300 shrink-0 mt-0.5" />
          <span>{auditReport.disclaimer}</span>
        </div>
      </section>
    </div>
  );
};
