import { CATEGORY_PRIORITY } from './classifier';
import { Detection } from '../types';

/**
 * Resolves exact duplicates and overlapping detections deterministically.
 * Higher category priority wins; ties break by longer span, then earlier offset.
 */
export function resolveOverlaps(candidates: Detection[]): Detection[] {
  if (candidates.length <= 1) {
    return [...candidates];
  }

  // First remove exact duplicate (start, end, category)
  const seen = new Set<string>();
  const unique: Detection[] = [];

  for (const item of candidates) {
    if (item.end <= item.start) continue;
    const key = `${item.start}:${item.end}:${item.category}`;
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(item);
    }
  }

  // Sort by priority DESC, span length DESC, start ASC
  const ranked = [...unique].sort((a, b) => {
    const priorityDiff =
      CATEGORY_PRIORITY[b.category] - CATEGORY_PRIORITY[a.category];
    if (priorityDiff !== 0) return priorityDiff;

    const lenDiff = b.end - b.start - (a.end - a.start);
    if (lenDiff !== 0) return lenDiff;

    return a.start - b.start;
  });

  const accepted: Detection[] = [];

  for (const candidate of ranked) {
    const overlaps = accepted.some(
      (existing) =>
        candidate.start < existing.end && candidate.end > existing.start
    );
    if (!overlaps) {
      accepted.push(candidate);
    }
  }

  return accepted.sort((a, b) => a.start - b.start);
}
