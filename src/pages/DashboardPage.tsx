import React, { useMemo } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardPaste,
  EyeOff,
  FileCheck2,
  FileSpreadsheet,
  Fingerprint,
  Lock,
  ScanSearch,
  Shield,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import { ALL_CATEGORIES, CATEGORY_METADATA } from '../engine/classifier';
import { AnimatedShieldHero } from '../components/AnimatedShieldHero';
import { VerificationBadge } from '../components/VerificationBadge';
import { runLiveSelfTests } from '../security/liveSelfTest';
import {
  Detection,
  NavigationTab,
  RedactionMode,
  RedactionResult,
  UploadedFileMeta,
  UserSessionProfile,
  VerificationReport,
} from '../types';
import { SYNTHETIC_SAMPLES, SyntheticSample } from '../utils/sampleData';

interface DashboardPageProps {
  userSession: UserSessionProfile;
  originalText: string;
  fileMeta: UploadedFileMeta | null;
  detections: Detection[];
  uniquePiiCount: number;
  redactionResult: RedactionResult | null;
  redactionMode: RedactionMode;
  verification: VerificationReport;
  onNavigate: (tab: NavigationTab) => void;
  onLoadSample: (sample: SyntheticSample) => Promise<void>;
}

const SAMPLE_ACCENTS = [
  'from-blue-500 via-cyan-400 to-teal-400',
  'from-emerald-500 via-teal-400 to-cyan-400',
  'from-violet-500 via-fuchsia-400 to-pink-400',
  'from-amber-400 via-orange-400 to-rose-400',
];

export const DashboardPage: React.FC<DashboardPageProps> = ({
  userSession,
  originalText,
  fileMeta,
  detections,
  uniquePiiCount,
  redactionResult,
  redactionMode,
  verification,
  onNavigate,
  onLoadSample,
}) => {
  const activeDetectionsCount = detections.filter(
    (d) => d.selected && !d.excluded
  ).length;
  const redactionsCount = redactionResult?.redactedCount ?? 0;

  const categoryCounts = ALL_CATEGORIES.map((cat) => ({
    meta: CATEGORY_METADATA[cat],
    count: detections.filter((d) => d.category === cat).length,
  })).filter((c) => c.count > 0);

  const hasActiveDocument = originalText.trim().length > 0;
  const selfTests = useMemo(() => runLiveSelfTests(), []);

  return (
    <div className="space-y-6">
      {/* Vibrant Animated Hero Banner */}
      <section className="rounded-2xl pg-gradient-animated bg-gradient-to-r from-[#07132b] via-[#182c68] to-[#0a4c70] border border-cyan-400/30 text-white p-6 sm:p-8 shadow-2xl shadow-cyan-950/35 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 w-64 h-64 rounded-full bg-cyan-400/25 blur-2xl pg-breathe"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-32 -bottom-16 w-56 h-56 rounded-full bg-fuchsia-500/20 blur-2xl pg-float"
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-slate-950/50 border border-cyan-300/40 text-cyan-100 text-xs font-semibold backdrop-blur-sm">
              <span className="w-2 h-2 rounded-full bg-emerald-400 pg-animate-pulse" />
              <Lock className="w-3.5 h-3.5 text-cyan-300" />
              <span>Welcome back,</span>
              <span className="text-amber-200 font-bold">
                {userSession.displayName}
              </span>
              <span className="text-cyan-200 font-mono">
                ({userSession.maskedPhone})
              </span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              <span className="text-white">Your Data. </span>
              <span className="pg-text-aurora">Your Privacy. Your Control.</span>
            </h2>

            <p className="text-sm text-sky-100/90 leading-relaxed">
              Every regex scan,{' '}
              <span className="text-amber-200 font-semibold">Luhn card check</span>,{' '}
              <span className="text-emerald-200 font-semibold">redaction pass</span>,
              and{' '}
              <span className="text-fuchsia-200 font-semibold">audit report</span>{' '}
              runs exclusively inside your browser memory.
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('scanner')}
                className="relative overflow-hidden inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 via-sky-400 to-emerald-400 hover:brightness-110 text-slate-950 font-bold text-xs sm:text-sm transition hover:-translate-y-0.5 cursor-pointer shadow-lg shadow-cyan-950/40"
              >
                <ScanSearch className="w-4 h-4" />
                Start New Scan
              </button>
              <button
                type="button"
                onClick={() => onNavigate('scanner')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-cyan-300/30 text-white font-semibold text-xs sm:text-sm transition hover:-translate-y-0.5 cursor-pointer backdrop-blur-sm"
              >
                <Upload className="w-4 h-4 text-cyan-300" />
                Upload Document
              </button>
              <button
                type="button"
                onClick={() => onNavigate('scanner')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-fuchsia-300/30 text-white font-semibold text-xs sm:text-sm transition hover:-translate-y-0.5 cursor-pointer backdrop-blur-sm"
              >
                <ClipboardPaste className="w-4 h-4 text-pink-300" />
                Paste Text
              </button>
            </div>
          </div>

          <div className="hidden sm:flex shrink-0 justify-center">
            <AnimatedShieldHero compact />
          </div>
        </div>
      </section>

      {/* Dark Colorful Glass KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-gradient-to-br from-[#081533]/90 via-[#0d1f47]/85 to-[#0b2b52]/90 border border-cyan-400/30 p-5 shadow-lg hover:border-cyan-300/60 hover:-translate-y-0.5 transition relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-blue-500 via-cyan-400 to-sky-300" />
          <div className="flex items-center justify-between">
            <div className="text-xs font-bold text-cyan-300 uppercase tracking-wider">
              Total Detections
            </div>
            <div className="p-2 rounded-xl bg-cyan-500/20 text-cyan-300">
              <ScanSearch className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-extrabold pg-text-aurora">
              {detections.length}
            </span>
            <span className="text-xs font-semibold text-cyan-200 bg-cyan-500/20 border border-cyan-400/40 px-2.5 py-0.5 rounded-full">
              {activeDetectionsCount} active
            </span>
          </div>
          <p className="text-xs text-slate-300 mt-1">
            Entities identified in current session
          </p>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-[#131036]/90 via-[#1d144a]/85 to-[#291247]/90 border border-fuchsia-400/30 p-5 shadow-lg hover:border-fuchsia-300/60 hover:-translate-y-0.5 transition relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-indigo-500 via-fuchsia-400 to-pink-400" />
          <div className="flex items-center justify-between">
            <div className="text-xs font-bold text-fuchsia-300 uppercase tracking-wider">
              Unique PII Values
            </div>
            <div className="p-2 rounded-xl bg-fuchsia-500/20 text-fuchsia-300">
              <Fingerprint className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-extrabold bg-gradient-to-r from-indigo-300 via-fuchsia-300 to-pink-300 bg-clip-text text-transparent">
              {uniquePiiCount}
            </span>
            <span className="text-xs font-semibold text-fuchsia-200 bg-fuchsia-500/20 border border-fuchsia-400/40 px-2.5 py-0.5 rounded-full">
              Deduplicated
            </span>
          </div>
          <p className="text-xs text-slate-300 mt-1">
            Distinct normalized identifiers found
          </p>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-[#071d24]/90 via-[#0b2a2f]/85 to-[#0b333a]/90 border border-emerald-400/30 p-5 shadow-lg hover:border-emerald-300/60 hover:-translate-y-0.5 transition relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-400" />
          <div className="flex items-center justify-between">
            <div className="text-xs font-bold text-emerald-300 uppercase tracking-wider">
              Redactions Performed
            </div>
            <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-300">
              <EyeOff className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-extrabold bg-gradient-to-r from-emerald-300 to-cyan-300 bg-clip-text text-transparent">
              {redactionsCount}
            </span>
            <span className="text-xs font-semibold text-emerald-200 bg-emerald-500/20 border border-emerald-400/40 px-2.5 py-0.5 rounded-full capitalize">
              {redactionMode} mode
            </span>
          </div>
          <p className="text-xs text-slate-300 mt-1">
            Replacements applied to sanitized output
          </p>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-[#1f1612]/90 via-[#291a16]/85 to-[#162133]/90 border border-amber-400/30 p-5 shadow-lg hover:border-amber-300/60 hover:-translate-y-0.5 transition relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-400 via-orange-400 to-emerald-400" />
          <div className="flex items-center justify-between">
            <div className="text-xs font-bold text-amber-300 uppercase tracking-wider">
              Privacy &amp; Verification Status
            </div>
            <div className="p-2 rounded-xl bg-amber-500/20 text-amber-300">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2.5">
            <VerificationBadge state={verification.state} />
          </div>
          <p className="text-xs text-slate-300 mt-2 truncate">
            {verification.canExport
              ? 'Sanitized export unlocked'
              : 'Export locked until verified'}
          </p>
        </div>
      </section>

      {/* Active Work + Detection Breakdown */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl bg-gradient-to-br from-[#081533]/90 via-[#0f1c42]/85 to-[#141740]/90 border border-cyan-400/25 p-6 shadow-lg space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold pg-text-aurora flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-cyan-300" />
              Active Workspace Summary
            </h3>
            {hasActiveDocument && (
              <button
                type="button"
                onClick={() => onNavigate('studio')}
                className="inline-flex items-center gap-1 text-xs font-bold text-cyan-300 hover:text-cyan-200 cursor-pointer"
              >
                Open Redaction Studio
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {hasActiveDocument ? (
            <div className="space-y-4">
              <div className="rounded-xl bg-slate-950/60 border border-indigo-400/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-xs text-cyan-300 font-semibold">
                    Current Document
                  </div>
                  <div className="text-sm font-bold text-white mt-0.5">
                    {fileMeta?.fileName ?? 'Pasted Plain Text Buffer'}
                  </div>
                  <div className="text-xs text-slate-300 mt-0.5">
                    {originalText.length.toLocaleString()} characters
                    {fileMeta?.csvData
                      ? ` • ${fileMeta.csvData.originalRowCount} rows × ${fileMeta.csvData.originalColCount} columns`
                      : ''}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('studio')}
                    className="px-3 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:brightness-110 text-white text-xs font-semibold cursor-pointer shadow-sm"
                  >
                    Compare &amp; Redact
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('reports')}
                    className="px-3 py-2 rounded-xl border border-indigo-400/40 bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-200 text-xs font-semibold cursor-pointer"
                  >
                    Audit Report
                  </button>
                </div>
              </div>

              <div
                className={`rounded-xl border p-4 text-xs flex items-start gap-2.5 ${
                  verification.canExport
                    ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                    : 'bg-amber-500/15 border-amber-400/40 text-amber-200'
                }`}
              >
                {verification.canExport ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="font-semibold">Latest Verification Result</div>
                  <div className="mt-0.5">{verification.summaryMessage}</div>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-cyan-400/35 bg-slate-950/45 p-6 text-center space-y-3">
              <div className="relative mx-auto w-12 h-12 flex items-center justify-center">
                <span
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full bg-cyan-400/25 pg-radar-ring"
                />
                <Shield className="w-8 h-8 text-cyan-300 relative" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">
                  No Active Document in Memory
                </h4>
                <p className="text-xs text-slate-300 mt-1">
                  Load one of the synthetic sample datasets below or head to the PII
                  Scanner to paste text or upload a TXT/CSV file.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('scanner')}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-fuchsia-600 text-white text-xs font-bold cursor-pointer shadow-md"
              >
                Go to PII Scanner
              </button>
            </div>
          )}
        </div>

        {/* Detection Breakdown */}
        <div className="lg:col-span-5 rounded-2xl bg-gradient-to-br from-[#121036]/90 via-[#151845]/85 to-[#091c3a]/90 border border-fuchsia-400/25 p-6 shadow-lg space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold pg-text-aurora">
              Detection Breakdown
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="text-xs font-bold text-fuchsia-300 hover:text-fuchsia-200 cursor-pointer"
            >
              View Analytics
            </button>
          </div>

          {categoryCounts.length === 0 ? (
            <div className="text-xs text-slate-400 py-8 text-center">
              Scan a document or synthetic sample to view category distribution.
            </div>
          ) : (
            <div className="space-y-3">
              {categoryCounts.map(({ meta, count }) => {
                const pct = Math.round(
                  (count / Math.max(1, detections.length)) * 100
                );
                return (
                  <div key={meta.category} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: meta.dotColor }}
                        />
                        {meta.label}
                      </span>
                      <span className="font-bold text-white">
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-slate-950/70 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500 pg-shimmer"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: meta.dotColor,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Synthetic Example Datasets */}
      <section className="rounded-2xl bg-gradient-to-br from-[#081533]/90 via-[#111942]/85 to-[#0b233b]/90 border border-indigo-400/25 p-6 shadow-lg space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-extrabold pg-text-aurora flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-300" />
              Synthetic Test Datasets (Illustrative Only)
            </h3>
            <p className="text-xs text-slate-300 mt-0.5">
              All sample data uses fictional synthetic values — never real personal
              information.
            </p>
          </div>
          <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-400/40 self-start">
            Zero Real PII
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {SYNTHETIC_SAMPLES.map((sample, idx) => (
            <div
              key={sample.id}
              className="group relative overflow-hidden rounded-xl border border-cyan-400/25 bg-slate-950/60 hover:border-cyan-300/60 hover:shadow-xl hover:-translate-y-1 p-4 flex flex-col justify-between gap-3 transition duration-200"
            >
              <div
                className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${
                  SAMPLE_ACCENTS[idx % SAMPLE_ACCENTS.length]
                }`}
              />
              <div>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-xs font-bold text-white">
                    {sample.title}
                  </span>
                  {sample.fileType === 'csv' ? (
                    <FileSpreadsheet className="w-4 h-4 text-emerald-300 shrink-0" />
                  ) : (
                    <FileCheck2 className="w-4 h-4 text-cyan-300 shrink-0" />
                  )}
                </div>
                <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                  {sample.description}
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await onLoadSample(sample);
                  onNavigate('studio');
                }}
                className="w-full py-2 px-3 rounded-lg bg-white/10 group-hover:bg-gradient-to-r group-hover:from-cyan-500 group-hover:via-blue-600 group-hover:to-fuchsia-600 text-cyan-100 group-hover:text-white border border-cyan-400/30 group-hover:border-transparent text-xs font-bold transition cursor-pointer"
              >
                Scan in Redaction Studio
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Live Client-Side Self-Test Health Bar */}
      <section className="rounded-2xl bg-gradient-to-r from-[#071530]/90 via-[#0e1d44]/90 to-[#092738]/90 border border-emerald-400/30 p-5 shadow-lg space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-extrabold pg-text-aurora">
            <Activity className="w-4 h-4 text-emerald-300" />
            Real-Time Engine Self-Tests ({selfTests.passedCount}/{selfTests.totalCount} PASS)
          </div>
          <button
            type="button"
            onClick={() => onNavigate('security')}
            className="text-xs font-bold text-cyan-300 hover:text-cyan-200 cursor-pointer"
          >
            Open Diagnostic Runner →
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {selfTests.checks.map((chk) => (
            <div
              key={chk.id}
              className="rounded-xl bg-slate-950/60 border border-emerald-400/30 px-3 py-2 text-xs flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="font-semibold text-white truncate">{chk.name}</div>
                <div className="text-[10px] font-mono text-cyan-300">
                  {chk.durationMs} ms
                </div>
              </div>
              <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
