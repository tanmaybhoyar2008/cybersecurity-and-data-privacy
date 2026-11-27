import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileCode2,
  Loader2,
  Play,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { ALL_CATEGORIES, CATEGORY_METADATA } from '../engine/classifier';
import { DragDropUpload } from '../components/DragDropUpload';
import {
  AppSettings,
  Detection,
  NavigationTab,
  PIICategory,
  ScanResult,
  UploadedFileMeta,
} from '../types';
import { formatBytes } from '../utils/sanitize';
import { SYNTHETIC_SAMPLES, SyntheticSample } from '../utils/sampleData';

interface ScannerPageProps {
  originalText: string;
  fileMeta: UploadedFileMeta | null;
  fileWarnings: string[];
  processingErrors: string[];
  scanResult: ScanResult | null;
  detections: Detection[];
  isScanning: boolean;
  scanProgress: number;
  settings: AppSettings;
  onUpdateText: (text: string) => void;
  onUploadFile: (file: File) => Promise<boolean>;
  onLoadSample: (sample: SyntheticSample) => Promise<void>;
  onRunScan: () => Promise<void>;
  onToggleCategoryRule: (cat: PIICategory) => void;
  onNavigate: (tab: NavigationTab) => void;
}

export const ScannerPage: React.FC<ScannerPageProps> = ({
  originalText,
  fileMeta,
  fileWarnings,
  processingErrors,
  scanResult,
  detections,
  isScanning,
  scanProgress,
  settings,
  onUpdateText,
  onUploadFile,
  onLoadSample,
  onRunScan,
  onToggleCategoryRule,
  onNavigate,
}) => {
  return (
    <div className="space-y-6">
      {/* Top Upload + Text Input Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-5 space-y-4">
          <div className="rounded-2xl bg-gradient-to-br from-[#081533]/90 via-[#0e1d44]/85 to-[#161740]/90 border border-cyan-400/25 p-5 shadow-lg space-y-4 relative overflow-hidden">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-cyan-400 via-blue-500 to-fuchsia-500" />
            <div className="flex items-center justify-between pt-1">
              <h2 className="text-base font-extrabold pg-text-aurora">
                Document Upload Center
              </h2>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-400/40">
                Max {settings.maxFileSizeMB} MB
              </span>
            </div>

            <DragDropUpload
              maxFileSizeMB={settings.maxFileSizeMB}
              onFileSelected={onUploadFile}
              isScanning={isScanning}
            />

            {fileMeta && (
              <div className="rounded-xl bg-slate-950/60 border border-cyan-400/35 p-3.5 text-xs space-y-1 pg-page-enter">
                <div className="font-semibold text-white flex items-center justify-between">
                  <span>{fileMeta.fileName}</span>
                  <span className="uppercase text-[10px] px-2 py-0.5 rounded bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-bold">
                    {fileMeta.fileType}
                  </span>
                </div>
                <div className="text-sky-200/80">
                  Size: {formatBytes(fileMeta.fileSizeBytes)} • Encoding:{' '}
                  {fileMeta.encoding}
                  {fileMeta.csvData
                    ? ` • ${fileMeta.csvData.originalRowCount} rows × ${fileMeta.csvData.originalColCount} cols (delimiter "${fileMeta.csvData.delimiter}")`
                    : ''}
                </div>
              </div>
            )}

            {fileWarnings.length > 0 && (
              <div className="rounded-xl bg-amber-500/15 border border-amber-400/40 p-3 text-xs text-amber-200 space-y-1">
                {fileWarnings.map((w, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
                    <span>{w}</span>
                  </div>
                ))}
              </div>
            )}

            {processingErrors.length > 0 && (
              <div
                role="alert"
                className="rounded-xl bg-rose-500/20 border border-rose-400/50 p-3 text-xs text-rose-200 space-y-1"
              >
                {processingErrors.map((err, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-300" />
                    <span>{err}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Quick Synthetic Loaders */}
          <div className="rounded-2xl bg-gradient-to-br from-[#121036]/90 via-[#171645]/85 to-[#0b1f3f]/90 border border-fuchsia-400/25 p-5 shadow-lg space-y-3">
            <div className="flex items-center gap-2 text-sm font-extrabold pg-text-aurora">
              <Sparkles className="w-4 h-4 text-amber-300" />
              Load Synthetic Sample
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {SYNTHETIC_SAMPLES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onLoadSample(s)}
                  className="text-left px-3 py-2 rounded-xl border border-indigo-400/30 bg-slate-950/50 hover:border-cyan-400/60 hover:bg-indigo-500/20 text-xs font-semibold text-cyan-100 transition cursor-pointer"
                >
                  {s.title}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Raw Text Paste Area & Detection Rules */}
        <div className="xl:col-span-7 rounded-2xl bg-gradient-to-br from-[#081533]/90 via-[#0e1d44]/85 to-[#0a273d]/90 border border-indigo-400/30 p-5 shadow-lg flex flex-col gap-4 relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-blue-500 via-fuchsia-500 to-emerald-400" />
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div>
              <h2 className="text-base font-extrabold pg-text-aurora flex items-center gap-2">
                <FileCode2 className="w-4 h-4 text-cyan-300" />
                Raw Text Inspector
              </h2>
              <p className="text-xs text-slate-300">
                Paste logs, support tickets, resumes, or notes for client-side PII
                detection.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isScanning || !originalText.trim()}
                onClick={onRunScan}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl pg-gradient-animated bg-gradient-to-r from-cyan-500 via-blue-600 to-fuchsia-600 text-white text-xs font-bold shadow-md hover:brightness-110 transition cursor-pointer disabled:opacity-50"
              >
                {isScanning ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Play className="w-3.5 h-3.5" />
                )}
                {isScanning ? `Scanning ${scanProgress}%` : 'Run PII Scan'}
              </button>

              {scanResult && (
                <button
                  type="button"
                  onClick={() => onNavigate('studio')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/45 text-emerald-200 text-xs font-semibold cursor-pointer shadow-sm"
                >
                  Open Studio
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="relative">
            {isScanning && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-cyan-400/30 via-fuchsia-400/15 to-transparent pg-scan-beam rounded-t-xl"
              />
            )}
            <textarea
              aria-label="Raw text input for PII scanning"
              value={originalText}
              onChange={(e) => onUpdateText(e.target.value)}
              rows={12}
              placeholder="Paste text here (e.g. emails, phone numbers, PAN, Aadhaar, card numbers, IP addresses, names, or addresses)..."
              className="w-full rounded-xl border border-cyan-400/30 bg-slate-950/75 focus:bg-slate-950 p-3.5 font-mono text-xs sm:text-[13px] text-slate-100 placeholder:text-slate-400 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/25 outline-none resize-y transition"
            />
          </div>

          {isScanning && (
            <div className="space-y-1">
              <div className="flex justify-between text-xs font-bold text-cyan-300">
                <span>Web Worker scanning local memory...</span>
                <span>{scanProgress}%</span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-slate-950/80 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-cyan-400 via-fuchsia-400 to-emerald-400 transition-all duration-150 pg-shimmer"
                  style={{ width: `${scanProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Category Toggles */}
          <div className="pt-2 border-t border-slate-700/70">
            <div className="text-xs font-semibold text-cyan-200 mb-2">
              Active Detection Categories (rescan after toggling):
            </div>
            <div className="flex flex-wrap gap-1.5">
              {ALL_CATEGORIES.map((cat) => {
                const enabled = settings.rules.enabledCategories[cat];
                const meta = CATEGORY_METADATA[cat];
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => onToggleCategoryRule(cat)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                      enabled
                        ? meta.badgeClasses
                        : 'bg-slate-900/70 border-slate-700 text-slate-500 line-through'
                    }`}
                  >
                    {enabled && (
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: meta.dotColor }}
                      />
                    )}
                    {meta.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Scan Results Table */}
      <section className="rounded-2xl bg-gradient-to-br from-[#071929]/90 via-[#0d1d42]/85 to-[#11173b]/90 border border-emerald-400/25 p-5 shadow-lg space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-extrabold pg-text-aurora flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-300" />
              Detection Results ({detections.length})
            </h3>
            {scanResult && (
              <p className="text-xs text-slate-300 mt-0.5">
                Completed in {scanResult.metrics.durationMs} ms • Rejected invalid-Luhn
                card candidates: {scanResult.metrics.rejectedCardCandidatesCount}
              </p>
            )}
          </div>
          {detections.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('studio')}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-fuchsia-600 hover:brightness-110 text-white text-xs font-bold cursor-pointer shadow-sm"
            >
              Review &amp; Redact in Studio
            </button>
          )}
        </div>

        {detections.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400">
            {scanResult
              ? 'No matching PII patterns were found by currently enabled rules.'
              : 'Run a scan to inspect detected PII entities and validation status.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-700/80 text-cyan-200 uppercase text-[11px]">
                  <th className="py-2.5 pr-4">Category</th>
                  <th className="py-2.5 pr-4">Detected Value</th>
                  <th className="py-2.5 pr-4">Position / Location</th>
                  <th className="py-2.5 pr-4">Validation</th>
                  <th className="py-2.5">Risk Tier</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {detections.map((det) => {
                  const meta = CATEGORY_METADATA[det.category];
                  return (
                    <tr key={det.id} className="hover:bg-white/5 transition">
                      <td className="py-2.5 pr-4 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-full border text-[11px] font-semibold ${meta.badgeClasses}`}
                        >
                          {meta.shortLabel}
                        </span>
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-white max-w-xs truncate">
                        {det.value}
                      </td>
                      <td className="py-2.5 pr-4 text-slate-300 whitespace-nowrap">
                        {det.csvLocation
                          ? `Row ${det.csvLocation.row + 1}, Col "${det.csvLocation.columnName}"`
                          : `Chars ${det.start}–${det.end}`}
                      </td>
                      <td className="py-2.5 pr-4 text-emerald-300">
                        <span className="inline-flex items-center gap-1 font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {det.validationStatus}
                        </span>
                      </td>
                      <td className="py-2.5 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                            det.riskLevel === 'HIGH'
                              ? 'bg-rose-500/20 text-rose-200 border-rose-400/40'
                              : det.riskLevel === 'MEDIUM'
                              ? 'bg-amber-500/20 text-amber-200 border-amber-400/40'
                              : 'bg-sky-500/20 text-sky-200 border-sky-400/40'
                          }`}
                        >
                          {det.riskLevel.replace('_', ' ')}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
