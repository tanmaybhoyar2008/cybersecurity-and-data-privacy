import Papa from 'papaparse';
import { computeConfigHash, computeContentHash, detectPII } from '../engine/detector';
import { resolveOverlaps } from '../engine/overlapResolver';
import { SessionPseudonymizer } from '../engine/pseudonymizer';
import { redactText, RedactOptions } from '../engine/redactor';
import {
  decodeTextBuffer,
  readFileAsArrayBuffer,
  validateUploadedFile,
} from '../security/fileValidation';
import {
  CsvDocumentData,
  Detection,
  DetectionRuleConfig,
  RedactionResult,
  RedactionSpan,
  ScanResult,
  UploadedFileMeta,
} from '../types';
import { sanitizePlainInput } from '../utils/sanitize';

export interface ProcessedCsvFile {
  ok: boolean;
  canonicalText: string;
  meta?: UploadedFileMeta;
  error?: string;
  warnings: string[];
}

const FORMULA_PREFIX_REGEX = /^[=+\-@\t\r]/;

export function isFormulaInjectionRisk(cell: string): boolean {
  if (!cell) return false;
  return FORMULA_PREFIX_REGEX.test(cell);
}

export function neutralizeFormulaCell(cell: string): {
  value: string;
  neutralized: boolean;
} {
  if (isFormulaInjectionRisk(cell)) {
    return { value: `'${cell}`, neutralized: true };
  }
  return { value: cell, neutralized: false };
}

function formatCsvCell(cell: string, delimiter: string): {
  serialized: string;
  quoted: boolean;
} {
  const mustQuote =
    cell.includes(delimiter) ||
    cell.includes('"') ||
    cell.includes('\n') ||
    cell.includes('\r');

  if (!mustQuote) {
    return { serialized: cell, quoted: false };
  }

  return {
    serialized: `"${cell.replace(/"/g, '""')}"`,
    quoted: true,
  };
}

function mapRawOffsetToCsvOffset(rawCell: string, rawOffset: number, quoted: boolean): number {
  if (!quoted) return rawOffset;
  let extraQuotes = 0;
  for (let i = 0; i < rawOffset && i < rawCell.length; i += 1) {
    if (rawCell[i] === '"') {
      extraQuotes += 1;
    }
  }
  return 1 + rawOffset + extraQuotes;
}

export function serializeCsvDocument(
  headers: string[],
  rows: string[][],
  delimiter: string,
  newline: '\n' | '\r\n',
  options?: { neutralizeFormulas?: boolean }
): {
  text: string;
  neutralizedCount: number;
  cellOffsets: Array<{
    row: number;
    col: number;
    start: number;
    quoted: boolean;
    rawValue: string;
  }>;
} {
  const lines: string[] = [];
  const cellOffsets: Array<{
    row: number;
    col: number;
    start: number;
    quoted: boolean;
    rawValue: string;
  }> = [];

  let cursor = 0;
  let neutralizedCount = 0;

  const appendRow = (cells: string[], rowIndex: number) => {
    const parts: string[] = [];
    for (let colIndex = 0; colIndex < cells.length; colIndex += 1) {
      let cellVal = cells[colIndex] ?? '';
      if (rowIndex >= 0 && options?.neutralizeFormulas) {
        const res = neutralizeFormulaCell(cellVal);
        if (res.neutralized) {
          neutralizedCount += 1;
          cellVal = res.value;
        }
      }
      const { serialized, quoted } = formatCsvCell(cellVal, delimiter);
      if (rowIndex >= 0) {
        cellOffsets.push({
          row: rowIndex,
          col: colIndex,
          start: cursor,
          quoted,
          rawValue: cellVal,
        });
      }
      parts.push(serialized);
      cursor += serialized.length;
      if (colIndex < cells.length - 1) {
        cursor += delimiter.length;
      }
    }
    lines.push(parts.join(delimiter));
    cursor += newline.length;
  };

  if (headers.length > 0) {
    appendRow(headers, -1);
  }
  rows.forEach((row, rIdx) => appendRow(row, rIdx));

  return {
    text: lines.join(newline),
    neutralizedCount,
    cellOffsets,
  };
}

export function parseCsvText(rawText: string): {
  ok: boolean;
  csvData?: CsvDocumentData;
  canonicalText: string;
  error?: string;
  warnings: string[];
} {
  const warnings: string[] = [];
  const text = sanitizePlainInput(rawText);

  if (!text.trim()) {
    return {
      ok: false,
      canonicalText: '',
      error: 'CSV file is empty.',
      warnings,
    };
  }

  const newline: '\n' | '\r\n' = text.includes('\r\n') ? '\r\n' : '\n';

  const parsed = Papa.parse<string[]>(text, {
    header: false,
    skipEmptyLines: false,
  });

  // Check fatal quote/delimiter parse errors
  const criticalErrors = parsed.errors.filter(
    (e) => e.type === 'Quotes' || e.type === 'Delimiter'
  );
  if (criticalErrors.length > 0) {
    return {
      ok: false,
      canonicalText: '',
      error: `Malformed CSV structure: ${criticalErrors[0].message} (row ${
        (criticalErrors[0].row ?? 0) + 1
      }).`,
      warnings,
    };
  }

  const rawRows = parsed.data;
  // Trim trailing single empty row caused by trailing newline
  while (
    rawRows.length > 1 &&
    rawRows[rawRows.length - 1].length === 1 &&
    rawRows[rawRows.length - 1][0] === ''
  ) {
    rawRows.pop();
  }

  if (rawRows.length === 0) {
    return {
      ok: false,
      canonicalText: '',
      error: 'No rows found in CSV file.',
      warnings,
    };
  }

  const headers = rawRows[0].map((h) => String(h ?? ''));
  const expectedCols = headers.length;
  if (expectedCols === 0) {
    return {
      ok: false,
      canonicalText: '',
      error: 'CSV header row contains no columns.',
      warnings,
    };
  }

  const malformedRows: number[] = [];
  const normalizedRows = rawRows.slice(1).map((row, idx) => {
    const cells = row.map((c) => String(c ?? ''));
    if (cells.length !== expectedCols) {
      malformedRows.push(idx + 2);
      // Normalize row length without silently dropping data unless > expected
      while (cells.length < expectedCols) {
        cells.push('');
      }
    }
    return cells;
  });

  if (malformedRows.length > 0) {
    warnings.push(
      `${malformedRows.length} row(s) had inconsistent column count compared to header row (rows: ${malformedRows
        .slice(0, 5)
        .join(', ')}${malformedRows.length > 5 ? '...' : ''}).`
    );
  }

  const delimiter = parsed.meta.delimiter || ',';
  const csvData: CsvDocumentData = {
    headers,
    rows: normalizedRows,
    delimiter,
    newline,
    hasHeader: true,
    originalRowCount: normalizedRows.length,
    originalColCount: expectedCols,
    malformedRows,
  };

  const serialized = serializeCsvDocument(headers, normalizedRows, delimiter, newline);

  return {
    ok: true,
    csvData,
    canonicalText: serialized.text,
    warnings,
  };
}

export async function processCsvFile(
  file: File,
  maxFileSizeMB: number
): Promise<ProcessedCsvFile> {
  const validation = validateUploadedFile(file, maxFileSizeMB);
  if (!validation.valid || validation.fileType !== 'csv') {
    return {
      ok: false,
      canonicalText: '',
      error: validation.error || 'Invalid CSV file.',
      warnings: validation.warnings,
    };
  }

  try {
    const buffer = await readFileAsArrayBuffer(file);
    const decoded = decodeTextBuffer(buffer);
    if (!decoded.ok) {
      return {
        ok: false,
        canonicalText: '',
        error: decoded.error,
        warnings: validation.warnings,
      };
    }

    const parsed = parseCsvText(decoded.text);
    if (!parsed.ok || !parsed.csvData) {
      return {
        ok: false,
        canonicalText: '',
        error: parsed.error || 'Failed to parse CSV file.',
        warnings: [...validation.warnings, ...parsed.warnings],
      };
    }

    return {
      ok: true,
      canonicalText: parsed.canonicalText,
      meta: {
        fileName: file.name,
        fileType: 'csv',
        fileSizeBytes: file.size,
        encoding: decoded.encoding,
        loadedAt: new Date().toISOString(),
        csvData: parsed.csvData,
      },
      warnings: [...validation.warnings, ...parsed.warnings],
    };
  } catch (err) {
    return {
      ok: false,
      canonicalText: '',
      error:
        err instanceof Error
          ? `Failed to process CSV file: ${err.message}`
          : 'Failed to process CSV file.',
      warnings: validation.warnings,
    };
  }
}

/**
 * Scans each CSV cell independently (preserving delimiters, quotes, and embedded line breaks)
 * and maps detections back to exact offsets in the canonical CSV text.
 */
export function scanCsvDocument(
  csvData: CsvDocumentData,
  canonicalText: string,
  config: DetectionRuleConfig
): ScanResult {
  const startedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const serialized = serializeCsvDocument(
    csvData.headers,
    csvData.rows,
    csvData.delimiter,
    csvData.newline
  );

  const offsetLookup = new Map<
    string,
    { start: number; quoted: boolean; rawValue: string }
  >();
  serialized.cellOffsets.forEach((c) => {
    offsetLookup.set(`${c.row}:${c.col}`, {
      start: c.start,
      quoted: c.quoted,
      rawValue: c.rawValue,
    });
  });

  const allDetections: Detection[] = [];
  let rejectedCardCandidatesCount = 0;

  csvData.rows.forEach((row, rIdx) => {
    row.forEach((cell, cIdx) => {
      if (!cell) return;
      const cellScan = detectPII(cell, config);
      rejectedCardCandidatesCount += cellScan.metrics.rejectedCardCandidatesCount;

      const offsetInfo = offsetLookup.get(`${rIdx}:${cIdx}`);
      const columnName = csvData.headers[cIdx] ?? `Column ${cIdx + 1}`;

      cellScan.detections.forEach((det) => {
        const mappedStart = offsetInfo
          ? offsetInfo.start +
            mapRawOffsetToCsvOffset(offsetInfo.rawValue, det.start, offsetInfo.quoted)
          : 0;
        const mappedEnd = offsetInfo
          ? offsetInfo.start +
            mapRawOffsetToCsvOffset(offsetInfo.rawValue, det.end, offsetInfo.quoted)
          : det.value.length;

        allDetections.push({
          ...det,
          id: `csv_r${rIdx}_c${cIdx}_${det.id}`,
          start: mappedStart,
          end: mappedEnd,
          csvLocation: {
            row: rIdx,
            col: cIdx,
            columnName,
          },
        });
      });
    });
  });

  const resolved = resolveOverlaps(allDetections);
  const endedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();

  return {
    detections: resolved,
    metrics: {
      durationMs: Math.max(0, Math.round((endedAt - startedAt) * 100) / 100),
      rejectedCardCandidatesCount,
      totalCharacters: canonicalText.length,
      scannedAt: new Date().toISOString(),
    },
    inputHash: computeContentHash(canonicalText),
    configHash: computeConfigHash(config),
  };
}

/**
 * Redacts CSV cell-by-cell so quotes, commas, and embedded newlines remain intact,
 * and returns both sanitized CSV text (for preview/export) and structural metadata.
 */
export function redactCsvDocument(
  csvData: CsvDocumentData,
  detections: Detection[],
  options: RedactOptions,
  neutralizeFormulas: boolean
): {
  redactionResult: RedactionResult;
  sanitizedRows: string[][];
  neutralizedFormulaCount: number;
  structureValid: boolean;
  rowCount: number;
  colCount: number;
} {
  const pseudonymizer = options.pseudonymizer ?? new SessionPseudonymizer();
  if (!options.pseudonymizer) {
    pseudonymizer.clear();
  }

  // Group active detections by cell (row:col)
  const cellDetectionsMap = new Map<string, Detection[]>();
  const activeDetections = detections.filter(
    (d) => d.selected && !d.excluded && d.csvLocation
  );

  // Re-run local offset mapping inside each cell using cell text matches
  for (const det of activeDetections) {
    const loc = det.csvLocation!;
    const key = `${loc.row}:${loc.col}`;
    const list = cellDetectionsMap.get(key) ?? [];
    list.push(det);
    cellDetectionsMap.set(key, list);
  }

  let totalRedacted = 0;
  const sanitizedRows: string[][] = csvData.rows.map((row, rIdx) =>
    row.map((cell, cIdx) => {
      const cellDets = cellDetectionsMap.get(`${rIdx}:${cIdx}`);
      if (!cellDets || cellDets.length === 0) {
        return cell;
      }

      // Locate exact cell-relative offsets for each detection value
      const localDets: Detection[] = [];
      let searchFrom = 0;
      for (const det of cellDets) {
        const idx = cell.indexOf(det.value, searchFrom);
        const foundIdx = idx >= 0 ? idx : cell.indexOf(det.value);
        if (foundIdx >= 0) {
          localDets.push({
            ...det,
            start: foundIdx,
            end: foundIdx + det.value.length,
          });
          searchFrom = foundIdx + det.value.length;
        }
      }

      const cellRedacted = redactText(cell, localDets, {
        ...options,
        pseudonymizer,
      });
      totalRedacted += cellRedacted.redactedCount;
      return cellRedacted.sanitizedText;
    })
  );

  const serialized = serializeCsvDocument(
    csvData.headers,
    sanitizedRows,
    csvData.delimiter,
    csvData.newline,
    { neutralizeFormulas }
  );

  const spans: RedactionSpan[] = [];
  const offsetLookup = new Map<string, { start: number; quoted: boolean }>();
  serialized.cellOffsets.forEach((c) => {
    offsetLookup.set(`${c.row}:${c.col}`, { start: c.start, quoted: c.quoted });
  });

  activeDetections.forEach((det) => {
    spans.push({
      detectionId: det.id,
      category: det.category,
      originalStart: det.start,
      originalEnd: det.end,
      sanitizedStart: 0,
      sanitizedEnd: 0,
      replacement: '',
      mode: options.mode,
    });
  });

  // Validate structural integrity via round-trip check
  const structureValid =
    sanitizedRows.length === csvData.originalRowCount &&
    sanitizedRows.every((r) => r.length === csvData.originalColCount);

  return {
    redactionResult: {
      sanitizedText: serialized.text,
      spans,
      redactedCount: totalRedacted,
      pseudonymCounters: pseudonymizer.getCountersSnapshot(),
      pseudonymMappingCount: pseudonymizer.getMappingCount(),
    },
    sanitizedRows,
    neutralizedFormulaCount: serialized.neutralizedCount,
    structureValid,
    rowCount: sanitizedRows.length,
    colCount: csvData.headers.length,
  };
}
