import {
  decodeTextBuffer,
  readFileAsArrayBuffer,
  validateUploadedFile,
} from '../security/fileValidation';
import { UploadedFileMeta } from '../types';
import { sanitizePlainInput } from '../utils/sanitize';

export interface ProcessedTxtFile {
  ok: boolean;
  text: string;
  meta?: UploadedFileMeta;
  error?: string;
  warnings: string[];
}

export async function processTxtFile(
  file: File,
  maxFileSizeMB: number
): Promise<ProcessedTxtFile> {
  const validation = validateUploadedFile(file, maxFileSizeMB);
  if (!validation.valid || validation.fileType !== 'txt') {
    return {
      ok: false,
      text: '',
      error: validation.error || 'Invalid TXT file.',
      warnings: validation.warnings,
    };
  }

  try {
    const buffer = await readFileAsArrayBuffer(file);
    const decoded = decodeTextBuffer(buffer);
    if (!decoded.ok) {
      return {
        ok: false,
        text: '',
        error: decoded.error,
        warnings: validation.warnings,
      };
    }

    const sanitized = sanitizePlainInput(decoded.text);
    return {
      ok: true,
      text: sanitized,
      meta: {
        fileName: file.name,
        fileType: 'txt',
        fileSizeBytes: file.size,
        encoding: decoded.encoding,
        loadedAt: new Date().toISOString(),
      },
      warnings: validation.warnings,
    };
  } catch (err) {
    return {
      ok: false,
      text: '',
      error:
        err instanceof Error
          ? `Failed to read TXT file: ${err.message}`
          : 'Failed to read TXT file.',
      warnings: validation.warnings,
    };
  }
}
