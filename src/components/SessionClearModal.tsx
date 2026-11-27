import React from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';

interface SessionClearModalProps {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const SessionClearModal: React.FC<SessionClearModalProps> = ({
  open,
  onCancel,
  onConfirm,
}) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="clear-session-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
    >
      <div className="w-full max-w-md rounded-2xl bg-gradient-to-br from-[#08132b] via-[#101c42] to-[#1a133d] border border-rose-400/40 shadow-2xl p-6 text-slate-100 pg-page-enter">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-300 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="clear-session-title"
                className="text-base font-bold text-white"
              >
                Clear Active Session Data?
              </h2>
              <p className="text-xs text-rose-200/80">
                Immediate volatile memory cleanup
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close dialog"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-4 space-y-2 text-xs sm:text-sm text-slate-300">
          <p>This action will immediately clear all volatile references to:</p>
          <ul className="list-disc pl-5 space-y-1 text-xs text-sky-200/85">
            <li>Original pasted text and uploaded TXT/CSV buffers</li>
            <li>Sanitized document output and undo/redo history</li>
            <li>PII detections, verification reports, and pseudonym tables</li>
            <li>Active Web Worker scanning state</li>
          </ul>
          <p className="rounded-lg bg-slate-950/60 border border-slate-700 p-2.5 text-[11px] text-slate-400">
            Note: JavaScript engines manage garbage collection automatically;
            browser apps cannot guarantee immediate physical RAM overwriting.
          </p>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl border border-slate-600 bg-slate-800/80 hover:bg-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:brightness-110 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear Session Now
          </button>
        </div>
      </div>
    </div>
  );
};
