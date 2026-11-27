import React, { useMemo } from 'react';
import { CATEGORY_METADATA } from '../engine/classifier';
import { Detection, RedactionSpan } from '../types';

interface HighlightSegment {
  text: string;
  detection?: Detection;
  span?: RedactionSpan;
}

interface OriginalHighlightPanelProps {
  text: string;
  detections: Detection[];
  selectedDetectionId: string | null;
  onSelectDetection: (det: Detection) => void;
}

/**
 * Safely renders original text with interactive PII highlights using React text nodes only.
 * Never uses dangerouslySetInnerHTML or raw HTML injection.
 */
export const OriginalHighlightPanel: React.FC<OriginalHighlightPanelProps> = ({
  text,
  detections,
  selectedDetectionId,
  onSelectDetection,
}) => {
  const segments = useMemo<HighlightSegment[]>(() => {
    if (!text) return [];
    const sorted = [...detections]
      .filter((d) => d.start >= 0 && d.end <= text.length && d.end > d.start)
      .sort((a, b) => a.start - b.start);

    const out: HighlightSegment[] = [];
    let cursor = 0;

    for (const det of sorted) {
      if (det.start < cursor) continue;
      if (det.start > cursor) {
        out.push({ text: text.slice(cursor, det.start) });
      }
      out.push({ text: text.slice(det.start, det.end), detection: det });
      cursor = det.end;
    }

    if (cursor < text.length) {
      out.push({ text: text.slice(cursor) });
    }
    return out;
  }, [text, detections]);

  if (!text) {
    return (
      <div className="h-full flex items-center justify-center text-sm text-sky-200/60 p-8 text-center">
        No document loaded. Paste text or upload a TXT/CSV file to begin inspection.
      </div>
    );
  }

  return (
    <pre className="whitespace-pre-wrap break-words font-mono text-xs sm:text-[13px] leading-6 text-slate-100 p-4">
      {segments.map((seg, idx) => {
        if (!seg.detection) {
          return <React.Fragment key={idx}>{seg.text}</React.Fragment>;
        }
        const det = seg.detection;
        const meta = CATEGORY_METADATA[det.category];
        const isActive = det.id === selectedDetectionId;
        const isMuted = !det.selected || det.excluded;

        return (
          <button
            key={det.id}
            type="button"
            onClick={() => onSelectDetection(det)}
            title={`${meta.label} (${det.validationStatus}) — Click to inspect or toggle`}
            className={`inline text-left font-mono rounded px-1 py-0.5 mx-0.5 transition cursor-pointer ${
              isMuted
                ? 'bg-slate-700/60 text-slate-400 line-through border-b border-slate-500'
                : meta.highlightClasses
            } ${isActive ? 'ring-2 ring-cyan-400 ring-offset-1 ring-offset-slate-900' : ''}`}
          >
            {seg.text}
          </button>
        );
      })}
    </pre>
  );
};

interface SanitizedPreviewPanelProps {
  text: string;
  spans: RedactionSpan[];
  remainingDetections?: Detection[];
}

export const SanitizedPreviewPanel: React.FC<SanitizedPreviewPanelProps> = ({
  text,
  spans,
  remainingDetections = [],
}) => {
  const segments = useMemo<HighlightSegment[]>(() => {
    if (!text) return [];
    // Highlight applied redaction spans (when available in plain text mode)
    // and highlight any remaining detectable PII found by Verification Engine!
    type Marker =
      | { start: number; end: number; kind: 'redacted'; span: RedactionSpan }
      | { start: number; end: number; kind: 'remaining'; detection: Detection };

    const markers: Marker[] = [];
    spans.forEach((s) => {
      if (s.sanitizedEnd > s.sanitizedStart && s.sanitizedEnd <= text.length) {
        markers.push({
          start: s.sanitizedStart,
          end: s.sanitizedEnd,
          kind: 'redacted',
          span: s,
        });
      }
    });
    remainingDetections.forEach((d) => {
      if (d.end > d.start && d.end <= text.length) {
        markers.push({
          start: d.start,
          end: d.end,
          kind: 'remaining',
          detection: d,
        });
      }
    });

    markers.sort((a, b) => a.start - b.start);

    const out: HighlightSegment[] = [];
    let cursor = 0;

    for (const m of markers) {
      if (m.start < cursor) continue;
      if (m.start > cursor) {
        out.push({ text: text.slice(cursor, m.start) });
      }
      if (m.kind === 'redacted') {
        out.push({ text: text.slice(m.start, m.end), span: m.span });
      } else {
        out.push({ text: text.slice(m.start, m.end), detection: m.detection });
      }
      cursor = m.end;
    }

    if (cursor < text.length) {
      out.push({ text: text.slice(cursor) });
    }
    return out;
  }, [text, spans, remainingDetections]);

  if (!text) {
    return (
      <div className="h-full flex items-center justify-center text-sm text-emerald-200/60 p-8 text-center">
        Sanitized output will appear here once scanned and processed.
      </div>
    );
  }

  return (
    <pre className="whitespace-pre-wrap break-words font-mono text-xs sm:text-[13px] leading-6 text-slate-100 p-4">
      {segments.map((seg, idx) => {
        if (seg.span) {
          return (
            <span
              key={`r_${idx}`}
              title={`Sanitized (${CATEGORY_METADATA[seg.span.category].shortLabel}, mode: ${seg.span.mode})`}
              className="inline rounded px-1 py-0.5 mx-0.5 bg-emerald-500/25 text-emerald-200 border-b-2 border-emerald-400 font-semibold"
            >
              {seg.text}
            </span>
          );
        }
        if (seg.detection) {
          return (
            <span
              key={`rem_${idx}`}
              title={`Remaining ${CATEGORY_METADATA[seg.detection.category].label} detected on verification re-scan`}
              className="inline rounded px-1 py-0.5 mx-0.5 bg-rose-500/30 text-rose-100 border-b-2 border-rose-400 font-semibold"
            >
              {seg.text}
            </span>
          );
        }
        return <React.Fragment key={idx}>{seg.text}</React.Fragment>;
      })}
    </pre>
  );
};
