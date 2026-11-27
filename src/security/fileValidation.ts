export interface FileValidationResult {
  valid: boolean;
  fileType?: 'txt' | 'csv';
  error?: string;
  warnings: string[];
}

const ALLOWED_EXTENSIONS = new Set(['txt', 'csv']);

const ALLOWED_MIME_TYPES: Record<'txt' | 'csv', Set<string>> = {
  txt: new Set(['text/plain', '']),
  csv: new Set([
    'text/csv',
    'application/csv',
    'application/vnd.ms-excel',
    'text/plain',
    '',
  ]),
};

export function getFileExtension(fileName: string): string {
  const idx = fileName.lastIndexOf('.');
  if (idx < 0 || idx === fileName.length - 1) return '';
  return fileName.slice(idx + 1).toLowerCase();
}

export function sanitizeOutputFilename(
  originalName: string | undefined,
  fileType: 'txt' | 'csv'
): string {
  const fallback = `document.${fileType}`;
  const raw = (originalName || fallback).trim();
  const withoutPath = raw.replace(/^.*[\\/]/, '');
  const base = withoutPath.replace(/\.[^.]+$/, '');
  const safeBase = base
    .replace(/[^A-Za-z0-9._-]/g, '_')
    .replace(/_{2,}/g, '_')
    .replace(/^[._-]+/, '')
    .slice(0, 80);
  const finalBase = safeBase || 'document';
  return `sanitized_${finalBase}.${fileType}`;
}

export function validateUploadedFile(
  file: Pick<File, 'name' | 'size' | 'type'>,
  maxFileSizeMB: number
): FileValidationResult {
  const warnings: string[] = [];

  if (!file || !file.name) {
    return { valid: false, error: 'No valid file reference provided.', warnings };
  }

  const ext = getFileExtension(file.name);
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    return {
      valid: false,
      error: `Unsupported file type ".${ext || 'unknown'}". Only .txt and .csv files are supported in this release.`,
      warnings,
    };
  }

  const fileType = ext as 'txt' | 'csv';
  const normalizedMime = (file.type || '').toLowerCase().split(';')[0].trim();

  if (normalizedMime && !ALLOWED_MIME_TYPES[fileType].has(normalizedMime)) {
    return {
      valid: false,
      error: `MIME type "${normalizedMime}" does not match .${fileType} file expectations.`,
      warnings,
    };
  }

  if (!normalizedMime) {
    warnings.push(
      'Browser did not supply a MIME type; validated using file extension and content checks.'
    );
  }

  if (file.size === 0) {
    return {
      valid: false,
      error: 'The selected file is empty (0 bytes).',
      warnings,
    };
  }

  const maxBytes = Math.max(1, maxFileSizeMB) * 1024 * 1024;
  if (file.size > maxBytes) {
    return {
      valid: false,
      error: `File size (${(file.size / (1024 * 1024)).toFixed(2)} MB) exceeds the configured ${maxFileSizeMB} MB limit.`,
      warnings,
    };
  }

  return { valid: true, fileType, warnings };
}

export async function readFileAsArrayBuffer(file: Blob): Promise<ArrayBuffer> {
  if (typeof file.arrayBuffer === 'function') {
    return file.arrayBuffer();
  }
  return new Promise<ArrayBuffer>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (reader.result instanceof ArrayBuffer) {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read file as ArrayBuffer.'));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error('FileReader failed.'));
    reader.readAsArrayBuffer(file);
  });
}

/**
 * Decodes raw file bytes as UTF-8 (handling UTF-8 BOM and rejecting binary payloads).
 */
export function decodeTextBuffer(buffer: ArrayBuffer): {
  ok: boolean;
  text: string;
  encoding: string;
  error?: string;
} {
  const bytes = new Uint8Array(buffer);
  if (bytes.length === 0) {
    return { ok: false, text: '', encoding: 'utf-8', error: 'File contains 0 bytes.' };
  }

  // Reject obvious binary files (NULL bytes or excessive control characters)
  let nullCount = 0;
  let controlCount = 0;
  const sampleLen = Math.min(bytes.length, 8192);
  for (let i = 0; i < sampleLen; i += 1) {
    const b = bytes[i];
    if (b === 0) nullCount += 1;
    if (b < 32 && b !== 9 && b !== 10 && b !== 13) controlCount += 1;
  }

  if (nullCount > 0 || controlCount > sampleLen * 0.05) {
    return {
      ok: false,
      text: '',
      encoding: 'binary',
      error:
        'File appears to contain binary or corrupted control bytes rather than valid UTF-8 text.',
    };
  }

  let encoding = 'UTF-8';
  let slice = bytes;

  // Strip UTF-8 BOM if present
  if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    slice = bytes.subarray(3);
    encoding = 'UTF-8 (BOM)';
  }

  try {
    const decoder = new TextDecoder('utf-8', { fatal: false });
    const text = decoder.decode(slice);
    if (!text.trim()) {
      return {
        ok: false,
        text: '',
        encoding,
        error: 'File contains only whitespace and no scannable text.',
      };
    }
    return { ok: true, text, encoding };
  } catch {
    return {
      ok: false,
      text: '',
      encoding,
      error: 'Unable to decode file content using UTF-8.',
    };
  }
}
