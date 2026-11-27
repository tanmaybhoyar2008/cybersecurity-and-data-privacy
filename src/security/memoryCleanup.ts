import { SessionPseudonymizer } from '../engine/pseudonymizer';

export interface SessionCleanupResult {
  clearedAt: string;
  clearedItems: string[];
  disclaimer: string;
}

export interface CleanupTargets {
  pseudonymizer?: SessionPseudonymizer | null;
  terminateWorker?: () => void;
  resetState: () => void;
}

/**
 * Releases all volatile in-memory references to original text, sanitized text,
 * detections, pseudonym mappings, uploaded file metadata, and worker state.
 */
export function performSessionMemoryCleanup(
  targets: CleanupTargets
): SessionCleanupResult {
  const clearedItems: string[] = [];

  if (targets.pseudonymizer) {
    targets.pseudonymizer.clear();
    clearedItems.push('Pseudonymization mapping table & category counters');
  }

  if (targets.terminateWorker) {
    targets.terminateWorker();
    clearedItems.push('Web Worker scanning instance & queued messages');
  }

  targets.resetState();
  clearedItems.push(
    'Original document text & uploaded file buffers',
    'Sanitized output & undo/redo history',
    'PII detection results & verification state'
  );

  // Clear browser sessionStorage defensively (should already be empty)
  try {
    window.sessionStorage.clear();
  } catch {
    // Ignore storage restrictions
  }

  return {
    clearedAt: new Date().toISOString(),
    clearedItems,
    disclaimer:
      'All JavaScript application references have been released for garbage collection. Note: Browser-managed JavaScript engines cannot guarantee immediate physical RAM overwriting.',
  };
}
