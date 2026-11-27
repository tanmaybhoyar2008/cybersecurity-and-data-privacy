import React from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Loader2,
  ShieldAlert,
} from 'lucide-react';
import { VerificationState } from '../types';

interface VerificationBadgeProps {
  state: VerificationState;
  compact?: boolean;
}

const STATE_CONFIG: Record<
  VerificationState,
  {
    label: string;
    classes: string;
    icon: React.FC<{ className?: string }>;
  }
> = {
  NOT_SCANNED: {
    label: 'Not Scanned',
    classes: 'bg-slate-800/80 text-slate-200 border-slate-600',
    icon: Clock,
  },
  PROCESSING: {
    label: 'Processing...',
    classes: 'bg-sky-500/20 text-sky-200 border-sky-400/50',
    icon: Loader2,
  },
  VERIFICATION_FAILED: {
    label: 'Verification Failed',
    classes: 'bg-rose-500/25 text-rose-200 border-rose-400/50',
    icon: AlertOctagon,
  },
  REVIEW_REQUIRED: {
    label: 'Review Required',
    classes: 'bg-amber-500/25 text-amber-200 border-amber-400/50',
    icon: ShieldAlert,
  },
  VERIFIED_WITH_WARNINGS: {
    label: 'Verified with Warnings',
    classes: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
    icon: AlertTriangle,
  },
  VERIFIED: {
    label: 'Verified',
    classes: 'bg-emerald-500/25 text-emerald-200 border-emerald-400/50',
    icon: CheckCircle2,
  },
};

export const VerificationBadge: React.FC<VerificationBadgeProps> = ({
  state,
  compact = false,
}) => {
  const cfg = STATE_CONFIG[state];
  const Icon = cfg.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-semibold ${
        compact ? 'px-2.5 py-0.5 text-xs' : 'px-3 py-1 text-xs'
      } ${cfg.classes}`}
    >
      <Icon
        className={`w-3.5 h-3.5 ${
          state === 'PROCESSING' ? 'animate-spin' : ''
        }`}
      />
      <span>{cfg.label}</span>
    </span>
  );
};
