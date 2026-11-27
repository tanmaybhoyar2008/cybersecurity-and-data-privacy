import React, { useMemo, useRef } from 'react';
import {
  AlertTriangle,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Info,
  Redo2,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Square,
  Undo2,
} from 'lucide-react';
import { ALL_CATEGORIES, CATEGORY_METADATA } from '../engine/classifier';
import {
  OriginalHighlightPanel,
  SanitizedPreviewPanel,
} from '../components/DetectionHighlightEditor';
import { VerificationBadge } from '../components/VerificationBadge';
import {
  Detection,
  PIICategory,
  RedactionMode,
  RedactionResult,
  UploadedFileMeta,
  VerificationReport,
} from '../types';

interface RedactionStudioPageProps {
  originalText: string;
  fileMeta: UploadedFileMeta | null;
  detections: Detection[];
  redactionMode: RedactionMode;
  customFullMaskLabel: string;
  redactionResult: RedactionResult | null;
  csvFormulaCellsNeutralized: number;
  verification: VerificationReport;
  selectedDetectionId: string | null;
  canUndo: boolean;
  canRedo: boolean;
  isScanning: boolean;
  onSelectDetectionId: (id: string | null) => void;
  onToggleDetection: (id: string) => void;
  onExcludeDetection: (id: string, excluded: boolean) => void;
  onSelectAll: () => void;
  onDeselectAll: () => void;
  onToggleCategorySelection: (cat: PIICategory, selected: boolean) => void;
  onChangeMode: (mode: RedactionMode) => void;
  onChangeCustomLabel: (label: string) => void;
  onUndo: () => void;
  onRedo: () => void;
  onRescan: () => Promise<void>;
  onRestoreOriginalPreview: () => void;
  onDownloadSanitized: () => void;
}

const MODE_BUTTONS: Array<{
  id: RedactionMode;
  label: string;
  activeClass: string;
}> = [
  {
    id: 'full',
    label: '1. Full Masking',
    activeClass: 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white border-transparent shadow-md',
  },
  {
    id: 'partial',
    label: '2. Partial Masking',
    activeClass: 'bg-gradient-to-r from-amber-500 to-orange-600 text-white border-transparent shadow-md',
  },
  {
    id: 'pseudonym',
    label: '3. Pseudonymization',
    activeClass: 'bg-gradient-to-r from-indigo-500 to-emerald-500 text-white border-transparent shadow-md',
  },
];

export const RedactionStudioPage: React.FC<RedactionStudioPageProps> = ({
  originalText,
  fileMeta,
  detections,
  redactionMode,
  customFullMaskLabel,
  redactionResult,
  csvFormulaCellsNeutralized,
  verification,
  selectedDetectionId,
  canUndo,
  canRedo,
  isScanning,
  onSelectDetectionId,
  onToggleDetection,
  onExcludeDetection,
  onSelectAll,
  onDeselectAll,
  onToggleCategorySelection,
  onChangeMode,
  onChangeCustomLabel,
  onUndo,
  onRedo,
  onRescan,
  onRestoreOriginalPreview,
  onDownloadSanitized,
}) => {
  const leftScrollRef = useRef<HTMLDivElement | null>(null);
  const rightScrollRef = useRef<HTMLDivElement | null>(null);
  const syncingRef = useRef(false);

  const syncScroll = (source: 'left' | 'right') => {
    if (syncingRef.current) return;
    const from = source === 'left' ? leftScrollRef.current : rightScrollRef.current;
    const to = source === 'left' ? rightScrollRef.current : leftScrollRef.current;
    if (!from || !to) return;

    syncingRef.current = true;
    const maxFrom = Math.max(1, from.scrollHeight - from.clientHeight);
    const ratio = from.scrollTop / maxFrom;
    to.scrollTop = ratio * Math.max(0, to.scrollHeight - to.clientHeight);
    requestAnimationFrame(() => {
      syncingRef.current = false;
    });
  };

  const activeDetection = useMemo(
    () => detections.find((d) => d.id === selectedDetectionId) ?? null,
    [detections, selectedDetectionId]
  );

  const navigateDetection = (direction: -1 | 1) => {
    if (detections.length === 0) return;
    const currentIdx = detections.findIndex((d) => d.id === selectedDetectionId);
    const nextIdx =
      currentIdx < 0
        ? 0
        : (currentIdx + direction + detections.length) % detections.length;
    onSelectDetectionId(detections[nextIdx].id);
  };

  const presentCategories = useMemo(
    () =>
      ALL_CATEGORIES.filter((cat) =>
        detections.some((d) => d.category === cat)
      ),
    [detections]
  );

  const sanitizedText = redactionResult?.sanitizedText ?? '';

  return (
    <div className="space-y-4">
      {/* Studio Controls Toolbar */}
      <section className="rounded-2xl bg-gradient-to-br from-[#081533]/90 via-[#101c45]/85 to-[#181440]/90 border border-cyan-400/25 p-4 shadow-lg space-y-4 relative overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-cyan-400 via-fuchsia-500 to-emerald-400" />
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          {/* Redaction Mode Selector */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-cyan-200 mr-1">
              Redaction Mode:
            </span>
            {MODE_BUTTONS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => onChangeMode(m.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                  redactionMode === m.id
                    ? m.activeClass
                    : 'bg-slate-950/60 text-slate-200 border-slate-700 hover:bg-white/10'
                }`}
              >
                {m.label}
              </button>
            ))}

            {redactionMode === 'full' && (
              <input
                type="text"
                aria-label="Custom full mask replacement label"
                value={customFullMaskLabel}
                onChange={(e) => onChangeCustomLabel(e.target.value)}
                placeholder="[REDACTED]"
                className="ml-1 px-2.5 py-1.5 rounded-xl border border-cyan-400/35 bg-slate-950/75 text-xs font-mono text-cyan-100 w-36 focus:bg-slate-950 focus:border-cyan-400 outline-none"
              />
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!canUndo}
              onClick={onUndo}
              title="Undo"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-600 bg-slate-900/70 hover:bg-white/10 text-xs font-medium text-slate-200 disabled:opacity-40 cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
              Undo
            </button>
            <button
              type="button"
              disabled={!canRedo}
              onClick={onRedo}
              title="Redo"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-600 bg-slate-900/70 hover:bg-white/10 text-xs font-medium text-slate-200 disabled:opacity-40 cursor-pointer"
            >
              <Redo2 className="w-3.5 h-3.5" />
              Redo
            </button>
            <button
              type="button"
              disabled={isScanning || !originalText}
              onClick={onRescan}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-cyan-400/40 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-200 text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`}
              />
              Rescan
            </button>
            <button
              type="button"
              disabled={detections.length === 0}
              onClick={onRestoreOriginalPreview}
              title="Temporarily exclude all detections to view unredacted original"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-600 bg-slate-900/70 hover:bg-white/10 text-slate-200 text-xs font-semibold cursor-pointer disabled:opacity-40"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Restore Original
            </button>
            <button
              type="button"
              onClick={onDownloadSanitized}
              disabled={!verification.canExport}
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-bold shadow-sm transition ${
                verification.canExport
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-500 hover:brightness-110 text-slate-950 cursor-pointer hover:shadow-md'
                  : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
              }`}
            >
              <Download className="w-3.5 h-3.5" />
              Export Sanitized {fileMeta?.fileType === 'csv' ? 'CSV' : 'TXT'}
            </button>
          </div>
        </div>

        {/* Category Filter & Bulk Selection */}
        {detections.length > 0 && (
          <div className="pt-3 border-t border-slate-700/75 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={onSelectAll}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-xs font-semibold text-cyan-200 cursor-pointer"
              >
                <CheckSquare className="w-3.5 h-3.5 text-cyan-300" />
                Select All
              </button>
              <button
                type="button"
                onClick={onDeselectAll}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800/80 hover:bg-slate-700 border border-slate-600 text-xs font-semibold text-slate-200 cursor-pointer"
              >
                <Square className="w-3.5 h-3.5 text-slate-400" />
                Exclude All
              </button>

              <span className="text-slate-600 mx-1">|</span>

              {presentCategories.map((cat) => {
                const meta = CATEGORY_METADATA[cat];
                const catItems = detections.filter((d) => d.category === cat);
                const allSelected = catItems.every(
                  (d) => d.selected && !d.excluded
                );
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => onToggleCategorySelection(cat, !allSelected)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                      allSelected
                        ? meta.badgeClasses
                        : 'bg-slate-900/70 text-slate-500 border-slate-700 opacity-75'
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: meta.dotColor }}
                    />
                    {meta.shortLabel} ({catItems.length})
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 text-xs">
              <button
                type="button"
                onClick={() => navigateDetection(-1)}
                aria-label="Previous detection"
                className="p-1.5 rounded-lg border border-slate-600 bg-slate-900/70 text-slate-200 hover:bg-white/10 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="text-cyan-200 font-medium px-1">
                Navigate ({detections.length})
              </span>
              <button
                type="button"
                onClick={() => navigateDetection(1)}
                aria-label="Next detection"
                className="p-1.5 rounded-lg border border-slate-600 bg-slate-900/70 text-slate-200 hover:bg-white/10 cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Verification Gate & CSV Formula Notices */}
      <section
        className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition ${
          verification.canExport
            ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-100'
            : 'bg-amber-500/15 border-amber-400/40 text-amber-100'
        }`}
      >
        <div className="flex items-start gap-2.5 text-xs">
          {verification.canExport ? (
            <ShieldCheck className="w-5 h-5 text-emerald-300 shrink-0 mt-0.5" />
          ) : (
            <ShieldAlert className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
          )}
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-bold">Privacy Verification Gate</span>
              <VerificationBadge state={verification.state} compact />
            </div>
            <p className="mt-1 opacity-90">{verification.summaryMessage}</p>
            {csvFormulaCellsNeutralized > 0 && (
              <p className="mt-1 font-medium text-cyan-200 flex items-center gap-1">
                <Info className="w-3.5 h-3.5 shrink-0" />
                CSV Formula Injection Defense: {csvFormulaCellsNeutralized} cell(s)
                starting with formula triggers (=, +, -, @, tab) were prefixed with{' '}
                <code className="font-mono bg-slate-950 px-1 rounded">&apos;</code> in
                the sanitized CSV output.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Active Selected Detection Inspector */}
      {activeDetection && (
        <section className="rounded-2xl bg-gradient-to-r from-[#0a193b] to-[#191542] border border-cyan-400/40 p-4 shadow-lg flex flex-wrap items-center justify-between gap-4 pg-page-enter">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={`px-2.5 py-0.5 rounded-full border text-xs font-semibold ${
                  CATEGORY_METADATA[activeDetection.category].badgeClasses
                }`}
              >
                {CATEGORY_METADATA[activeDetection.category].label}
              </span>
              <span className="text-xs font-mono bg-slate-950 border border-slate-700 px-2 py-0.5 rounded text-cyan-200">
                {activeDetection.value}
              </span>
              <span className="text-xs text-slate-300">
                Status: <strong>{activeDetection.validationStatus}</strong>
              </span>
            </div>
            <p className="text-xs text-slate-300">
              {activeDetection.validationNote}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleDetection(activeDetection.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                activeDetection.selected && !activeDetection.excluded
                  ? 'bg-amber-500/25 text-amber-200 border border-amber-400/45 hover:bg-amber-500/35'
                  : 'bg-cyan-500 text-slate-950 hover:brightness-110'
              }`}
            >
              {activeDetection.selected && !activeDetection.excluded
                ? 'Exclude From Redaction'
                : 'Include in Redaction'}
            </button>
            <button
              type="button"
              onClick={() => onExcludeDetection(activeDetection.id, !activeDetection.excluded)}
              className="px-2.5 py-1.5 rounded-xl border border-slate-600 bg-slate-900/70 text-xs text-slate-200 hover:bg-white/10 cursor-pointer"
            >
              Toggle Exclusion
            </button>
          </div>
        </section>
      )}

      {/* Synchronized Side-by-Side Comparison Panels */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-[#071128]/90 border border-indigo-400/35 shadow-lg flex flex-col overflow-hidden">
          <div className="px-4 py-3 bg-gradient-to-r from-[#0b1b42] via-[#131d4d] to-[#0b1b42] border-b border-indigo-400/30 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-cyan-300" />
              <span className="text-xs font-bold text-cyan-200 uppercase tracking-wider">
                Original Document (Local Memory)
              </span>
            </div>
            <span className="text-[11px] text-indigo-200 font-medium">
              Click any highlight to inspect/toggle
            </span>
          </div>
          <div
            ref={leftScrollRef}
            onScroll={() => syncScroll('left')}
            className="h-[460px] overflow-auto pg-scroll bg-gradient-to-br from-[#060f22] via-[#091532] to-[#0f1336]"
          >
            <OriginalHighlightPanel
              text={originalText}
              detections={detections}
              selectedDetectionId={selectedDetectionId}
              onSelectDetection={(det) => onSelectDetectionId(det.id)}
            />
          </div>
        </div>

        <div className="rounded-2xl bg-[#071c26]/90 border border-emerald-400/35 shadow-lg flex flex-col overflow-hidden">
          <div className="px-4 py-3 bg-gradient-to-r from-[#092930] via-[#0b3337] to-[#092638] border-b border-emerald-400/30 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-300" />
              <span className="text-xs font-bold text-emerald-200 uppercase tracking-wider">
                Sanitized Output ({redactionMode} mode)
              </span>
            </div>
            <span className="text-[11px] text-emerald-300 font-semibold">
              {redactionResult?.redactedCount ?? 0} redaction(s) applied
            </span>
          </div>
          <div
            ref={rightScrollRef}
            onScroll={() => syncScroll('right')}
            className="h-[460px] overflow-auto pg-scroll bg-gradient-to-br from-[#05141c] via-[#071f29] to-[#081a30]"
          >
            <SanitizedPreviewPanel
              text={sanitizedText}
              spans={fileMeta?.fileType === 'csv' ? [] : redactionResult?.spans ?? []}
              remainingDetections={verification.remainingDetections}
            />
          </div>
        </div>
      </section>

      {verification.remainingCount > 0 && (
        <div className="rounded-xl bg-rose-500/20 border border-rose-400/50 p-3.5 text-xs text-rose-100 flex items-start gap-2 pg-page-enter">
          <AlertTriangle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
          <div>
            <strong>Remaining Detectable PII Found ({verification.remainingCount}):</strong>{' '}
            Items highlighted in red in the Sanitized Output panel still match enabled
            rules. Include those detections or run another sanitization pass before
            exporting.
          </div>
        </div>
      )}
    </div>
  );
};
