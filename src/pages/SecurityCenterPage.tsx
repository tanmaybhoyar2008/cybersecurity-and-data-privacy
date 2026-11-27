import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  HardDrive,
  Lock,
  RefreshCw,
  ShieldCheck,
  Trash2,
  WifiOff,
  XCircle,
} from 'lucide-react';
import { runLiveSelfTests } from '../security/liveSelfTest';
import { SessionCleanupResult } from '../security/memoryCleanup';
import {
  auditBrowserStorage,
  SECURITY_POLICY,
} from '../security/securityPolicy';
import { UserSessionProfile } from '../types';

interface SecurityCenterPageProps {
  userSession: UserSessionProfile;
  isOffline: boolean;
  detectionsCount: number;
  pseudonymMappingCount: number;
  hasDocumentInMemory: boolean;
  lastCleanupResult: SessionCleanupResult | null;
  onRequestClearSession: () => void;
}

export const SecurityCenterPage: React.FC<SecurityCenterPageProps> = ({
  userSession,
  isOffline,
  detectionsCount,
  pseudonymMappingCount,
  hasDocumentInMemory,
  lastCleanupResult,
  onRequestClearSession,
}) => {
  const storageAudit = useMemo(
    () => auditBrowserStorage(),
    [detectionsCount, lastCleanupResult]
  );
  const [selfTestReport, setSelfTestReport] = useState(() => runLiveSelfTests());

  const handleRerunSelfTests = () => {
    setSelfTestReport(runLiveSelfTests());
  };

  return (
    <div className="space-y-6">
      {/* Top Security Posture Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-gradient-to-br from-[#071f27]/90 to-[#0b3136]/90 border border-emerald-400/35 p-5 shadow-lg space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
            <Cpu className="w-4 h-4" />
            Client-Side Processing
          </div>
          <div className="text-sm font-bold text-white">
            100% Browser Execution
          </div>
          <p className="text-xs text-slate-300">
            No backend server, cloud API, or external AI service receives user
            documents or PII.
          </p>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-[#081533]/90 to-[#0d224c]/90 border border-cyan-400/35 p-5 shadow-lg space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-bold text-cyan-300">
            <Lock className="w-4 h-4" />
            External Connection Policy
          </div>
          <div className="text-sm font-bold text-white">
            Strict CSP (connect-src &apos;self&apos;)
          </div>
          <p className="text-xs text-slate-300">
            No third-party CDNs, external fonts, analytics, or telemetry scripts
            are loaded.
          </p>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-[#131036]/90 to-[#23144a]/90 border border-fuchsia-400/35 p-5 shadow-lg space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-bold text-fuchsia-300">
            <HardDrive className="w-4 h-4" />
            Persistent Storage Audit
          </div>
          <div className="text-sm font-bold text-white">
            {storageAudit.hasUnauthorizedKeys
              ? 'Unexpected Storage Keys Detected'
              : 'Zero Sensitive Persistence'}
          </div>
          <p className="text-xs text-slate-300">
            sessionStorage: {storageAudit.sessionStorageKeys.length} keys •
            Cookies: {storageAudit.cookieCount} • Only UI preferences in
            localStorage.
          </p>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-[#21170c]/90 to-[#2a1916]/90 border border-amber-400/35 p-5 shadow-lg space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
            <WifiOff className="w-4 h-4" />
            Offline PWA Status
          </div>
          <div className="text-sm font-bold text-white">
            {isOffline ? 'Running Offline' : 'Offline-Capable PWA'}
          </div>
          <p className="text-xs text-slate-300">
            Service Worker caches static app assets only; documents are never
            cached.
          </p>
        </div>
      </section>

      {/* Live Client-Side Engine Diagnostics & Self-Test Runner */}
      <section className="rounded-2xl bg-gradient-to-br from-[#071532]/90 via-[#0d1c42]/90 to-[#11153b]/90 border border-cyan-400/35 p-6 shadow-lg space-y-4 relative overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-cyan-400 via-emerald-400 to-fuchsia-500" />
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div>
            <h2 className="text-base font-extrabold pg-text-aurora flex items-center gap-2">
              <Activity className="w-5 h-5 text-emerald-300" />
              Live Client-Side Engine Diagnostics &amp; Self-Tests
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              Real-time synthetic checks executed in browser memory • Last run:{' '}
              <span className="font-mono text-cyan-200">{selfTestReport.ranAt}</span>
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold border ${
                selfTestReport.allPassed
                  ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/45'
                  : 'bg-rose-500/20 text-rose-200 border-rose-400/45'
              }`}
            >
              {selfTestReport.passedCount} / {selfTestReport.totalCount} Checks
              Passed
            </span>
            <button
              type="button"
              onClick={handleRerunSelfTests}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:brightness-110 text-white text-xs font-bold cursor-pointer shadow-sm"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Run Diagnostics
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
          {selfTestReport.checks.map((chk) => (
            <div
              key={chk.id}
              className={`rounded-xl border p-3.5 text-xs space-y-1.5 ${
                chk.passed
                  ? 'bg-emerald-500/10 border-emerald-400/35 text-emerald-100'
                  : 'bg-rose-500/15 border-rose-400/45 text-rose-100'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-bold text-white truncate">{chk.name}</span>
                {chk.passed ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                ) : (
                  <XCircle className="w-4 h-4 text-rose-300 shrink-0" />
                )}
              </div>
              <p className="text-[11px] text-slate-300 leading-snug">{chk.detail}</p>
              <div className="text-[10px] font-mono text-cyan-300">
                Latency: {chk.durationMs} ms
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Volatile Session Status & Prominent Clear Session */}
      <section className="rounded-2xl bg-gradient-to-r from-[#091533]/90 via-[#151740]/90 to-[#22112e]/90 border border-rose-400/30 p-6 shadow-lg flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-rose-500 via-fuchsia-500 to-cyan-400" />
        <div className="space-y-2 pt-1">
          <h2 className="text-base font-extrabold pg-text-aurora flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-cyan-300" />
            Current Volatile Session State
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-1 text-xs text-slate-200">
            <div>
              <strong className="text-cyan-300">Operator:</strong>{' '}
              {userSession.displayName} ({userSession.maskedPhone})
            </div>
            <div>
              <strong className="text-cyan-300">Session Token:</strong>{' '}
              <code className="font-mono text-amber-200">{userSession.sessionId}</code>
            </div>
            <div>
              <strong className="text-cyan-300">Document Buffer:</strong>{' '}
              {hasDocumentInMemory ? 'Loaded in RAM' : 'Empty'}
            </div>
            <div>
              <strong className="text-cyan-300">
                Active Detections / Pseudonym Map:
              </strong>{' '}
              {detectionsCount} / {pseudonymMappingCount} entries
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onRequestClearSession}
          className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:brightness-110 text-white font-bold text-sm shadow-lg shadow-rose-950/50 inline-flex items-center justify-center gap-2 transition cursor-pointer shrink-0"
        >
          <Trash2 className="w-4 h-4" />
          CLEAR SESSION DATA
        </button>
      </section>

      {lastCleanupResult && (
        <section className="rounded-2xl bg-emerald-500/15 border border-emerald-400/40 p-5 text-xs text-emerald-100 space-y-2">
          <div className="font-bold flex items-center gap-2 text-emerald-200">
            <CheckCircle2 className="w-4 h-4 text-emerald-300" />
            Last Session Cleanup Completed ({lastCleanupResult.clearedAt})
          </div>
          <ul className="list-disc pl-5 space-y-0.5">
            {lastCleanupResult.clearedItems.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
          <p className="text-emerald-200/85">{lastCleanupResult.disclaimer}</p>
        </section>
      )}

      {/* CSP & Honest Security Limitations */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-gradient-to-br from-[#081533]/90 to-[#111942]/90 border border-indigo-400/30 p-6 shadow-lg space-y-3">
          <h3 className="text-sm font-bold text-cyan-200">
            Enforced Content Security Policy (CSP)
          </h3>
          <pre className="p-3.5 rounded-xl bg-slate-950/90 border border-cyan-500/25 text-cyan-200 font-mono text-[11px] whitespace-pre-wrap break-all">
            {SECURITY_POLICY.cspPolicy}
          </pre>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-[#201417]/90 to-[#141733]/90 border border-amber-400/30 p-6 shadow-lg space-y-3">
          <h3 className="text-sm font-bold text-amber-200 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-300" />
            Honest Browser Security Limitations
          </h3>
          <ul className="space-y-2 text-xs text-slate-300">
            {SECURITY_POLICY.limitations.map((lim, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="text-amber-300 font-bold">•</span>
                <span>{lim}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
};
