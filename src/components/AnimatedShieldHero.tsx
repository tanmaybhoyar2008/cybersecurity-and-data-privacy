import React from 'react';
import { Lock, ShieldCheck, Sparkles } from 'lucide-react';

interface AnimatedShieldHeroProps {
  compact?: boolean;
}

/**
 * Realistic multi-ring SVG + CSS radar vault shield representing
 * PrivacyGuard's active local scanning, checksum verification, and memory isolation.
 */
export const AnimatedShieldHero: React.FC<AnimatedShieldHeroProps> = ({
  compact = false,
}) => {
  return (
    <div
      aria-hidden="true"
      className={`relative flex items-center justify-center select-none ${
        compact ? 'w-48 h-48' : 'w-60 h-60 sm:w-68 sm:h-68'
      }`}
    >
      {/* Breathing aurora glow */}
      <div className="absolute inset-4 rounded-full bg-gradient-to-tr from-cyan-400/35 via-fuchsia-500/25 to-emerald-400/35 blur-2xl pg-breathe" />

      {/* Realistic Degree-Tick Radar Compass SVG */}
      <svg
        className="absolute inset-0 w-full h-full pg-orbit opacity-65"
        viewBox="0 0 200 200"
        fill="none"
      >
        <circle
          cx="100"
          cy="100"
          r="94"
          stroke="rgba(56, 189, 248, 0.35)"
          strokeWidth="1"
          strokeDasharray="3 7"
        />
        <circle
          cx="100"
          cy="100"
          r="80"
          stroke="rgba(232, 121, 249, 0.35)"
          strokeWidth="1"
          strokeDasharray="16 8"
        />
        <line x1="100" y1="2" x2="100" y2="12" stroke="#38bdf8" strokeWidth="2" />
        <line x1="100" y1="188" x2="100" y2="198" stroke="#e879f9" strokeWidth="2" />
        <line x1="2" y1="100" x2="12" y2="100" stroke="#34d399" strokeWidth="2" />
        <line x1="188" y1="100" x2="198" y2="100" stroke="#fbbf24" strokeWidth="2" />
      </svg>

      {/* Outer rotating cyber ring with glowing orbiting nodes */}
      <div className="absolute inset-2 rounded-full border-2 border-dashed border-cyan-300/45 pg-orbit">
        <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-cyan-300 shadow-lg shadow-cyan-400/90" />
        <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-fuchsia-400 shadow-lg shadow-fuchsia-400/90" />
      </div>

      {/* Inner counter-rotating ring */}
      <div className="absolute inset-7 rounded-full border border-emerald-300/50 pg-orbit-reverse">
        <span className="absolute top-1/2 -right-1.5 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-emerald-300 shadow-lg shadow-emerald-400/90" />
        <span className="absolute top-1/2 -left-1.5 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-amber-300 shadow-lg shadow-amber-400/90" />
      </div>

      {/* Expanding radar pulse waves */}
      <div className="absolute inset-10 rounded-full border border-sky-300/65 pg-radar-ring" />
      <div className="absolute inset-10 rounded-full border border-fuchsia-300/55 pg-radar-ring-delayed" />

      {/* Rising data-shield particles */}
      <span className="absolute bottom-8 left-10 w-1.5 h-1.5 rounded-full bg-cyan-300 pg-particle-1" />
      <span className="absolute bottom-6 right-12 w-2 h-2 rounded-full bg-emerald-300 pg-particle-2" />
      <span className="absolute bottom-10 left-1/2 w-1.5 h-1.5 rounded-full bg-pink-300 pg-particle-3" />

      {/* Central floating Vault Core */}
      <div className="relative z-10 pg-float flex flex-col items-center justify-center">
        <div className="p-[2px] rounded-2xl pg-gradient-animated bg-gradient-to-br from-cyan-300 via-fuchsia-400 to-emerald-300 shadow-2xl shadow-cyan-950/70">
          <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-[#060f22] via-[#102854] to-[#1e1647] flex flex-col items-center justify-center relative overflow-hidden">
            <div className="absolute inset-x-0 top-0 h-7 bg-gradient-to-b from-cyan-400/40 to-transparent pg-scan-beam" />
            <ShieldCheck className="w-10 h-10 text-cyan-300 drop-shadow" />
            <span className="mt-1 text-[9px] font-extrabold tracking-widest uppercase pg-text-aurora">
              LOCAL VAULT
            </span>
          </div>
        </div>
      </div>

      {/* Floating telemetry pills */}
      <div className="absolute top-2 -left-2 px-2.5 py-1 rounded-full bg-slate-950/90 border border-cyan-400/45 text-[10px] font-bold text-cyan-200 flex items-center gap-1 shadow-lg pg-float">
        <Lock className="w-3 h-3 text-emerald-300" />
        RAM Only
      </div>
      <div className="absolute bottom-3 -right-2 px-2.5 py-1 rounded-full bg-slate-950/90 border border-fuchsia-400/45 text-[10px] font-bold text-pink-200 flex items-center gap-1 shadow-lg pg-float">
        <Sparkles className="w-3 h-3 text-amber-300" />
        Luhn + Regex
      </div>
    </div>
  );
};
