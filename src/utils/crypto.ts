import { Detection } from '../types';

/**
 * Generates a volatile cryptographic session ID and SHA-256 fingerprint using Web Crypto API.
 * Falls back cleanly in non-secure or test environments without persisting anything.
 */
export async function createEphemeralSessionCredentials(
  name: string,
  phone: string
): Promise<{ sessionId: string; fingerprint: string }> {
  const bytes = new Uint8Array(8);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }

  const hex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
  const sessionId = `PG-${hex.slice(0, 4)}-${hex.slice(4, 8)}`;

  const payload = `${sessionId}:${name.trim()}:${phone.replace(/\D/g, '')}:${Date.now()}`;
  let fingerprint = hex;

  if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
    const encoded = new TextEncoder().encode(payload);
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    fingerprint = Array.from(new Uint8Array(digest))
      .slice(0, 12)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase();
  }

  return { sessionId, fingerprint };
}

export function clearDetectionSensitiveValues(detections: Detection[]): void {
  // Release array references
  detections.length = 0;
}
