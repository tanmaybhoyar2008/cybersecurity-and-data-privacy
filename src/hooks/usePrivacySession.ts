import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  computeConfigHash,
  computeContentHash,
  DEFAULT_RULE_CONFIG,
  detectPII,
} from '../engine/detector';
import { SessionPseudonymizer } from '../engine/pseudonymizer';
import {
  DEFAULT_PARTIAL_MASK_PREFS,
  applyPartialMask,
  redactText,
} from '../engine/redactor';
import {
  isValidIndianPhone,
  isValidInternationalPhone,
} from '../engine/validators';
import {
  parseCsvText,
  processCsvFile,
  redactCsvDocument,
  scanCsvDocument,
} from '../fileProcessing/csvProcessor';
import {
  exportAuditReportJson,
  exportAuditReportPdf,
  exportSanitizedDocument,
} from '../fileProcessing/exportManager';
import { processTxtFile } from '../fileProcessing/txtProcessor';
import { buildAuditReport } from '../security/auditReport';
import {
  performSessionMemoryCleanup,
  SessionCleanupResult,
} from '../security/memoryCleanup';
import { ALLOWED_PREFERENCES_STORAGE_KEY } from '../security/securityPolicy';
import { verifySanitizedOutput } from '../security/verifier';
import {
  AppSettings,
  AuditReportData,
  Detection,
  PIICategory,
  RedactionHistoryEntry,
  RedactionMode,
  RedactionResult,
  ScanResult,
  UploadedFileMeta,
  UserSessionProfile,
  VerificationReport,
} from '../types';
import { createEphemeralSessionCredentials } from '../utils/crypto';
import { SyntheticSample } from '../utils/sampleData';
import { sanitizeDisplayLabel, sanitizePlainInput } from '../utils/sanitize';
import type { WorkerScanResponse } from '../workers/scanner.worker';

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'midnight-vault',
  defaultRedactionMode: 'full',
  customFullMaskLabel: '[REDACTED]',
  partialMaskPrefs: { ...DEFAULT_PARTIAL_MASK_PREFS },
  maxFileSizeMB: 10,
  autoClearOnUnload: true,
  neutralizeCsvFormulas: true,
  rules: {
    enabledCategories: { ...DEFAULT_RULE_CONFIG.enabledCategories },
    allowInternationalPhones: true,
    contextualConfidenceOnly: false,
  },
};

function loadInitialSettings(): AppSettings {
  try {
    const raw = window.localStorage.getItem(ALLOWED_PREFERENCES_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      partialMaskPrefs: {
        ...DEFAULT_PARTIAL_MASK_PREFS,
        ...(parsed.partialMaskPrefs ?? {}),
      },
      rules: {
        ...DEFAULT_RULE_CONFIG,
        ...(parsed.rules ?? {}),
        enabledCategories: {
          ...DEFAULT_RULE_CONFIG.enabledCategories,
          ...(parsed.rules?.enabledCategories ?? {}),
        },
      },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function usePrivacySession() {
  // Ephemeral authentication state (RAM only — never persisted)
  const [userSession, setUserSession] = useState<UserSessionProfile | null>(null);

  // Non-sensitive UI preferences
  const [settings, setSettings] = useState<AppSettings>(loadInitialSettings);

  // Sensitive working state (strictly in volatile memory)
  const [originalText, setOriginalText] = useState<string>('');
  const [fileMeta, setFileMeta] = useState<UploadedFileMeta | null>(null);
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [detections, setDetections] = useState<Detection[]>([]);
  const [redactionMode, setRedactionModeState] = useState<RedactionMode>(
    () => loadInitialSettings().defaultRedactionMode
  );
  const [customFullMaskLabel, setCustomFullMaskLabel] = useState<string>(
    () => loadInitialSettings().customFullMaskLabel
  );
  const [redactionResult, setRedactionResult] = useState<RedactionResult | null>(null);
  const [sanitizedCsvMeta, setSanitizedCsvMeta] = useState<{
    rowCount: number;
    colCount: number;
    structureValid: boolean;
    error?: string;
  } | null>(null);
  const [csvFormulaCellsNeutralized, setCsvFormulaCellsNeutralized] = useState<number>(0);
  const [processingErrors, setProcessingErrors] = useState<string[]>([]);
  const [fileWarnings, setFileWarnings] = useState<string[]>([]);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [scanProgress, setScanProgress] = useState<number>(0);
  const [undoStack, setUndoStack] = useState<RedactionHistoryEntry[]>([]);
  const [redoStack, setRedoStack] = useState<RedactionHistoryEntry[]>([]);
  const [lastCleanupResult, setLastCleanupResult] =
    useState<SessionCleanupResult | null>(null);
  const [selectedDetectionId, setSelectedDetectionId] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<{
    type: 'success' | 'warning' | 'error' | 'info';
    text: string;
  } | null>(null);

  const pseudonymizerRef = useRef<SessionPseudonymizer>(new SessionPseudonymizer());
  const workerRef = useRef<Worker | null>(null);
  const workerReqIdRef = useRef<number>(0);

  // Persist ONLY non-sensitive UI preferences
  useEffect(() => {
    try {
      window.localStorage.setItem(
        ALLOWED_PREFERENCES_STORAGE_KEY,
        JSON.stringify(settings)
      );
    } catch {
      // Ignore storage restrictions
    }
  }, [settings]);

  const terminateWorker = useCallback(() => {
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
    }
  }, []);

  // Recompute redaction deterministically whenever detections/mode/settings change
  const computeRedaction = useCallback(
    (
      text: string,
      currentDetections: Detection[],
      mode: RedactionMode,
      label: string,
      meta: UploadedFileMeta | null,
      currentSettings: AppSettings
    ) => {
      if (!text) {
        setRedactionResult(null);
        setSanitizedCsvMeta(null);
        setCsvFormulaCellsNeutralized(0);
        return;
      }

      pseudonymizerRef.current.clear();

      if (meta?.fileType === 'csv' && meta.csvData) {
        const csvRedacted = redactCsvDocument(
          meta.csvData,
          currentDetections,
          {
            mode,
            customFullMaskLabel: label,
            partialMaskPrefs: currentSettings.partialMaskPrefs,
            pseudonymizer: pseudonymizerRef.current,
          },
          currentSettings.neutralizeCsvFormulas
        );
        setRedactionResult(csvRedacted.redactionResult);
        setCsvFormulaCellsNeutralized(csvRedacted.neutralizedFormulaCount);
        setSanitizedCsvMeta({
          rowCount: csvRedacted.rowCount,
          colCount: csvRedacted.colCount,
          structureValid: csvRedacted.structureValid,
        });
      } else {
        const res = redactText(text, currentDetections, {
          mode,
          customFullMaskLabel: label,
          partialMaskPrefs: currentSettings.partialMaskPrefs,
          pseudonymizer: pseudonymizerRef.current,
        });
        setRedactionResult(res);
        setCsvFormulaCellsNeutralized(0);
        setSanitizedCsvMeta(null);
      }
    },
    []
  );

  // Re-apply redactions automatically when detections, mode, label, or partial settings change
  useEffect(() => {
    if (!scanResult) {
      setRedactionResult(null);
      return;
    }
    computeRedaction(
      originalText,
      detections,
      redactionMode,
      customFullMaskLabel,
      fileMeta,
      settings
    );
  }, [
    originalText,
    detections,
    redactionMode,
    customFullMaskLabel,
    fileMeta,
    settings,
    scanResult,
    computeRedaction,
  ]);

  // Run PII detection (uses Web Worker for TXT/raw text, cell-level scan for CSV)
  const runScan = useCallback(
    async (
      targetText?: string,
      targetMeta?: UploadedFileMeta | null,
      overrideSettings?: AppSettings
    ) => {
      const textToScan = sanitizePlainInput(
        targetText !== undefined ? targetText : originalText
      );
      const activeMeta = targetMeta !== undefined ? targetMeta : fileMeta;
      const activeSettings = overrideSettings ?? settings;

      setProcessingErrors([]);
      setSelectedDetectionId(null);

      if (!textToScan.trim()) {
        setScanResult(null);
        setDetections([]);
        setRedactionResult(null);
        setSanitizedCsvMeta(null);
        setScanProgress(0);
        return;
      }

      setIsScanning(true);
      setScanProgress(5);

      try {
        // CSV documents use structural cell-by-cell scanner to preserve delimiters/quotes/newlines
        if (activeMeta?.fileType === 'csv' && activeMeta.csvData) {
          const result = scanCsvDocument(
            activeMeta.csvData,
            textToScan,
            activeSettings.rules
          );
          setScanResult(result);
          setDetections(result.detections);
          setScanProgress(100);
          setIsScanning(false);
          return;
        }

        // Plain text / TXT uses Web Worker when available
        if (typeof Worker !== 'undefined') {
          await new Promise<void>((resolve) => {
            try {
              if (!workerRef.current) {
                workerRef.current = new Worker(
                  new URL('../workers/scanner.worker.ts', import.meta.url),
                  { type: 'module' }
                );
              }

              const reqId = ++workerReqIdRef.current;
              const worker = workerRef.current;

              const onMessage = (event: MessageEvent<WorkerScanResponse>) => {
                const msg = event.data;
                if (msg.requestId !== reqId) return;

                if (msg.type === 'progress') {
                  setScanProgress(msg.percent);
                } else if (msg.type === 'result') {
                  worker.removeEventListener('message', onMessage);
                  worker.removeEventListener('error', onError);
                  setScanResult(msg.result);
                  setDetections(msg.result.detections);
                  setScanProgress(100);
                  setIsScanning(false);
                  resolve();
                } else if (msg.type === 'error') {
                  worker.removeEventListener('message', onMessage);
                  worker.removeEventListener('error', onError);
                  setProcessingErrors([msg.error]);
                  setIsScanning(false);
                  resolve();
                }
              };

              const onError = () => {
                worker.removeEventListener('message', onMessage);
                worker.removeEventListener('error', onError);
                // Fallback synchronously if worker script fails in restricted environments
                const fallback = detectPII(textToScan, activeSettings.rules, {
                  onProgress: (p) => setScanProgress(p),
                });
                setScanResult(fallback);
                setDetections(fallback.detections);
                setIsScanning(false);
                resolve();
              };

              worker.addEventListener('message', onMessage);
              worker.addEventListener('error', onError);
              worker.postMessage({
                requestId: reqId,
                text: textToScan,
                config: activeSettings.rules,
              });
            } catch {
              const fallback = detectPII(textToScan, activeSettings.rules, {
                onProgress: (p) => setScanProgress(p),
              });
              setScanResult(fallback);
              setDetections(fallback.detections);
              setIsScanning(false);
              resolve();
            }
          });
        } else {
          const result = detectPII(textToScan, activeSettings.rules, {
            onProgress: (p) => setScanProgress(p),
          });
          setScanResult(result);
          setDetections(result.detections);
          setIsScanning(false);
        }
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Unexpected scanning error.';
        setProcessingErrors([msg]);
        setIsScanning(false);
      }
    },
    [originalText, fileMeta, settings]
  );

  const pushHistory = useCallback(() => {
    const entry: RedactionHistoryEntry = {
      selectedIds: detections.filter((d) => d.selected).map((d) => d.id),
      excludedIds: detections.filter((d) => d.excluded).map((d) => d.id),
      mode: redactionMode,
      customLabel: customFullMaskLabel,
      timestamp: Date.now(),
    };
    setUndoStack((prev) => [...prev.slice(-24), entry]);
    setRedoStack([]);
  }, [detections, redactionMode, customFullMaskLabel]);

  const undo = useCallback(() => {
    setUndoStack((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      const currentEntry: RedactionHistoryEntry = {
        selectedIds: detections.filter((d) => d.selected).map((d) => d.id),
        excludedIds: detections.filter((d) => d.excluded).map((d) => d.id),
        mode: redactionMode,
        customLabel: customFullMaskLabel,
        timestamp: Date.now(),
      };
      setRedoStack((r) => [...r, currentEntry]);

      const selectedSet = new Set(last.selectedIds);
      const excludedSet = new Set(last.excludedIds);
      setDetections((curr) =>
        curr.map((d) => ({
          ...d,
          selected: selectedSet.has(d.id),
          excluded: excludedSet.has(d.id),
        }))
      );
      setRedactionModeState(last.mode);
      setCustomFullMaskLabel(last.customLabel);
      return prev.slice(0, -1);
    });
  }, [detections, redactionMode, customFullMaskLabel]);

  const redo = useCallback(() => {
    setRedoStack((prev) => {
      if (prev.length === 0) return prev;
      const next = prev[prev.length - 1];
      const currentEntry: RedactionHistoryEntry = {
        selectedIds: detections.filter((d) => d.selected).map((d) => d.id),
        excludedIds: detections.filter((d) => d.excluded).map((d) => d.id),
        mode: redactionMode,
        customLabel: customFullMaskLabel,
        timestamp: Date.now(),
      };
      setUndoStack((u) => [...u, currentEntry]);

      const selectedSet = new Set(next.selectedIds);
      const excludedSet = new Set(next.excludedIds);
      setDetections((curr) =>
        curr.map((d) => ({
          ...d,
          selected: selectedSet.has(d.id),
          excluded: excludedSet.has(d.id),
        }))
      );
      setRedactionModeState(next.mode);
      setCustomFullMaskLabel(next.customLabel);
      return prev.slice(0, -1);
    });
  }, [detections, redactionMode, customFullMaskLabel]);

  const updateRawText = useCallback((nextText: string) => {
    const clean = sanitizePlainInput(nextText);
    setOriginalText(clean);
    setFileMeta(null);
    setFileWarnings([]);
    setProcessingErrors([]);
    setUndoStack([]);
    setRedoStack([]);
  }, []);

  const uploadFile = useCallback(
    async (file: File) => {
      setProcessingErrors([]);
      setFileWarnings([]);
      setStatusNotice(null);

      const ext = file.name.split('.').pop()?.toLowerCase();
      if (ext === 'csv') {
        const res = await processCsvFile(file, settings.maxFileSizeMB);
        if (!res.ok || !res.meta) {
          setProcessingErrors([res.error || 'CSV processing failed.']);
          setStatusNotice({
            type: 'error',
            text: res.error || 'CSV processing failed.',
          });
          return false;
        }
        setOriginalText(res.canonicalText);
        setFileMeta(res.meta);
        setFileWarnings(res.warnings);
        setUndoStack([]);
        setRedoStack([]);
        await runScan(res.canonicalText, res.meta);
        setStatusNotice({
          type: 'success',
          text: `Loaded "${res.meta.fileName}" (${res.meta.csvData?.originalRowCount ?? 0} rows) locally in memory.`,
        });
        return true;
      }

      const res = await processTxtFile(file, settings.maxFileSizeMB);
      if (!res.ok || !res.meta) {
        setProcessingErrors([res.error || 'TXT processing failed.']);
        setStatusNotice({
          type: 'error',
          text: res.error || 'TXT processing failed.',
        });
        return false;
      }
      setOriginalText(res.text);
      setFileMeta(res.meta);
      setFileWarnings(res.warnings);
      setUndoStack([]);
      setRedoStack([]);
      await runScan(res.text, res.meta);
      setStatusNotice({
        type: 'success',
        text: `Loaded "${res.meta.fileName}" locally in memory.`,
      });
      return true;
    },
    [settings.maxFileSizeMB, runScan]
  );

  const loadSample = useCallback(
    async (sample: SyntheticSample) => {
      setProcessingErrors([]);
      setFileWarnings([]);
      setUndoStack([]);
      setRedoStack([]);

      if (sample.fileType === 'csv') {
        const parsed = parseCsvText(sample.content);
        if (parsed.ok && parsed.csvData) {
          const meta: UploadedFileMeta = {
            fileName: sample.filename,
            fileType: 'csv',
            fileSizeBytes: sample.content.length,
            encoding: 'UTF-8',
            loadedAt: new Date().toISOString(),
            csvData: parsed.csvData,
          };
          setOriginalText(parsed.canonicalText);
          setFileMeta(meta);
          await runScan(parsed.canonicalText, meta);
          setStatusNotice({
            type: 'info',
            text: `Loaded synthetic sample "${sample.title}".`,
          });
          return;
        }
      }

      const meta: UploadedFileMeta = {
        fileName: sample.filename,
        fileType: 'txt',
        fileSizeBytes: sample.content.length,
        encoding: 'UTF-8',
        loadedAt: new Date().toISOString(),
      };
      setOriginalText(sample.content);
      setFileMeta(meta);
      await runScan(sample.content, meta);
      setStatusNotice({
        type: 'info',
        text: `Loaded synthetic sample "${sample.title}".`,
      });
    },
    [runScan]
  );

  const toggleDetection = useCallback(
    (id: string) => {
      pushHistory();
      setDetections((prev) =>
        prev.map((d) =>
          d.id === id ? { ...d, selected: !d.selected, excluded: d.selected } : d
        )
      );
    },
    [pushHistory]
  );

  const excludeDetection = useCallback(
    (id: string, excluded: boolean) => {
      pushHistory();
      setDetections((prev) =>
        prev.map((d) =>
          d.id === id ? { ...d, excluded, selected: !excluded } : d
        )
      );
    },
    [pushHistory]
  );

  const selectAllDetections = useCallback(() => {
    pushHistory();
    setDetections((prev) =>
      prev.map((d) => ({ ...d, selected: true, excluded: false }))
    );
  }, [pushHistory]);

  const deselectAllDetections = useCallback(() => {
    pushHistory();
    setDetections((prev) =>
      prev.map((d) => ({ ...d, selected: false, excluded: true }))
    );
  }, [pushHistory]);

  const toggleCategorySelection = useCallback(
    (category: PIICategory, selected: boolean) => {
      pushHistory();
      setDetections((prev) =>
        prev.map((d) =>
          d.category === category
            ? { ...d, selected, excluded: !selected }
            : d
        )
      );
    },
    [pushHistory]
  );

  const setRedactionMode = useCallback(
    (mode: RedactionMode) => {
      pushHistory();
      setRedactionModeState(mode);
    },
    [pushHistory]
  );

  const restoreOriginalPreview = useCallback(() => {
    pushHistory();
    setDetections((prev) =>
      prev.map((d) => ({ ...d, selected: false, excluded: true }))
    );
    setStatusNotice({
      type: 'warning',
      text: 'Restored unredacted original view in output panel. Export is blocked until sensitive detections are protected.',
    });
  }, [pushHistory]);

  // Verification report computed continuously against latest hashes
  const currentInputHash = useMemo(
    () => computeContentHash(originalText),
    [originalText]
  );
  const currentConfigHash = useMemo(
    () => computeConfigHash(settings.rules),
    [settings.rules]
  );

  const verification: VerificationReport = useMemo(() => {
    return verifySanitizedOutput({
      originalText,
      sanitizedText: redactionResult?.sanitizedText ?? originalText,
      scanResult,
      redactionResult,
      detections,
      currentInputHash,
      currentConfigHash,
      ruleConfig: settings.rules,
      isScanning,
      processingErrors,
      csvMeta: fileMeta?.csvData,
      sanitizedCsvMeta: sanitizedCsvMeta ?? undefined,
    });
  }, [
    originalText,
    redactionResult,
    scanResult,
    detections,
    currentInputHash,
    currentConfigHash,
    settings.rules,
    isScanning,
    processingErrors,
    fileMeta,
    sanitizedCsvMeta,
  ]);

  const auditReport: AuditReportData = useMemo(() => {
    return buildAuditReport({
      fileMeta,
      detections,
      redactionResult,
      scanMetrics: scanResult?.metrics ?? null,
      mode: redactionMode,
      verification,
      csvFormulaCellsNeutralized,
      processingErrors,
    });
  }, [
    fileMeta,
    detections,
    redactionResult,
    scanResult,
    redactionMode,
    verification,
    csvFormulaCellsNeutralized,
    processingErrors,
  ]);

  const downloadSanitized = useCallback(() => {
    const fileType = fileMeta?.fileType ?? 'txt';
    const result = exportSanitizedDocument({
      sanitizedText: redactionResult?.sanitizedText ?? '',
      originalText,
      fileType,
      originalFilename: fileMeta?.fileName,
      verification,
    });
    if (!result.ok) {
      setStatusNotice({
        type: 'error',
        text: result.error || 'Sanitized download blocked.',
      });
      return result;
    }
    setStatusNotice({
      type: 'success',
      text: `Exported sanitized document "${result.filename}".`,
    });
    return result;
  }, [fileMeta, redactionResult, originalText, verification]);

  const downloadAuditJson = useCallback(() => {
    const res = exportAuditReportJson(auditReport);
    setStatusNotice({
      type: 'success',
      text: `Downloaded JSON Privacy Audit Report "${res.filename}".`,
    });
    return res;
  }, [auditReport]);

  const downloadAuditPdf = useCallback(() => {
    const res = exportAuditReportPdf(auditReport);
    setStatusNotice({
      type: 'success',
      text: `Downloaded PDF Privacy Audit Report "${res.filename}".`,
    });
    return res;
  }, [auditReport]);

  const clearSession = useCallback(() => {
    const summary = performSessionMemoryCleanup({
      pseudonymizer: pseudonymizerRef.current,
      terminateWorker,
      resetState: () => {
        setOriginalText('');
        setFileMeta(null);
        setScanResult(null);
        setDetections([]);
        setRedactionResult(null);
        setSanitizedCsvMeta(null);
        setCsvFormulaCellsNeutralized(0);
        setProcessingErrors([]);
        setFileWarnings([]);
        setIsScanning(false);
        setScanProgress(0);
        setUndoStack([]);
        setRedoStack([]);
        setSelectedDetectionId(null);
      },
    });
    setLastCleanupResult(summary);
    setStatusNotice({
      type: 'info',
      text: 'All document text, detections, file buffers, and pseudonym mappings cleared from volatile session memory.',
    });
    return summary;
  }, [terminateWorker]);

  // Optional auto-clear on browser unload
  useEffect(() => {
    if (!settings.autoClearOnUnload) return;
    const onBeforeUnload = () => {
      pseudonymizerRef.current.clear();
      terminateWorker();
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [settings.autoClearOnUnload, terminateWorker]);

  const loginWithBasicDetails = useCallback(
    async (
      rawName: string,
      rawPhone: string
    ): Promise<{ ok: boolean; error?: string }> => {
      const cleanName = sanitizeDisplayLabel(rawName, 60);
      const cleanPhone = sanitizePlainInput(rawPhone).trim();

      if (cleanName.length < 2 || !/^[\p{L}][\p{L}\s'.-]{1,59}$/u.test(cleanName)) {
        return {
          ok: false,
          error:
            'Please enter a valid full name (at least 2 alphabetic characters, no HTML or symbols).',
        };
      }

      const phoneOk =
        isValidIndianPhone(cleanPhone) || isValidInternationalPhone(cleanPhone);
      if (!phoneOk) {
        return {
          ok: false,
          error:
            'Please enter a valid 10-digit Indian mobile number (e.g. 9876543210 or +91 98765 43210) or formatted international number.',
        };
      }

      const creds = await createEphemeralSessionCredentials(cleanName, cleanPhone);
      const maskedPhone = applyPartialMask(
        'PHONE',
        cleanPhone,
        settings.partialMaskPrefs
      );

      setUserSession({
        displayName: cleanName,
        maskedPhone,
        sessionId: creds.sessionId,
        sessionFingerprint: creds.fingerprint,
        authenticatedAt: new Date().toISOString(),
      });

      return { ok: true };
    },
    [settings.partialMaskPrefs]
  );

  const lockSession = useCallback(() => {
    clearSession();
    setUserSession(null);
  }, [clearSession]);

  const updateSettings = useCallback(
    (updater: (prev: AppSettings) => AppSettings) => {
      setSettings((prev) => {
        const next = updater(prev);
        return next;
      });
    },
    []
  );

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
    setRedactionModeState(DEFAULT_SETTINGS.defaultRedactionMode);
    setCustomFullMaskLabel(DEFAULT_SETTINGS.customFullMaskLabel);
  }, []);

  // Derived analytics
  const uniquePiiCount = useMemo(() => {
    const set = new Set<string>();
    detections.forEach((d) => set.add(`${d.category}:${d.normalizedValue}`));
    return set.size;
  }, [detections]);

  return {
    userSession,
    loginWithBasicDetails,
    lockSession,
    settings,
    updateSettings,
    resetSettings,
    originalText,
    updateRawText,
    fileMeta,
    fileWarnings,
    scanResult,
    detections,
    uniquePiiCount,
    redactionMode,
    setRedactionMode,
    customFullMaskLabel,
    setCustomFullMaskLabel,
    redactionResult,
    csvFormulaCellsNeutralized,
    verification,
    auditReport,
    processingErrors,
    isScanning,
    scanProgress,
    canUndo: undoStack.length > 0,
    canRedo: redoStack.length > 0,
    undo,
    redo,
    runScan,
    uploadFile,
    loadSample,
    toggleDetection,
    excludeDetection,
    selectAllDetections,
    deselectAllDetections,
    toggleCategorySelection,
    restoreOriginalPreview,
    downloadSanitized,
    downloadAuditJson,
    downloadAuditPdf,
    clearSession,
    lastCleanupResult,
    selectedDetectionId,
    setSelectedDetectionId,
    statusNotice,
    setStatusNotice,
  };
}
