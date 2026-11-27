/**
 * Sanitizes untrusted strings for safe plain-text display and prevents HTML/script injection.
 * React escapes text nodes by default; this helper additionally strips control characters
 * and normalizes unsafe inputs before state storage.
 */
export function sanitizePlainInput(raw: string): string {
  // Remove NULL bytes and non-printable ASCII control chars except tab/newline/CR
  return raw.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
}

export function sanitizeDisplayLabel(raw: string, maxLength = 80): string {
  return raw
    .replace(/[<>`]/g, '')
    .replace(/[\x00-\x1F\x7F]/g, '')
    .trim()
    .slice(0, maxLength);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
