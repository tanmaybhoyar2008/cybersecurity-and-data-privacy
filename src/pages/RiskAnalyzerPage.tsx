import React from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Info,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { ALL_CATEGORIES, CATEGORY_METADATA } from '../engine/classifier';
import {
  Detection,
  RedactionResult,
  RiskLevel,
  ScanMetrics,
  VerificationReport,
} from '../types';

interface RiskAnalyzerPageProps {
  detections: Detection[];
  uniquePiiCount: number;
  redactionResult: RedactionResult | null;
  scanMetrics: ScanMetrics | null;
  verification: VerificationReport;
}

const RISK_TIER_INFO: Record<
  RiskLevel,
  {
    title: string;
    subtitle: string;
    cardClasses: string;
    badgeClasses: string;
  }
> = {
  HIGH: {
    title: 'High Sensitivity Tier',
    subtitle:
      'Government ID format candidates, Luhn-valid payment cards, and banking/passport identifiers.',
    cardClasses: 'border-rose-400/35 bg-gradient-to-br from-[#230c1c]/90 to-[#140d29]/90',
    badgeClasses: 'bg-rose-500/25 text-rose-200 border-rose-400/50',
  },
  MEDIUM: {
    title: 'Medium Sensitivity Tier',
    subtitle:
      'Direct contact identifiers and branch/location indicators such as phone, email, and addresses.',
    cardClasses: 'border-amber-400/35 bg-gradient-to-br from-[#22180c]/90 to-[#14172b]/90',
    badgeClasses: 'bg-amber-500/25 text-amber-200 border-amber-400/50',
  },
  CONTEXT_DEPENDENT: {
    title: 'Context-Dependent Tier',
    subtitle:
      'Names, IP addresses, dates of birth, and staff IDs whose risk depends on surrounding context.',
    cardClasses: 'border-cyan-400/35 bg-gradient-to-br from-[#081b33]/90 to-[#10183c]/90',
    badgeClasses: 'bg-cyan-500/25 text-cyan-200 border-cyan-400/50',
  },
};

export const RiskAnalyzerPage: React.FC<RiskAnalyzerPageProps> = ({
  detections,
  uniquePiiCount,
  redactionResult,
  scanMetrics,
  verification,
}) => {
  const unresolvedCount = detections.filter(
    (d) => d.excluded || !d.selected
  ).length;

  const byCategory = ALL_CATEGORIES.map((cat) => {
    const items = detections.filter((d) => d.category === cat);
    const unredacted = items.filter((d) => d.excluded || !d.selected).length;
    return {
      meta: CATEGORY_METADATA[cat],
      total: items.length,
      unredacted,
    };
  }).filter((c) => c.total > 0);

  const recommendations: string[] = [];
  byCategory.forEach(({ meta, total, unredacted }) => {
    if (unredacted > 0) {
      recommendations.push(
        `Your document contains ${unredacted} unredacted ${meta.label} item(s) out of ${total} detected. Consider masking them before sharing.`
      );
    }
  });
  if (verification.remainingCount > 0 && recommendations.length === 0) {
    recommendations.push(
      `Verification re-scan found ${verification.remainingCount} remaining pattern(s). Review the Redaction Studio output before exporting.`
    );
  }
  if (detections.length > 0 && recommendations.length === 0) {
    recommendations.push(
      'All detected PII entities in the current scan are actively targeted for redaction.'
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-cyan-500/15 border border-cyan-400/35 p-4 text-xs text-cyan-100 flex items-start gap-2.5">
        <Info className="w-4 h-4 text-cyan-300 shrink-0 mt-0.5" />
        <div>
          <strong>Illustrative Risk Classification Notice:</strong> The High,
          Medium, and Context-Dependent tiers below are illustrative privacy-risk
          groupings to aid review prioritization — they are not formal legal
          classifications under GDPR, DPDP Act, HIPAA, or PCI-DSS.
        </div>
      </div>

      {/* Top Metrics */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="rounded-2xl bg-gradient-to-br from-[#081533]/90 to-[#0e224b]/90 border border-cyan-400/30 p-4 shadow-lg relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-blue-500 to-cyan-400" />
          <div className="text-xs text-cyan-300 font-bold">Total PII</div>
          <div className="text-2xl font-extrabold pg-text-aurora mt-1">
            {detections.length}
          </div>
        </div>
        <div className="rounded-2xl bg-gradient-to-br from-[#141038]/90 to-[#23144a]/90 border border-fuchsia-400/30 p-4 shadow-lg relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-indigo-500 to-fuchsia-400" />
          <div className="text-xs text-fuchsia-300 font-bold">Unique Values</div>
          <div className="text-2xl font-extrabold text-fuchsia-200 mt-1">
            {uniquePiiCount}
          </div>
        </div>
        <div className="rounded-2xl bg-gradient-to-br from-[#071e26]/90 to-[#0b2f36]/90 border border-emerald-400/30 p-4 shadow-lg relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-400" />
          <div className="text-xs text-emerald-300 font-bold">Redacted</div>
          <div className="text-2xl font-extrabold text-emerald-300 mt-1">
            {redactionResult?.redactedCount ?? 0}
          </div>
        </div>
        <div className="rounded-2xl bg-gradient-to-br from-[#21170c]/90 to-[#2a1916]/90 border border-amber-400/30 p-4 shadow-lg relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-400 to-orange-500" />
          <div className="text-xs text-amber-300 font-bold">
            Unresolved / Excluded
          </div>
          <div className="text-2xl font-extrabold text-amber-300 mt-1">
            {unresolvedCount}
          </div>
        </div>
        <div className="rounded-2xl bg-gradient-to-br from-[#0b152c]/90 to-[#131d3d]/90 border border-sky-400/30 p-4 shadow-lg relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-slate-400 to-sky-400" />
          <div className="text-xs text-sky-300 font-bold">
            Luhn-Rejected Cards
          </div>
          <div className="text-2xl font-extrabold text-white mt-1">
            {scanMetrics?.rejectedCardCandidatesCount ?? 0}
          </div>
          <div className="text-[11px] text-slate-400">
            Invalid checksum candidates ignored
          </div>
        </div>
      </section>

      {/* Tier Cards */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {(['HIGH', 'MEDIUM', 'CONTEXT_DEPENDENT'] as RiskLevel[]).map((tier) => {
          const info = RISK_TIER_INFO[tier];
          const items = byCategory.filter((c) => c.meta.riskLevel === tier);
          const tierTotal = items.reduce((sum, i) => sum + i.total, 0);
          const tierUnredacted = items.reduce((sum, i) => sum + i.unredacted, 0);

          return (
            <div
              key={tier}
              className={`rounded-2xl border p-5 space-y-3 shadow-lg ${info.cardClasses}`}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-white">{info.title}</h3>
                <span
                  className={`px-2.5 py-0.5 rounded-full border text-xs font-bold ${info.badgeClasses}`}
                >
                  {tierTotal} detected
                </span>
              </div>
              <p className="text-xs text-slate-300">{info.subtitle}</p>
              <div className="text-xs font-semibold text-cyan-200">
                Remaining unredacted in tier: {tierUnredacted}
              </div>
              <div className="space-y-1.5 pt-1">
                {items.length === 0 ? (
                  <div className="text-xs text-slate-400 italic">
                    None detected in this tier.
                  </div>
                ) : (
                  items.map((item) => (
                    <div
                      key={item.meta.category}
                      className="flex items-center justify-between text-xs bg-slate-950/60 rounded-lg px-3 py-1.5 border border-slate-700/80"
                    >
                      <span className="font-medium text-slate-100">
                        {item.meta.label}
                      </span>
                      <span className="font-mono font-semibold text-cyan-200">
                        {item.total} ({item.unredacted} open)
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </section>

      {/* Actionable Recommendations */}
      <section className="rounded-2xl bg-gradient-to-br from-[#081533]/90 via-[#0e1d44]/85 to-[#12163d]/90 border border-indigo-400/30 p-6 shadow-lg space-y-3">
        <h3 className="text-base font-extrabold pg-text-aurora flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-cyan-300" />
          Privacy Recommendations &amp; Verification Findings
        </h3>
        {recommendations.length === 0 ? (
          <p className="text-xs text-slate-400">
            Scan a document first to generate privacy risk recommendations.
          </p>
        ) : (
          <ul className="space-y-2">
            {recommendations.map((rec, idx) => (
              <li
                key={idx}
                className="rounded-xl bg-slate-950/60 border border-slate-700/80 p-3 text-xs text-slate-200 flex items-start gap-2.5"
              >
                {unresolvedCount > 0 || verification.remainingCount > 0 ? (
                  <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                ) : (
                  <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
                )}
                <span>{rec}</span>
              </li>
            ))}
          </ul>
        )}

        <div className="pt-2 border-t border-slate-700/80 text-xs text-slate-300 flex items-center gap-2">
          <AlertOctagon className="w-4 h-4 text-cyan-300 shrink-0" />
          <span>
            Remaining detectable PII on output re-scan:{' '}
            <strong className="text-white">{verification.remainingCount}</strong>
          </span>
        </div>
      </section>
    </div>
  );
};
