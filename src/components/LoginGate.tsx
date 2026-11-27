import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Cpu,
  EyeOff,
  FileCheck2,
  HardDrive,
  Lock,
  Phone,
  ShieldCheck,
  Sparkles,
  User,
  WifiOff,
} from 'lucide-react';
import { applyPartialMask } from '../engine/redactor';
import {
  isValidIndianPhone,
  isValidInternationalPhone,
} from '../engine/validators';
import { runLiveSelfTests } from '../security/liveSelfTest';
import { AnimatedShieldHero } from './AnimatedShieldHero';
import { CyberBackgroundLayer } from './CyberBackgroundLayer';

interface LoginGateProps {
  onAuthenticate: (
    name: string,
    phone: string
  ) => Promise<{ ok: boolean; error?: string }>;
  isOffline: boolean;
}

const LIVE_DEMO_TRANSFORMS = [
  {
    category: 'EMAIL',
    raw: 'aarav.sharma@example.co.in',
    masked: 'EMAIL_01',
    mode: 'Pseudonym',
    rawColor: 'bg-rose-500/20 border-rose-400/50 text-rose-200',
    maskedColor: 'bg-emerald-500/25 border-emerald-400/50 text-emerald-200',
    badge: 'bg-indigo-500/25 text-indigo-200 border-indigo-400/50',
  },
  {
    category: 'Luhn Card',
    raw: '4532-0151-1283-0366',
    masked: 'XXXX-XXXX-XXXX-0366',
    mode: 'Partial Mask',
    rawColor: 'bg-amber-500/20 border-amber-400/50 text-amber-200',
    maskedColor: 'bg-cyan-500/25 border-cyan-400/50 text-cyan-200',
    badge: 'bg-pink-500/25 text-pink-200 border-pink-400/50',
  },
  {
    category: 'Indian PAN',
    raw: 'ABCDE1234F',
    masked: '[REDACTED]',
    mode: 'Full Mask',
    rawColor: 'bg-orange-500/20 border-orange-400/50 text-orange-200',
    maskedColor: 'bg-teal-500/25 border-teal-400/50 text-teal-200',
    badge: 'bg-amber-500/25 text-amber-200 border-amber-400/50',
  },
  {
    category: 'Aadhaar Format',
    raw: '2345 6789 0123',
    masked: 'XXXX XXXX 0123',
    mode: 'Partial Mask',
    rawColor: 'bg-fuchsia-500/20 border-fuchsia-400/50 text-fuchsia-200',
    maskedColor: 'bg-emerald-500/25 border-emerald-400/50 text-emerald-200',
    badge: 'bg-emerald-500/25 text-emerald-200 border-emerald-400/50',
  },
];

export const LoginGate: React.FC<LoginGateProps> = ({
  onAuthenticate,
  isOffline,
}) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [ackLocalPolicy, setAckLocalPolicy] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [demoIdx, setDemoIdx] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setDemoIdx((prev) => (prev + 1) % LIVE_DEMO_TRANSFORMS.length);
    }, 2400);
    return () => clearInterval(timer);
  }, []);

  const trimmedPhone = phone.trim();
  const phoneLooksValid =
    trimmedPhone.length > 0 &&
    (isValidIndianPhone(trimmedPhone) || isValidInternationalPhone(trimmedPhone));

  const previewMaskedPhone = phoneLooksValid
    ? applyPartialMask('PHONE', trimmedPhone)
    : null;

  const activeDemo = LIVE_DEMO_TRANSFORMS[demoIdx];
  const selfTests = useMemo(() => runLiveSelfTests(), []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!ackLocalPolicy) {
      setError('Please confirm the zero-transmission local session notice.');
      return;
    }

    if (failedAttempts >= 6) {
      setError(
        'Too many invalid attempts in this tab. Please verify your name and phone format carefully.'
      );
      return;
    }

    setSubmitting(true);
    const res = await onAuthenticate(name, phone);
    setSubmitting(false);

    if (!res.ok) {
      setFailedAttempts((c) => c + 1);
      setError(res.error || 'Authentication validation failed.');
    }
  };

  const fillDemoCredentials = () => {
    setName('Aarav Mehta');
    setPhone('+91 98765 43210');
    setAckLocalPolicy(true);
    setError(null);
  };

  return (
    <div className="min-h-screen pg-gradient-animated bg-gradient-to-br from-[#040917] via-[#0e1b44] to-[#082442] text-slate-100 flex flex-col justify-between relative overflow-hidden">
      <CyberBackgroundLayer variant="login" />

      {/* Top status bar */}
      <header className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 py-5 flex items-center justify-between">
        <div className="flex items-center gap-3.5">
          <div className="relative w-12 h-12 flex items-center justify-center">
            <span
              aria-hidden="true"
              className="absolute inset-0 rounded-xl border border-cyan-300/60 pg-radar-ring"
            />
            <span
              aria-hidden="true"
              className="absolute inset-0 rounded-xl border border-fuchsia-300/40 pg-radar-ring-delayed"
            />
            <div className="relative w-11 h-11 rounded-xl bg-gradient-to-br from-cyan-500/35 via-blue-600/35 to-fuchsia-600/35 border border-cyan-300/50 flex items-center justify-center shadow-lg shadow-cyan-950/60">
              <ShieldCheck className="w-6 h-6 text-cyan-200" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl font-extrabold tracking-tight pg-text-aurora">
                PrivacyGuard
              </span>
              <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-gradient-to-r from-emerald-500/25 via-teal-500/25 to-cyan-500/25 text-emerald-200 border border-emerald-400/45">
                100% Client-Side
              </span>
            </div>
            <p className="text-xs font-medium text-cyan-200/85">
              Your Data. <span className="text-fuchsia-300">Your Privacy.</span>{' '}
              <span className="text-emerald-300">Your Control.</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          {isOffline ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/25 text-amber-200 border border-amber-400/45 shadow-sm">
              <WifiOff className="w-3.5 h-3.5" />
              Offline Ready Mode
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-900/75 text-cyan-200 border border-cyan-400/35 shadow-sm backdrop-blur-sm">
              <span className="w-2 h-2 rounded-full bg-emerald-400 pg-animate-pulse" />
              Zero Server Transmission
            </span>
          )}
        </div>
      </header>

      {/* Main Split Content */}
      <main className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 py-4 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left: Colorful Headline, Real-Life Animated Shield/Document Preview & Guarantees */}
        <section className="lg:col-span-7 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <div className="space-y-3 flex-1">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-cyan-500/20 via-fuchsia-500/20 to-amber-500/20 border border-cyan-300/40 text-xs font-bold shadow-sm">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span className="text-cyan-200">Detect.</span>
                <span className="text-fuchsia-200">Protect.</span>
                <span className="text-emerald-200">Verify.</span>
                <span className="text-amber-200">Share Safely.</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight leading-tight">
                <span className="text-white">Intelligent Browser-Based </span>
                <span className="pg-text-aurora">
                  PII Detection &amp; Sanitization
                </span>
              </h1>

              <p className="text-sky-100/85 text-sm sm:text-base leading-relaxed">
                Inspect <span className="text-cyan-300 font-semibold">resumes</span>,{' '}
                <span className="text-pink-300 font-semibold">support tickets</span>,{' '}
                <span className="text-emerald-300 font-semibold">clinical notes</span>, and{' '}
                <span className="text-amber-300 font-semibold">CSV spreadsheets</span>{' '}
                strictly inside your browser memory.
              </p>
            </div>

            <div className="shrink-0 mx-auto sm:mx-0">
              <AnimatedShieldHero compact />
            </div>
          </div>

          {/* Animated Real-Life Live Document Scanner Strip */}
          <div className="relative overflow-hidden rounded-2xl bg-slate-950/75 border border-cyan-400/35 p-4 shadow-2xl backdrop-blur-md">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-cyan-400/25 via-fuchsia-400/15 to-transparent pg-scan-beam"
            />
            <div className="flex items-center justify-between text-[11px] mb-2.5 flex-wrap gap-2">
              <span className="font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 pg-animate-pulse" />
                Live Real-Time Document Sanitization
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full border font-bold ${activeDemo.badge}`}
              >
                {activeDemo.category} • {activeDemo.mode}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3 font-mono text-xs sm:text-sm">
              <span
                className={`px-3 py-1.5 rounded-xl border line-through ${activeDemo.rawColor}`}
              >
                {activeDemo.raw}
              </span>
              <ArrowRight className="w-4 h-4 text-cyan-300 shrink-0 pg-animate-pulse" />
              <span
                className={`px-3 py-1.5 rounded-xl border font-bold shadow-sm ${activeDemo.maskedColor}`}
              >
                {activeDemo.masked}
              </span>
            </div>
          </div>

          {/* Colourful Feature Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="rounded-xl bg-slate-900/70 border border-cyan-400/35 hover:border-cyan-300/75 hover:-translate-y-0.5 p-4 flex items-start gap-3 transition duration-200">
              <div className="p-2 rounded-lg bg-cyan-500/20 text-cyan-300 shrink-0">
                <Cpu className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-cyan-200">
                  Zero Backend Processing
                </h2>
                <p className="text-xs text-slate-300 mt-1">
                  No APIs, no databases, no cloud uploads. Web Workers scan locally.
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-slate-900/70 border border-emerald-400/35 hover:border-emerald-300/75 hover:-translate-y-0.5 p-4 flex items-start gap-3 transition duration-200">
              <div className="p-2 rounded-lg bg-emerald-500/20 text-emerald-300 shrink-0">
                <EyeOff className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-emerald-200">
                  3 Redaction Strategies
                </h2>
                <p className="text-xs text-slate-300 mt-1">
                  Full masking, configurable partial masks, and consistent pseudonyms.
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-slate-900/70 border border-fuchsia-400/35 hover:border-fuchsia-300/75 hover:-translate-y-0.5 p-4 flex items-start gap-3 transition duration-200">
              <div className="p-2 rounded-lg bg-fuchsia-500/20 text-fuchsia-300 shrink-0">
                <FileCheck2 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-fuchsia-200">
                  Mandatory Verification Gate
                </h2>
                <p className="text-xs text-slate-300 mt-1">
                  Re-scans output and blocks export if unresolved PII remains.
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-slate-900/70 border border-amber-400/35 hover:border-amber-300/75 hover:-translate-y-0.5 p-4 flex items-start gap-3 transition duration-200">
              <div className="p-2 rounded-lg bg-amber-500/20 text-amber-300 shrink-0">
                <HardDrive className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-amber-200">
                  Zero Sensitive Storage
                </h2>
                <p className="text-xs text-slate-300 mt-1">
                  Details stay strictly in volatile RAM — never in localStorage or cookies.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Right: Dark Glassmorphic Animated Rainbow-Gradient Framed Login Card */}
        <section className="lg:col-span-5">
          <div className="p-[2px] rounded-2xl pg-gradient-animated bg-gradient-to-br from-cyan-400 via-fuchsia-500 to-emerald-400 shadow-2xl shadow-cyan-950/70">
            <div className="rounded-2xl bg-gradient-to-br from-[#081229]/95 via-[#101c42]/95 to-[#191340]/95 backdrop-blur-xl text-slate-100 p-6 sm:p-8 relative overflow-hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-12 -right-12 w-44 h-44 rounded-full bg-gradient-to-br from-cyan-500/25 to-fuchsia-500/25 blur-2xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-12 -left-10 w-40 h-40 rounded-full bg-gradient-to-tr from-emerald-500/20 to-sky-500/20 blur-2xl"
              />

              <div className="relative flex items-center justify-between mb-6">
                <div>
                  <span className="text-xs font-extrabold uppercase tracking-wider text-cyan-300">
                    Secured Local Vault Gate
                  </span>
                  <h2 className="text-2xl font-extrabold text-white mt-0.5">
                    Sign In to{' '}
                    <span className="pg-text-aurora">PrivacyGuard</span>
                  </h2>
                </div>
                <div className="relative w-12 h-12 flex items-center justify-center">
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 rounded-xl bg-fuchsia-400/25 pg-radar-ring"
                  />
                  <div className="relative w-11 h-11 rounded-xl bg-gradient-to-br from-cyan-500 via-indigo-600 to-fuchsia-600 text-white flex items-center justify-center shadow-lg">
                    <Lock className="w-5 h-5" />
                  </div>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="relative space-y-4" noValidate>
                <div>
                  <label
                    htmlFor="pg-login-name"
                    className="block text-sm font-bold text-cyan-200 mb-1.5"
                  >
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-cyan-300 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="pg-login-name"
                      type="text"
                      required
                      autoComplete="off"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Aarav Mehta"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-indigo-400/40 bg-slate-950/75 text-white placeholder:text-slate-400 text-sm focus:bg-slate-950 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/25 outline-none transition"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="pg-login-phone"
                    className="block text-sm font-bold text-fuchsia-200 mb-1.5"
                  >
                    Phone Number
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-fuchsia-300 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="pg-login-phone"
                      type="tel"
                      required
                      autoComplete="off"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="e.g. +91 98765 43210 or 9876543210"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-cyan-400/40 bg-slate-950/75 text-white placeholder:text-slate-400 text-sm focus:bg-slate-950 focus:border-fuchsia-400 focus:ring-2 focus:ring-fuchsia-400/25 outline-none transition"
                    />
                  </div>
                  {previewMaskedPhone && (
                    <p className="mt-1.5 text-xs text-emerald-300 font-medium flex items-center gap-1.5 pg-page-enter">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      Valid phone format — masked in workspace as{' '}
                      <code className="font-mono font-bold bg-emerald-500/20 text-emerald-200 border border-emerald-400/40 px-1.5 py-0.5 rounded">
                        {previewMaskedPhone}
                      </code>
                    </p>
                  )}
                </div>

                <label className="flex items-start gap-2.5 text-xs text-slate-300 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={ackLocalPolicy}
                    onChange={(e) => setAckLocalPolicy(e.target.checked)}
                    className="mt-0.5 rounded border-cyan-400/50 bg-slate-900 text-cyan-500 focus:ring-cyan-400"
                  />
                  <span>
                    I understand this session runs{' '}
                    <strong className="text-cyan-200">
                      100% locally in browser RAM
                    </strong>
                    . My name and phone number are masked after sign-in, bound to an
                    ephemeral Web Crypto token, and cleared on sign-out or Clear Session.
                  </span>
                </label>

                {error && (
                  <div
                    role="alert"
                    className="rounded-xl bg-rose-500/20 border border-rose-400/50 px-3.5 py-2.5 text-xs text-rose-200 flex items-start gap-2 pg-page-enter"
                  >
                    <AlertTriangle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="relative overflow-hidden w-full py-3 px-4 rounded-xl pg-gradient-animated bg-gradient-to-r from-cyan-500 via-blue-600 to-fuchsia-600 text-white font-bold text-sm shadow-lg shadow-cyan-950/50 hover:brightness-110 hover:-translate-y-0.5 flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60"
                >
                  <span aria-hidden="true" className="absolute inset-0 pg-shimmer opacity-40" />
                  <ShieldCheck className="w-4 h-4 relative" />
                  <span className="relative">
                    {submitting
                      ? 'Deriving Local Session Key...'
                      : 'Open Secured Workspace'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={fillDemoCredentials}
                  className="w-full py-2.5 px-4 rounded-xl border border-indigo-400/40 bg-indigo-500/15 hover:bg-indigo-500/25 text-cyan-200 font-bold text-xs transition cursor-pointer"
                >
                  Use Synthetic Demo Details (Aarav Mehta)
                </button>
              </form>

              <div className="mt-5 pt-4 border-t border-slate-700/80 space-y-2.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-cyan-300 flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-emerald-300" />
                    Live Boot Self-Test:{' '}
                    <strong className="text-emerald-300">
                      {selfTests.passedCount}/{selfTests.totalCount} PASS
                    </strong>
                  </span>
                  <span className="text-emerald-300 font-bold">
                    No Cookies • No Analytics
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {selfTests.checks.map((chk) => (
                    <span
                      key={chk.id}
                      title={`${chk.detail} (${chk.durationMs} ms)`}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono bg-slate-950/75 border border-emerald-400/35 text-emerald-200"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      {chk.name.split(' ')[0]} {chk.durationMs}ms
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 py-4 text-center sm:text-left text-xs text-sky-200/80 flex flex-col sm:flex-row items-center justify-between gap-2">
        <span>
          PrivacyGuard Client-Side Privacy Platform — Zero Server Data Processing
        </span>
        <span className="text-slate-300/80">
          Note: Browser apps cannot defend against compromised OS or malicious extensions.
        </span>
      </footer>
    </div>
  );
};

