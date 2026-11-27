import React from 'react';
import { BarChart3, Clock, Layers, Repeat } from 'lucide-react';
import { ALL_CATEGORIES, CATEGORY_METADATA } from '../engine/classifier';
import { Detection, RedactionResult, ScanMetrics } from '../types';

interface AnalyticsPageProps {
  detections: Detection[];
  uniquePiiCount: number;
  redactionResult: RedactionResult | null;
  scanMetrics: ScanMetrics | null;
}

export const AnalyticsPage: React.FC<AnalyticsPageProps> = ({
  detections,
  uniquePiiCount,
  redactionResult,
  scanMetrics,
}) => {
  const categoryStats = ALL_CATEGORIES.map((cat) => {
    const items = detections.filter((d) => d.category === cat);
    const unique = new Set(items.map((i) => i.normalizedValue)).size;
    return {
      meta: CATEGORY_METADATA[cat],
      count: items.length,
      unique,
      redacted: items.filter((i) => i.selected && !i.excluded).length,
    };
  }).filter((s) => s.count > 0);

  const maxCount = Math.max(1, ...categoryStats.map((c) => c.count));

  const validationCounts = detections.reduce<Record<string, number>>(
    (acc, det) => {
      acc[det.validationStatus] = (acc[det.validationStatus] ?? 0) + 1;
      return acc;
    },
    {}
  );

  return (
    <div className="space-y-6">
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-gradient-to-br from-[#081533]/90 to-[#0e224b]/90 border border-cyan-400/30 p-5 shadow-lg relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-blue-500 to-cyan-400" />
          <div className="flex items-center justify-between text-xs font-bold text-cyan-300">
            <span>Scan Speed</span>
            <Clock className="w-4 h-4 text-cyan-300" />
          </div>
          <div className="text-2xl font-extrabold pg-text-aurora mt-2">
            {scanMetrics ? `${scanMetrics.durationMs} ms` : '—'}
          </div>
          <div className="text-xs text-slate-300 mt-1">
            {scanMetrics
              ? `${scanMetrics.totalCharacters.toLocaleString()} chars analyzed`
              : 'Run a scan to capture metrics'}
          </div>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-[#141038]/90 to-[#251349]/90 border border-fuchsia-400/30 p-5 shadow-lg relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-indigo-500 to-fuchsia-400" />
          <div className="flex items-center justify-between text-xs font-bold text-fuchsia-300">
            <span>Duplication Ratio</span>
            <Repeat className="w-4 h-4 text-fuchsia-300" />
          </div>
          <div className="text-2xl font-extrabold bg-gradient-to-r from-indigo-300 to-pink-300 bg-clip-text text-transparent mt-2">
            {detections.length > 0
              ? `${(detections.length / Math.max(1, uniquePiiCount)).toFixed(2)}x`
              : '—'}
          </div>
          <div className="text-xs text-slate-300 mt-1">
            {detections.length} total / {uniquePiiCount} unique values
          </div>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-[#071e26]/90 to-[#0b2f36]/90 border border-emerald-400/30 p-5 shadow-lg relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-400" />
          <div className="flex items-center justify-between text-xs font-bold text-emerald-300">
            <span>Categories Triggered</span>
            <Layers className="w-4 h-4 text-emerald-300" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-300 mt-2">
            {categoryStats.length}
          </div>
          <div className="text-xs text-slate-300 mt-1">
            Out of {ALL_CATEGORIES.length} configured categories
          </div>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-[#21170c]/90 to-[#2a1916]/90 border border-amber-400/30 p-5 shadow-lg relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-400 to-orange-500" />
          <div className="flex items-center justify-between text-xs font-bold text-amber-300">
            <span>Pseudonym Mappings</span>
            <BarChart3 className="w-4 h-4 text-amber-300" />
          </div>
          <div className="text-2xl font-extrabold text-amber-200 mt-2">
            {redactionResult?.pseudonymMappingCount ?? 0}
          </div>
          <div className="text-xs text-slate-300 mt-1">
            Volatile RAM mappings in current pass
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 rounded-2xl bg-gradient-to-br from-[#081533]/90 via-[#0e1d44]/85 to-[#141740]/90 border border-cyan-400/25 p-6 shadow-lg space-y-4">
          <h3 className="text-base font-extrabold pg-text-aurora">
            Category Distribution &amp; Redaction Coverage
          </h3>
          {categoryStats.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              No detections in current session.
            </div>
          ) : (
            <div className="space-y-3">
              {categoryStats.map((s) => (
                <div key={s.meta.category} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-white">
                      {s.meta.label}
                    </span>
                    <span className="text-cyan-200">
                      {s.count} total • {s.unique} unique • {s.redacted} redacted
                    </span>
                  </div>
                  <div className="w-full h-3 rounded-full bg-slate-950/70 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300 pg-shimmer"
                      style={{
                        width: `${Math.round((s.count / maxCount) * 100)}%`,
                        backgroundColor: s.meta.dotColor,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-4 rounded-2xl bg-gradient-to-br from-[#121036]/90 via-[#171645]/85 to-[#0b1f3f]/90 border border-fuchsia-400/25 p-6 shadow-lg space-y-4">
          <h3 className="text-base font-extrabold pg-text-aurora">
            Validation Method Breakdown
          </h3>
          {Object.keys(validationCounts).length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              Validation statistics appear after scanning.
            </div>
          ) : (
            <div className="space-y-2.5">
              {Object.entries(validationCounts).map(([status, count]) => (
                <div
                  key={status}
                  className="flex items-center justify-between rounded-xl bg-slate-950/60 border border-indigo-400/30 px-3.5 py-2.5 text-xs"
                >
                  <span className="font-mono font-semibold text-cyan-200">
                    {status}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-200 border border-cyan-400/40 font-bold">
                    {count}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
