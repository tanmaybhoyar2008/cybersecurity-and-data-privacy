import { describe, expect, it } from 'vitest';
import { DEFAULT_RULE_CONFIG } from '../engine/detector';
import {
  neutralizeFormulaCell,
  parseCsvText,
  processCsvFile,
  redactCsvDocument,
  scanCsvDocument,
} from '../fileProcessing/csvProcessor';
import { processTxtFile } from '../fileProcessing/txtProcessor';
import { validateUploadedFile } from '../security/fileValidation';

describe('File Processing & CSV Integrity', () => {
  it('validates TXT/CSV extensions, empty files, oversized files, and invalid types', async () => {
    const emptyTxt = new File([''], 'empty.txt', { type: 'text/plain' });
    const emptyRes = await processTxtFile(emptyTxt, 5);
    expect(emptyRes.ok).toBe(false);

    const exeFile = new File(['MZ'], 'payload.exe', {
      type: 'application/octet-stream',
    });
    const invalidExt = validateUploadedFile(exeFile, 5);
    expect(invalidExt.valid).toBe(false);

    const bigFile = new File(['x'.repeat(2 * 1024 * 1024)], 'big.txt', {
      type: 'text/plain',
    });
    const tooBig = validateUploadedFile(bigFile, 1);
    expect(tooBig.valid).toBe(false);
  });

  it('processes valid UTF-8 TXT files cleanly', async () => {
    const txtFile = new File(['Email: aarav@example.com'], 'note.txt', {
      type: 'text/plain',
    });
    const res = await processTxtFile(txtFile, 10);
    expect(res.ok).toBe(true);
    expect(res.text).toBe('Email: aarav@example.com');
  });

  it('preserves CSV headers, row order, empty cells, quoted commas, and embedded newlines during redaction', async () => {
    const csvInput =
      'id,name,email,notes\n' +
      '1,"Verma, Rohan",rohan@example.com,"Line 1\nLine 2, kept"\n' +
      '2,,ananya@example.org,\n';

    const csvFile = new File([csvInput], 'customers.csv', { type: 'text/csv' });
    const parsedFile = await processCsvFile(csvFile, 10);
    expect(parsedFile.ok).toBe(true);
    expect(parsedFile.meta?.csvData?.originalRowCount).toBe(2);
    expect(parsedFile.meta?.csvData?.originalColCount).toBe(4);

    const csvData = parsedFile.meta!.csvData!;
    const scan = scanCsvDocument(csvData, parsedFile.canonicalText, DEFAULT_RULE_CONFIG);
    const redacted = redactCsvDocument(
      csvData,
      scan.detections,
      { mode: 'pseudonym' },
      true
    );

    expect(redacted.structureValid).toBe(true);
    expect(redacted.rowCount).toBe(2);
    expect(redacted.colCount).toBe(4);
    expect(redacted.sanitizedRows[0][2]).toBe('EMAIL_01');
    expect(redacted.sanitizedRows[1][1]).toBe(''); // empty cell preserved
    expect(redacted.sanitizedRows[0][3]).toContain('Line 1\nLine 2, kept');

    // Re-parse exported sanitized CSV to confirm structure remains valid
    const roundTrip = parseCsvText(redacted.redactionResult.sanitizedText);
    expect(roundTrip.ok).toBe(true);
    expect(roundTrip.csvData?.originalRowCount).toBe(2);
    expect(roundTrip.csvData?.originalColCount).toBe(4);
  });

  it('detects malformed CSV unclosed quotes and neutralizes CSV formula injection', () => {
    const malformed = parseCsvText('a,b\n"unclosed,123');
    expect(malformed.ok).toBe(false);

    expect(neutralizeFormulaCell('=CMD("calc")')).toEqual({
      value: '\'=CMD("calc")',
      neutralized: true,
    });
    expect(neutralizeFormulaCell('+1+1')).toEqual({
      value: "'+1+1",
      neutralized: true,
    });
    expect(neutralizeFormulaCell('safe value')).toEqual({
      value: 'safe value',
      neutralized: false,
    });
  });
});
