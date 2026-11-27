import React from 'react';

interface CyberBackgroundLayerProps {
  variant?: 'login' | 'workspace';
}

const SYNTHETIC_BG_TELEMETRY = [
  { tag: 'LUHN_TEST', text: '4532-0151-XXXX-0366 -> mod10=0 [PASS]', color: 'text-emerald-300' },
  { tag: 'IPV6_CHECK', text: '2001:db8:85a3::1 -> VALID_FORMAT', color: 'text-cyan-300' },
  { tag: 'PAN_SCAN', text: 'ABCDE1234F -> MASKED [REDACTED]', color: 'text-amber-300' },
  { tag: 'PSEUDONYM', text: 'aarav@example.com -> EMAIL_01 [RAM]', color: 'text-fuchsia-300' },
  { tag: 'STORAGE_AUDIT', text: 'sessionStorage=0 cookies=0 [CLEAN]', color: 'text-emerald-300' },
  { tag: 'CSP_POLICY', text: "connect-src 'self' object-src 'none'", color: 'text-sky-300' },
  { tag: 'CSV_GUARD', text: 'formula_neutralizer=ACTIVE [SAFE]', color: 'text-violet-300' },
  { tag: 'WORKER_CORE', text: 'scanner.worker.ts -> THREAD_READY', color: 'text-cyan-300' },
];

/**
 * Rich, aesthetic dark cybersecurity background layer shared across both the
 * Login Gate and the authenticated workspace. Strictly decorative and non-interactive.
 */
export const CyberBackgroundLayer: React.FC<CyberBackgroundLayerProps> = ({
  variant = 'workspace',
}) => {
  const isLogin = variant === 'login';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-0 select-none"
    >
      {/* Multi-color breathing aurora orbs */}
      <div className="absolute -top-32 -left-24 w-[30rem] h-[30rem] rounded-full bg-cyan-500/20 blur-3xl pg-breathe" />
      <div className="absolute top-1/4 -right-24 w-[32rem] h-[32rem] rounded-full bg-fuchsia-600/18 blur-3xl pg-breathe" />
      <div className="absolute -bottom-28 left-1/3 w-[28rem] h-[28rem] rounded-full bg-emerald-500/15 blur-3xl pg-float" />
      <div className="absolute top-2/3 left-10 w-72 h-72 rounded-full bg-indigo-500/20 blur-3xl pg-float" />

      {/* Fine Cyber Dot + Coordinate Grid */}
      <div
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(56, 189, 248, 0.45) 1px, transparent 0)',
          backgroundSize: '28px 28px',
        }}
      />

      {/* Sweeping Radar Scanner Cone in Deep Background */}
      <div
        className={`absolute ${
          isLogin ? 'top-16 left-1/4' : 'top-20 right-16'
        } w-[26rem] h-[26rem] rounded-full opacity-25`}
      >
        <div className="w-full h-full rounded-full border border-cyan-400/30 relative flex items-center justify-center">
          <div className="w-3/4 h-3/4 rounded-full border border-indigo-400/25 flex items-center justify-center">
            <div className="w-1/2 h-1/2 rounded-full border border-fuchsia-400/25" />
          </div>
          <div
            className="absolute inset-0 rounded-full pg-radar-sweep"
            style={{
              background:
                'conic-gradient(from 0deg, rgba(56,189,248,0.35) 0deg, rgba(232,121,249,0.12) 38deg, transparent 75deg)',
            }}
          />
        </div>
      </div>

      {/* Animated Cyber Circuit Pathways with Traveling Data Pulses */}
      <svg
        className="absolute inset-0 w-full h-full opacity-25"
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        fill="none"
      >
        <defs>
          <linearGradient id="pgCircuit1" x1="0" y1="0" x2="1440" y2="900" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#22d3ee" />
            <stop offset="50%" stopColor="#a855f7" />
            <stop offset="100%" stopColor="#34d399" />
          </linearGradient>
        </defs>
        <path
          d="M0 180 H280 L340 240 H720 L780 180 H1180 L1240 240 H1440"
          stroke="url(#pgCircuit1)"
          strokeWidth="1.5"
          className="pg-dash-flow"
        />
        <path
          d="M0 680 H360 L430 610 H890 L960 680 H1440"
          stroke="url(#pgCircuit1)"
          strokeWidth="1.5"
          className="pg-dash-flow"
        />
        <circle cx="340" cy="240" r="4" fill="#38bdf8" />
        <circle cx="780" cy="180" r="4" fill="#e879f9" />
        <circle cx="430" cy="610" r="4" fill="#34d399" />
        <circle cx="960" cy="680" r="4" fill="#fbbf24" />
      </svg>

      {/* Ambient Scrolling Synthetic Self-Test & Telemetry Stream (Soft Deep Layer) */}
      <div
        className={`hidden md:block absolute ${
          isLogin ? 'bottom-16 left-8' : 'bottom-6 right-8'
        } w-80 h-36 overflow-hidden rounded-xl border border-cyan-400/15 bg-slate-950/35 backdrop-blur-[2px] p-3 opacity-45`}
      >
        <div className="text-[9px] font-mono font-bold uppercase tracking-widest text-cyan-300/80 mb-1.5 flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 pg-animate-pulse" />
          Background Engine Diagnostics (Synthetic)
        </div>
        <div className="overflow-hidden h-24 relative">
          <div className="space-y-1.5 font-mono text-[10px] pg-matrix-scroll">
            {[...SYNTHETIC_BG_TELEMETRY, ...SYNTHETIC_BG_TELEMETRY].map(
              (item, idx) => (
                <div key={idx} className="flex items-center gap-2 truncate">
                  <span className={`font-bold ${item.color}`}>
                    [{item.tag}]
                  </span>
                  <span className="text-slate-300/85 truncate">{item.text}</span>
                </div>
              )
            )}
          </div>
        </div>
      </div>

      {/* Bottom Horizon Oscilloscope / Entropy Waveform */}
      <div className="absolute bottom-0 inset-x-0 h-20 overflow-hidden opacity-25">
        <svg
          className="w-[200%] h-full pg-wave-slide"
          viewBox="0 0 1600 100"
          preserveAspectRatio="none"
          fill="none"
        >
          <path
            d="M0 55 Q 100 15, 200 55 T 400 55 T 600 55 T 800 55 T 1000 55 T 1200 55 T 1400 55 T 1600 55"
            stroke="#22d3ee"
            strokeWidth="1.5"
          />
          <path
            d="M0 65 Q 100 95, 200 65 T 400 65 T 600 65 T 800 65 T 1000 65 T 1200 65 T 1400 65 T 1600 65"
            stroke="#e879f9"
            strokeWidth="1.2"
          />
        </svg>
      </div>
    </div>
  );
};
